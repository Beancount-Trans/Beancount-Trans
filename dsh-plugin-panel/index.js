/**
 * Host half of the Ledger panel bundle.
 *
 * The Client module owns all rendering; this half adds one read-only HTTP route
 * that the panel fetches. The route reuses the ledger MCP tool (`run_bql`) that
 * the `mcp-bct` row already registered, so the panel never needs its own token,
 * URL, or connection.
 */

/** Exact route the Client half fetches. */
const JOURNAL_ROUTE = '/beancount-panel/journal';
/** Tool registered by the `mcp-bct` row of the beancount-trans-dsh bundle. */
const BQL_TOOL = 'mcp__bct__run_bql';
/** Window length per MCP call; the server caps one query at 100 rows. */
const CHUNK_DAYS = 7;
/** Hard cap on MCP calls per panel load, including recursive splits. */
const MAX_CALLS = 18;
/** Hard cap on postings returned to the browser, to keep rendering bounded. */
const MAX_POSTINGS = 600;
/** Per-call timeout; the MCP entry allows 30 s. */
const CALL_TIMEOUT_MS = 25000;

const DAY_MS = 86400000;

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

function diffDays(start, end) {
  return Math.round((parseIsoDate(end) - parseIsoDate(start)) / DAY_MS);
}

/** Clamp the window the Client asks for. */
function resolveWindow(days) {
  const span = Number.isFinite(days) ? Math.min(Math.max(Math.trunc(days), 1), 92) : 30;
  const end = todayShanghai();
  return { start: addDays(end, -(span - 1)), end };
}

/** Turn the tabular `result_text` of run_bql into row records.
 *
 * `account` is selected last so that the server-side account enrichment (which
 * rewrites paths into `描述（路径）` and can exceed the reserved column width)
 * only spills into the end of the line. Every earlier column keeps its exact
 * rendered width, which the header rule line states.
 */
function parseTable(text) {
  if (typeof text !== 'string' || text.length === 0) return [];
  const lines = text.split(/\r?\n/);
  let rule = -1;
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (line.length >= 2 && line.includes('-') && /^[-\s]+$/.test(line)) {
      rule = index;
      break;
    }
  }
  if (rule < 0) return [];
  const widths = lines[rule].trimEnd().split(/ {2,}/).map(part => part.length);
  if (widths.length < 6) return [];

  const rows = [];
  for (let index = rule + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (line.trim() === '') continue;
    if (line.trimStart().startsWith('... (')) break;
    const cells = [];
    let offset = 0;
    for (let column = 0; column < widths.length; column += 1) {
      if (column === widths.length - 1) {
        cells.push(line.slice(offset).trim());
        break;
      }
      cells.push(line.slice(offset, offset + widths[column]).trim());
      offset += widths[column] + 2;
    }
    if (cells.length !== widths.length) continue;
    rows.push({
      date: cells[0],
      payee: cells[1],
      narration: cells[2],
      amount: cells[3],
      id: cells[4],
      account: cells[5],
    });
  }
  return rows;
}

/** Recover the account path from an enriched display value. */
function accountPath(display) {
  const pattern = /（([^（）]*)）/g;
  let last = null;
  let match;
  while ((match = pattern.exec(display)) !== null) {
    last = { path: match[1], end: pattern.lastIndex };
  }
  if (last === null) return display;
  return last.path + display.slice(last.end);
}

/** Parse one `units(position)` cell into a number and its commodity. */
function parseAmount(text) {
  const match = /^\s*(-?[\d,]+(?:\.\d+)?)\s+([A-Za-z][A-Za-z0-9'._-]*)/.exec(text);
  if (match === null) return null;
  const number = Number(match[1].replace(/,/g, ''));
  if (!Number.isFinite(number)) return null;
  return { number, currency: match[2] };
}

function errorMessage(error) {
  if (error instanceof Error) return error.message;
  return String(error);
}

/** One `run_bql` call for a date window. */
async function queryWindow(tool, start, end) {
  const query =
    'SELECT date, payee, narration, units(position), id, account' +
    ` WHERE date >= ${start} AND date <= ${end}` +
    ' ORDER BY date DESC, id';
  const value = await tool.execute(
    { query },
    {
      callId: 'beancount-panel-journal',
      rootCallId: 'beancount-panel-journal',
      name: BQL_TOOL,
      arguments: { query },
      signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
      deferContext() {},
      concludeTurn() {},
    },
  );
  const structured = value && typeof value === 'object' ? value.structuredContent : undefined;
  const text =
    structured && typeof structured.result_text === 'string'
      ? structured.result_text
      : Array.isArray(value && value.content)
        ? value.content
            .filter(block => block && block.type === 'text')
            .map(block => block.text)
            .join('\n')
        : '';
  return {
    rows: parseTable(text),
    truncated: Boolean(structured && structured.truncated),
  };
}

/** Query one span, splitting it when the server reports truncation. */
async function querySpan(tool, start, end, budget, depth = 0) {
  budget.calls += 1;
  const result = await queryWindow(tool, start, end);
  if (!result.truncated) return { rows: result.rows, complete: true };
  if (start === end || depth >= 4 || budget.calls + 2 > MAX_CALLS) {
    return { rows: result.rows, complete: false };
  }
  const middle = addDays(start, Math.floor(diffDays(start, end) / 2));
  const left = await querySpan(tool, start, middle, budget, depth + 1);
  const right = await querySpan(tool, addDays(middle, 1), end, budget, depth + 1);
  return {
    rows: left.rows.concat(right.rows),
    complete: left.complete && right.complete,
  };
}

/** Group adjacent postings that share one transaction id into journal entries.
 * The caller sorts by date then id first, so each transaction's postings are
 * contiguous and stay in ledger order.
 */
function groupEntries(rows) {
  const entries = [];
  for (const row of rows) {
    let entry = entries[entries.length - 1];
    if (entry === undefined || entry.id !== row.id) {
      entry = {
        id: row.id,
        date: row.date,
        payee: row.payee,
        narration: row.narration,
        postings: [],
      };
      entries.push(entry);
    }
    entry.postings.push({
      account: row.account,
      path: accountPath(row.account),
      amount: row.amount,
    });
  }
  return entries;
}

/** Total CNY expenses, used for the one-line summary above the list. */
function expenseTotal(entries) {
  let total = 0;
  for (const entry of entries) {
    for (const posting of entry.postings) {
      if (!posting.path.startsWith('Expenses')) continue;
      const amount = parseAmount(posting.amount);
      if (amount === null || amount.currency !== 'CNY') continue;
      total += amount.number;
    }
  }
  return Math.round(total * 100) / 100;
}

/** Answer one panel request with a JSON result. */
async function journalPayload(ctx, url) {
  const tool = ctx.tools.get(BQL_TOOL);
  if (tool === undefined) {
    return {
      status: 503,
      body: { ok: false, code: 'missing-tool', error: 'ledger MCP tool is not available' },
    };
  }

  const { start, end } = resolveWindow(Number(url.searchParams.get('days')));
  const spans = [];
  for (let cursor = start; cursor <= end; ) {
    const spanEnd = addDays(cursor, CHUNK_DAYS - 1);
    const bounded = spanEnd > end ? end : spanEnd;
    spans.push([cursor, bounded]);
    cursor = addDays(bounded, 1);
  }

  const budget = { calls: 0 };
  const results = await Promise.all(
    spans.map(([spanStart, spanEnd]) => querySpan(tool, spanStart, spanEnd, budget)),
  );
  const rows = results.flatMap(result => result.rows);
  const complete = results.every(result => result.complete);

  const sorted = rows.slice().sort((left, right) => {
    if (left.date !== right.date) return left.date < right.date ? 1 : -1;
    if (left.id === right.id) return 0;
    return left.id < right.id ? -1 : 1;
  });
  const capped = sorted.length > MAX_POSTINGS ? sorted.slice(0, MAX_POSTINGS) : sorted;
  const entries = groupEntries(capped);

  return {
    status: 200,
    body: {
      ok: true,
      start,
      end,
      count: entries.length,
      postings: capped.length,
      truncated: !complete || capped.length < sorted.length,
      entries,
      expense: { amount: expenseTotal(entries), currency: 'CNY' },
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

/** Host half: register the journal route while both services are present.
 *
 * The route reads the same personal ledger the authenticated GUI shows, so it
 * reuses the GUI's browser-session check instead of answering plainly.
 */
export function apply(ctx) {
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
            const connection = hostCtx.get('connection');
            if (
              connection !== undefined &&
              !connection.authorizeIndex(req, res, hostCtx.webServer.protocol === 'https:')
            ) {
              return;
            }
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
