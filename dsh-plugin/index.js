/**
 * Host half of the Beancount-Trans bundle.
 *
 * The Client module owns all rendering; this half adds the two HTTP routes the
 * panel uses: a read-only journal query that calls `mcp__bct__get_journal`, and
 * a one-time token setup route so a user can connect the ledger without a
 * terminal. The token is written to the same file the bundle patch reads at
 * startup, with owner-only permissions.
 */
import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

/** Exact route the Client half fetches for the journal. */
const JOURNAL_ROUTE = '/beancount-panel/journal';
/** Exact route the Client half posts the access token to. */
const TOKEN_ROUTE = '/beancount-panel/token';
/** Structured journal tool exposed by the ledger MCP server. */
const JOURNAL_TOOL = 'mcp__bct__get_journal';
/** Tool-side page size (the backend caps a page at 500 transactions). */
const PAGE_SIZE = 500;
/** Upper bound on pages merged into one panel response (500 × 3 transactions). */
const MAX_PAGES = 3;
/** How many recent transactions the panel falls back to when the last month is empty. */
const FALLBACK_LIMIT = 10;
/** How many 366-day windows the fallback walks back through (about 20 years). */
const FALLBACK_MAX_WINDOWS = 20;
/** Per-call timeout; the MCP entry allows 30 s. */
const CALL_TIMEOUT_MS = 25000;
/** Largest token request body accepted, in characters. */
const TOKEN_BODY_LIMIT = 4096;

/** Harness home used by the running process, mirroring the patch expression. */
function harnessHome() {
  return process.env.DSH_HOME || join(homedir(), '.dsh');
}

/** File the bundle patch reads when `BCT_MCP_TOKEN` is absent. */
function tokenFile() {
  return join(harnessHome(), 'secrets', 'bct-mcp.token');
}

/** Whether a token is available from the environment or the local file. */
async function tokenStatus() {
  if ((process.env.BCT_MCP_TOKEN ?? '').trim() !== '') return { configured: true, source: 'env' };
  try {
    const value = (await readFile(tokenFile(), 'utf8')).trim();
    return value === '' ? { configured: false, source: 'none' } : { configured: true, source: 'file' };
  } catch {
    return { configured: false, source: 'none' };
  }
}


/** Today in the ledger's display time zone, as YYYY-MM-DD. */
function todayShanghai() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function parseIsoDate(text) {
  const [year, month, day] = text.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatIsoDate(date) {
  return date.toISOString().slice(0, 10);
}

function addDays(text, delta) {
  const date = parseIsoDate(text);
  date.setUTCDate(date.getUTCDate() + delta);
  return formatIsoDate(date);
}

/** Clamp the window the Client asks for. */
function resolveWindow(days) {
  const span = Number.isFinite(days) ? Math.min(Math.max(Math.trunc(days), 1), 92) : 30;
  const end = todayShanghai();
  return { start: addDays(end, -(span - 1)), end };
}

function errorMessage(error) {
  if (error instanceof Error) return error.message;
  return String(error);
}

/** Read the structured payload of one MCP tool result. */
function structuredPayload(value) {
  if (value && typeof value === 'object' && value.structuredContent !== undefined) {
    return value.structuredContent;
  }
  return undefined;
}

/** One `get_journal` page. */
async function fetchPage(tool, start, end, offset, limit = PAGE_SIZE) {
  const argumentsValue = { start, end, limit, offset };
  const value = await tool.execute(argumentsValue, {
    callId: 'beancount-panel-journal',
    rootCallId: 'beancount-panel-journal',
    name: JOURNAL_TOOL,
    arguments: argumentsValue,
    signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
    deferContext() {},
    concludeTurn() {},
  });
  const payload = structuredPayload(value);
  if (!payload || !Array.isArray(payload.entries)) {
    throw new Error('journal tool returned an unexpected payload');
  }
  return payload;
}

/** Normalize one transaction for the panel. */
function normalizeEntry(entry) {
  return {
    id: typeof entry.id === 'string' ? entry.id : '',
    date: typeof entry.date === 'string' ? entry.date : '',
    payee: typeof entry.payee === 'string' ? entry.payee : '',
    narration: typeof entry.narration === 'string' ? entry.narration : '',
    tags: Array.isArray(entry.tags) ? entry.tags.filter(tag => typeof tag === 'string') : [],
    postings: Array.isArray(entry.postings)
      ? entry.postings.map(posting => {
          const account = typeof posting.account === 'string' ? posting.account : '';
          const description = typeof posting.description === 'string' ? posting.description : '';
          const number = posting.number === undefined || posting.number === null ? '' : String(posting.number);
          const currency = typeof posting.currency === 'string' ? posting.currency : '';
          return {
            account,
            description,
            display: description ? `${description}（${account}）` : account,
            number,
            currency,
            amount: currency ? `${number} ${currency}` : number,
          };
        })
      : [],
  };
}

/** Total CNY expenses, used for the one-line summary above the list. */
function expenseTotal(entries) {
  let total = 0;
  for (const entry of entries) {
    for (const posting of entry.postings) {
      if (!posting.account.startsWith('Expenses')) continue;
      if (posting.currency !== 'CNY') continue;
      const number = Number(posting.number);
      if (Number.isFinite(number)) total += number;
    }
  }
  return Math.round(total * 100) / 100;
}

/** A stable identity for one transaction across adjacent fallback windows. */
function entryKey(entry) {
  return [entry.id, entry.date, entry.payee, entry.narration].join('\u0000');
}

/** Walk backwards from today until `FALLBACK_LIMIT` transactions are collected.
 *
 * `get_journal` needs a bounded date range, so the fallback scans 366-day windows
 * from the current month backwards. Within one window the tool returns newest
 * first, which keeps the collected list globally newest first.
 */
async function latestEntries(tool, today) {
  const collected = [];
  const seen = new Set();
  let end = today;
  for (let window = 0; window < FALLBACK_MAX_WINDOWS; window += 1) {
    const start = addDays(end, -365);
    const payload = await fetchPage(tool, start, end, 0, FALLBACK_LIMIT);
    for (const entry of payload.entries) {
      const key = entryKey(entry);
      if (seen.has(key)) continue;
      seen.add(key);
      collected.push(entry);
      if (collected.length >= FALLBACK_LIMIT) return collected;
    }
    end = addDays(start, -1);
  }
  return collected;
}

/** Answer one panel request with a JSON result. */
async function journalPayload(ctx, url) {
  const tool = ctx.tools.get(JOURNAL_TOOL);
  if (tool === undefined) {
    const fallback = ctx.tools.get('mcp__bct__run_bql');
    return {
      status: 503,
      body: {
        ok: false,
        code: fallback === undefined ? 'disconnected' : 'outdated-server',
        error: 'ledger MCP tool get_journal is not available',
      },
    };
  }

  const { start, end } = resolveWindow(Number(url.searchParams.get('days')));
  const entries = [];
  let total = 0;
  let hasMore = false;
  let offset = 0;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const payload = await fetchPage(tool, start, end, offset);
    entries.push(...payload.entries);
    total = Number.isFinite(Number(payload.total)) ? Number(payload.total) : entries.length;
    hasMore = Boolean(payload.has_more);
    if (!hasMore) break;
    const next = Number(payload.next_offset);
    if (!Number.isFinite(next) || next <= offset) break;
    offset = next;
  }

  const normalized = entries.map(normalizeEntry);
  if (normalized.length === 0) {
    const fallbackEntries = (await latestEntries(tool, end)).map(normalizeEntry);
    const fallbackStart = fallbackEntries.at(-1)?.date ?? start;
    const fallbackEnd = fallbackEntries[0]?.date ?? end;
    return {
      status: 200,
      body: {
        ok: true,
        fallback: true,
        start: fallbackStart,
        end: fallbackEnd,
        count: fallbackEntries.length,
        total: fallbackEntries.length,
        postings: fallbackEntries.reduce((sum, entry) => sum + entry.postings.length, 0),
        truncated: false,
        entries: fallbackEntries,
        expense: { amount: expenseTotal(fallbackEntries), currency: 'CNY' },
        generatedAt: new Date().toISOString(),
      },
    };
  }

  return {
    status: 200,
    body: {
      ok: true,
      fallback: false,
      start,
      end,
      count: normalized.length,
      total,
      postings: normalized.reduce((sum, entry) => sum + entry.postings.length, 0),
      truncated: hasMore,
      entries: normalized,
      expense: { amount: expenseTotal(normalized), currency: 'CNY' },
      generatedAt: new Date().toISOString(),
    },
  };
}

/** Write one JSON payload as an HTTP response owned by a handler route. */
function writeJson(res, payload, status) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

/** Reuse the GUI's browser-session check for a bundle-owned route. */
function authorized(hostCtx, req, res) {
  const connection = hostCtx.get('connection');
  return (
    connection === undefined ||
    connection.authorizeIndex(req, res, hostCtx.webServer.protocol === 'https:')
  );
}

/** Read a bounded request body as UTF-8 text; returns undefined when too large. */
async function readBody(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > TOKEN_BODY_LIMIT) return undefined;
  }
  return raw;
}

/** Host half: register the journal and token routes while webServer is present.
 *
 * The journal route reads the same personal ledger the authenticated GUI shows,
 * so it reuses the GUI's browser-session check instead of answering plainly.
 * The token route writes the same local file the patch reads at startup; it is
 * POST-only and requires a JSON body to make cross-site form posts ineffective.
 */
export function apply(ctx) {
  ctx.inject(['webServer'], hostCtx => {
    hostCtx.effect(
      () =>
        hostCtx.webServer.register({
          kind: 'exact',
          path: TOKEN_ROUTE,
          handler: async (req, res) => {
            if (req.method !== 'GET' && req.method !== 'POST') {
              res.writeHead(405, { allow: 'GET, POST' }).end();
              return;
            }
            if (!authorized(hostCtx, req, res)) return;
            if (req.method === 'GET') {
              try {
                writeJson(res, { ok: true, ...(await tokenStatus()) }, 200);
              } catch (error) {
                writeJson(res, { ok: false, code: 'status-failed', error: errorMessage(error) }, 500);
              }
              return;
            }
            const mediaType = String(req.headers['content-type'] ?? '').split(';')[0].trim();
            if (mediaType !== 'application/json') {
              writeJson(res, { ok: false, code: 'invalid-content-type' }, 415);
              return;
            }
            const raw = await readBody(req);
            if (raw === undefined) {
              writeJson(res, { ok: false, code: 'body-too-large' }, 413);
              return;
            }
            let parsed;
            try {
              parsed = JSON.parse(raw);
            } catch {
              writeJson(res, { ok: false, code: 'invalid-json' }, 400);
              return;
            }
            const token = typeof parsed?.token === 'string' ? parsed.token.trim() : '';
            if (!/^bct_[A-Za-z0-9_-]{16,500}$/.test(token)) {
              writeJson(res, { ok: false, code: 'invalid-token' }, 400);
              return;
            }
            try {
              const file = tokenFile();
              await mkdir(join(harnessHome(), 'secrets'), { recursive: true, mode: 0o700 });
              await writeFile(file, token + '\n', { mode: 0o600 });
              await chmod(file, 0o600);
              writeJson(res, { ok: true, restartRequired: true }, 200);
            } catch (error) {
              hostCtx.logger.warn('beancount-panel: saving the access token failed', error);
              writeJson(res, { ok: false, code: 'write-failed', error: errorMessage(error) }, 500);
            }
          },
        }),
      'beancount-panel: token route',
    );
  });

  ctx.inject(['tools', 'webServer'], hostCtx => {
    hostCtx.effect(
      () =>
        hostCtx.webServer.register({
          kind: 'exact',
          path: JOURNAL_ROUTE,
          handler: async (req, res) => {
            if (req.method !== 'GET' && req.method !== 'HEAD') {
              res.writeHead(405, { allow: 'GET, HEAD' }).end();
              return;
            }
            if (!authorized(hostCtx, req, res)) return;
            if (req.method === 'HEAD') {
              res.writeHead(200, { 'cache-control': 'no-store' }).end();
              return;
            }
            try {
              const { status, body } = await journalPayload(hostCtx, new URL(req.url, 'http://localhost'));
              writeJson(res, body, status);
            } catch (error) {
              hostCtx.logger.warn('beancount-panel: journal query failed', error);
              writeJson(res, { ok: false, code: 'query-failed', error: errorMessage(error) }, 502);
            }
          },
        }),
      'beancount-panel: journal route',
    );
  });
}
