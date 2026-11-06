window.__ModuleLoader__.load({
  id: '@beancount-trans/dsh',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    /** Locale namespace owned by this plugin. */
    const NS = 'beancount-panel';
    /** One id addresses both the sidebar row and the main panel. */
    const PANEL_ID = 'beancount-ledger';
    /** Host route that returns the recent journal as JSON. */
    const JOURNAL_ROUTE = '/beancount-panel/journal';
    /** Host route that stores the access token for the next startup. */
    const TOKEN_ROUTE = '/beancount-panel/token';

    const ZH = {
      'title': '账本',
      'subtitle': 'Beancount-Trans · 只读账本',
      'intro': '把下面的问题带入新会话，回答只基于 MCP 工具返回的真实账本数据。',
      'journal.title': '最近一个月日记账',
      'journal.loading': '正在读取最近的日记账…',
      'journal.refresh': '刷新',
      'journal.empty': '最近一个月还没有记账记录。',
      'journal.emptyAll': '账本里还没有记账记录。',
      'journal.error': '读取日记账失败：{error}',
      'journal.missing': '账本 MCP 尚未连接，请先在下方连接账本。',
      'journal.outdated': '账本接口版本过旧（缺少 get_journal 工具）。请重新连接账本 MCP 后再试。',
      'journal.summary': '{count} 笔交易 · 支出 {amount}',
      'journal.truncated': '记录较多，只显示最近一部分。',
      'journal.note': '只读查询 mcp__bct__get_journal · {start} 至 {end}',
      'journal.titleFallback': '最近 {count} 条日记账',
      'journal.titleAll': '账本日记账',
      'journal.fallbackNote': '最近一个月没有记录，显示账本最近 {count} 条 · {start} 至 {end}',
      'setup.title': '连接账本',
      'setup.body': '在 Beancount-Trans 的「个人设置 → 访问令牌」新建一个只读令牌，粘贴到这里。令牌只保存在本机（权限 600），不会上传。',
      'setup.placeholder': 'bct_...',
      'setup.action': '保存令牌',
      'setup.saving': '正在保存…',
      'setup.saved': '令牌已保存。请重启 DeepSeek Harness，重启后账本会自动连接。',
      'setup.invalid': '请粘贴完整的 bct_ 令牌。',
      'setup.error': '保存失败：{error}',
      'quick.title': '快捷提问',
      'quick.action': '带入新会话',
      'quick.monthly.title': '月度复盘',
      'quick.monthly.text': '梳理本月收支结构、环比变化最大的分类，并给出下月预算建议。',
      'quick.monthly.prompt': '请对这个月的账本做一次月度复盘：先取本月收入与支出汇总，再列出环比变化最大的三个分类，并给出下月预算建议。涉及金额、占比或排名时先取数，不要凭印象回答。',
      'quick.insight.title': '消费洞察',
      'quick.insight.text': '找出最近 90 天占比最高的分类、增长最快的标签和值得注意的支出。',
      'quick.insight.prompt': '请分析最近 90 天的消费结构：列出占比最高的五个分类、增长最快的三个标签，并指出三笔最值得注意的支出及原因。先取数再回答；收入与负债按绝对值展示并说明口径。',
      'quick.overview.title': '账本概览',
      'quick.overview.text': '概述账户结构、主要货币、标签体系与数据覆盖的时间范围。',
      'quick.overview.prompt': '请先读取 ledger://accounts 与 ledger://tags 资源，概述当前账本的账户结构、主要货币、标签体系以及数据覆盖的时间范围。',
      'res.title': '账本资源',
      'res.accounts': '账户目录',
      'res.tags': '标签目录',
      'res.bql': 'BQL 参考',
      'res.main': '主账本文件',
      'footer': '工具 mcp__bct__* · 令牌 scope ledger:read',
    };

    const EN = {
      'title': 'Ledger',
      'subtitle': 'Beancount-Trans · read-only ledger',
      'intro': 'Send one of these questions into a new session; answers are grounded only in the ledger data returned by the MCP tools.',
      'journal.title': 'Last 30 days journal',
      'journal.loading': 'Loading the recent journal…',
      'journal.refresh': 'Refresh',
      'journal.empty': 'No ledger entries in the last month.',
      'journal.emptyAll': 'No ledger entries yet.',
      'journal.error': 'Could not load the journal: {error}',
      'journal.missing': 'The ledger MCP is not connected. Connect the ledger below.',
      'journal.outdated': 'The ledger API is too old (it lacks the get_journal tool). Reconnect the ledger MCP and try again.',
      'journal.summary': '{count} transactions · {amount} spent',
      'journal.truncated': 'Too many entries; only the most recent part is shown.',
      'journal.note': 'Read-only mcp__bct__get_journal query · {start} to {end}',
      'journal.titleFallback': 'Latest {count} journal entries',
      'journal.titleAll': 'Ledger journal',
      'journal.fallbackNote': 'No entries in the last month; showing the latest {count} · {start} to {end}',
      'setup.title': 'Connect the ledger',
      'setup.body': 'Create a read-only token under Settings → Access tokens in Beancount-Trans and paste it here. The token stays on this machine (mode 600) and is never uploaded.',
      'setup.placeholder': 'bct_...',
      'setup.action': 'Save token',
      'setup.saving': 'Saving…',
      'setup.saved': 'Token saved. Restart DeepSeek Harness; the ledger will connect on the next start.',
      'setup.invalid': 'Paste the complete bct_ token.',
      'setup.error': 'Could not save the token: {error}',
      'quick.title': 'Quick questions',
      'quick.action': 'Open in a new session',
      'quick.monthly.title': 'Monthly review',
      'quick.monthly.text': 'Summarize this month’s income and expenses, the categories that moved most, and a budget for next month.',
      'quick.monthly.prompt': 'Run a monthly review on this month’s ledger: summarize income and expenses, list the three categories that changed most month over month, and propose a budget for next month. Query the data first; never guess amounts, shares or rankings.',
      'quick.insight.title': 'Spending insight',
      'quick.insight.text': 'Find the top categories, the fastest-growing tags and the notable transactions of the last 90 days.',
      'quick.insight.prompt': 'Analyze the last 90 days of spending: list the top five categories by share, the three fastest-growing tags, and three notable transactions with reasons. Query the data first and show income and liabilities as absolute values with the convention stated.',
      'quick.overview.title': 'Ledger overview',
      'quick.overview.text': 'Outline the account structure, main currencies, tag system and the covered time range.',
      'quick.overview.prompt': 'Read the ledger://accounts and ledger://tags resources first, then summarize the account structure, main currencies, tag system and the time range the ledger covers.',
      'res.title': 'Ledger resources',
      'res.accounts': 'Account catalog',
      'res.tags': 'Tag catalog',
      'res.bql': 'BQL reference',
      'res.main': 'Main ledger file',
      'footer': 'Tools mcp__bct__* · token scope ledger:read',
    };

    /** The sidebar glyph; the row supplies its size and active state. */
    function Glyph(props) {
      const size = typeof props.size === 'number' && props.size > 0 ? props.size : 18;
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          'aria-hidden': 'true',
          focusable: 'false',
          style: { display: 'block' },
        },
        h('rect', {
          x: 4.75,
          y: 3.75,
          width: 14.5,
          height: 16.5,
          rx: 2.75,
          stroke: 'currentColor',
          strokeWidth: 1.5,
        }),
        h('path', {
          d: 'M9.2 8 12 11.15 14.8 8',
          stroke: 'currentColor',
          strokeWidth: 1.5,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M12 11.15v5.4M9.4 12.9h5.2M9.4 15.1h5.2',
          stroke: 'currentColor',
          strokeWidth: 1.5,
          strokeLinecap: 'round',
        }),
      );
    }

    /** Panel styles: theme tokens only, inline so unmounting leaves nothing behind. */
    const S = {
      root: {
        height: '100%',
        overflowY: 'auto',
        boxSizing: 'border-box',
        background: 'var(--dsw-alias-bg-base)',
        color: 'var(--dsw-alias-label-primary)',
        padding: '40px clamp(20px, 6vw, 72px) 56px',
      },
      inner: {
        width: '100%',
        maxWidth: 880,
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 28,
      },
      head: { display: 'flex', alignItems: 'center', gap: 14 },
      mark: {
        width: 44,
        height: 44,
        flex: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
        color: 'var(--dsw-alias-brand-primary)',
        background:
          'color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, var(--dsw-alias-bg-layer-1))',
      },
      title: {
        margin: 0,
        fontSize: 22,
        lineHeight: '28px',
        fontWeight: 600,
        letterSpacing: '-0.01em',
      },
      subtitle: {
        margin: '2px 0 0',
        fontSize: 13,
        lineHeight: '18px',
        color: 'var(--dsw-alias-label-secondary)',
      },
      intro: {
        margin: 0,
        maxWidth: 660,
        fontSize: 14,
        lineHeight: '22px',
        color: 'var(--dsw-alias-label-secondary)',
      },
      section: { display: 'flex', flexDirection: 'column', gap: 12 },
      sectionTitle: {
        margin: 0,
        fontSize: 13,
        fontWeight: 600,
        letterSpacing: '0.01em',
        color: 'var(--dsw-alias-label-secondary)',
      },
      grid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(232px, 1fr))',
        gap: 12,
      },
      card: {
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        padding: '16px 16px 14px',
        borderRadius: 12,
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-layer-1)',
        transition: 'border-color 120ms ease',
      },
      cardHover: {
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        padding: '16px 16px 14px',
        borderRadius: 12,
        border: '1px solid var(--dsw-alias-brand-primary)',
        background: 'var(--dsw-alias-bg-layer-1)',
        transition: 'border-color 120ms ease',
      },
      cardTitle: { margin: 0, fontSize: 14, lineHeight: '20px', fontWeight: 600 },
      cardText: {
        margin: 0,
        flex: 1,
        fontSize: 13,
        lineHeight: '20px',
        color: 'var(--dsw-alias-label-secondary)',
      },
      button: {
        alignSelf: 'flex-start',
        marginTop: 6,
        padding: '6px 12px',
        borderRadius: 8,
        border: '1px solid var(--dsw-alias-border-l2)',
        background: 'transparent',
        color: 'var(--dsw-alias-label-primary)',
        font: 'inherit',
        fontSize: 13,
        lineHeight: '18px',
        cursor: 'pointer',
      },
      buttonHover: {
        alignSelf: 'flex-start',
        marginTop: 6,
        padding: '6px 12px',
        borderRadius: 8,
        border: '1px solid var(--dsw-alias-brand-primary)',
        background:
          'color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, var(--dsw-alias-bg-layer-1))',
        color: 'var(--dsw-alias-brand-primary)',
        font: 'inherit',
        fontSize: 13,
        lineHeight: '18px',
        cursor: 'pointer',
      },
      resource: {
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        padding: '10px 12px',
        borderRadius: 10,
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-layer-1)',
      },
      resourceUri: {
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        fontSize: 12,
        lineHeight: '18px',
        color: 'var(--dsw-alias-brand-primary)',
      },
      resourceLabel: {
        fontSize: 12,
        lineHeight: '18px',
        color: 'var(--dsw-alias-label-secondary)',
      },
      journalHead: {
        display: 'flex',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        gap: 12,
        flexWrap: 'wrap',
      },
      journalHeadLeft: { display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' },
      journalMeta: {
        fontSize: 12,
        lineHeight: '18px',
        color: 'var(--dsw-alias-label-secondary)',
        fontVariantNumeric: 'tabular-nums',
      },
      journalRefresh: {
        padding: '4px 10px',
        borderRadius: 8,
        border: '1px solid var(--dsw-alias-border-l2)',
        background: 'transparent',
        color: 'var(--dsw-alias-label-secondary)',
        font: 'inherit',
        fontSize: 12,
        lineHeight: '18px',
        cursor: 'pointer',
      },
      journalRefreshHover: {
        padding: '4px 10px',
        borderRadius: 8,
        border: '1px solid var(--dsw-alias-brand-primary)',
        background: 'transparent',
        color: 'var(--dsw-alias-brand-primary)',
        font: 'inherit',
        fontSize: 12,
        lineHeight: '18px',
        cursor: 'pointer',
      },
      journalRefreshBusy: {
        padding: '4px 10px',
        borderRadius: 8,
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'transparent',
        color: 'var(--dsw-alias-label-secondary)',
        font: 'inherit',
        fontSize: 12,
        lineHeight: '18px',
        cursor: 'default',
        opacity: 0.6,
      },
      journalList: {
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 12,
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-layer-1)',
        overflow: 'hidden',
      },
      entry: {
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        padding: '12px 14px',
        borderTop: '1px solid var(--dsw-alias-border-l1)',
      },
      entryFirst: { display: 'flex', flexDirection: 'column', gap: 6, padding: '12px 14px' },
      entryHead: { display: 'flex', alignItems: 'baseline', gap: 10, minWidth: 0 },
      entryDate: {
        flex: 'none',
        width: 42,
        fontSize: 12,
        lineHeight: '18px',
        fontVariantNumeric: 'tabular-nums',
        color: 'var(--dsw-alias-label-secondary)',
      },
      entryPayee: {
        flex: '0 1 auto',
        minWidth: 0,
        fontSize: 13,
        lineHeight: '20px',
        fontWeight: 600,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      },
      entryNarration: {
        flex: '1 1 auto',
        minWidth: 0,
        fontSize: 13,
        lineHeight: '20px',
        color: 'var(--dsw-alias-label-secondary)',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      },
      entryTags: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: 6,
        paddingLeft: 52,
      },
      tag: {
        padding: '0 6px',
        borderRadius: 6,
        fontSize: 11,
        lineHeight: '18px',
        color: 'var(--dsw-alias-brand-primary)',
        background:
          'color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, var(--dsw-alias-bg-layer-1))',
      },
      postings: {
        margin: 0,
        padding: 0,
        paddingLeft: 52,
        listStyle: 'none',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      },
      posting: {
        display: 'flex',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        gap: 16,
      },
      postingAccount: {
        minWidth: 0,
        fontSize: 12,
        lineHeight: '18px',
        color: 'var(--dsw-alias-label-secondary)',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      },
      postingAmount: {
        flex: 'none',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        fontSize: 12,
        lineHeight: '18px',
        fontVariantNumeric: 'tabular-nums',
        whiteSpace: 'nowrap',
      },
      journalNote: {
        margin: 0,
        fontSize: 12,
        lineHeight: '18px',
        color: 'var(--dsw-alias-label-secondary)',
      },
      journalEmpty: {
        margin: 0,
        padding: '18px 14px',
        fontSize: 13,
        lineHeight: '20px',
        color: 'var(--dsw-alias-label-secondary)',
        border: '1px dashed var(--dsw-alias-border-l1)',
        borderRadius: 12,
      },
      journalError: {
        margin: 0,
        padding: '14px',
        fontSize: 13,
        lineHeight: '20px',
        color: 'var(--dsw-alias-label-primary)',
        border: '1px solid var(--dsw-alias-border-l1)',
        borderRadius: 12,
        background: 'var(--dsw-alias-bg-layer-1)',
      },
      setup: {
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        padding: '16px',
        borderRadius: 12,
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-layer-1)',
      },
      setupTitle: { margin: 0, fontSize: 14, lineHeight: '20px', fontWeight: 600 },
      setupBody: {
        margin: 0,
        fontSize: 13,
        lineHeight: '20px',
        color: 'var(--dsw-alias-label-secondary)',
      },
      setupRow: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
      setupInput: {
        flex: '1 1 240px',
        minWidth: 0,
        padding: '6px 10px',
        borderRadius: 8,
        border: '1px solid var(--dsw-alias-border-l2)',
        background: 'var(--dsw-alias-bg-base)',
        color: 'var(--dsw-alias-label-primary)',
        font: 'inherit',
        fontSize: 13,
        lineHeight: '18px',
      },
      setupButton: {
        flex: 'none',
        padding: '6px 12px',
        borderRadius: 8,
        border: '1px solid var(--dsw-alias-brand-primary)',
        background:
          'color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, var(--dsw-alias-bg-layer-1))',
        color: 'var(--dsw-alias-brand-primary)',
        font: 'inherit',
        fontSize: 13,
        lineHeight: '18px',
        cursor: 'pointer',
      },
      setupButtonBusy: {
        flex: 'none',
        padding: '6px 12px',
        borderRadius: 8,
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'transparent',
        color: 'var(--dsw-alias-label-secondary)',
        font: 'inherit',
        fontSize: 13,
        lineHeight: '18px',
        cursor: 'default',
        opacity: 0.6,
      },
      setupSaved: {
        margin: 0,
        fontSize: 13,
        lineHeight: '20px',
        color: 'var(--dsw-alias-brand-primary)',
      },
      setupError: {
        margin: 0,
        fontSize: 13,
        lineHeight: '20px',
        color: 'var(--dsw-alias-label-primary)',
      },
      footer: {
        paddingTop: 16,
        borderTop: '1px solid var(--dsw-alias-border-l1)',
        fontSize: 12,
        lineHeight: '18px',
        color: 'var(--dsw-alias-label-secondary)',
      },
    };

    /** One quick question: title, one-line summary and a working copy of the prompt. */
    function QuickCard(props) {
      const [hover, setHover] = React.useState(false);
      const [buttonHover, setButtonHover] = React.useState(false);
      return h(
        'article',
        {
          style: hover ? S.cardHover : S.card,
          onMouseEnter: () => setHover(true),
          onMouseLeave: () => setHover(false),
        },
        h('h3', { style: S.cardTitle }, props.title),
        h('p', { style: S.cardText }, props.text),
        h(
          'button',
          {
            type: 'button',
            'aria-label': props.title + ' · ' + props.action,
            style: buttonHover ? S.buttonHover : S.button,
            onMouseEnter: () => setButtonHover(true),
            onMouseLeave: () => setButtonHover(false),
            onClick: props.onOpen,
          },
          props.action,
        ),
      );
    }

    /** Replace `{name}` placeholders without depending on locale formatting. */
    function fill(template, values) {
      return template.replace(/\{(\w+)\}/g, (match, key) =>
        values[key] === undefined ? match : String(values[key]),
      );
    }

    function formatMoney(amount, localeId) {
      try {
        return new Intl.NumberFormat(localeId || undefined, {
          style: 'currency',
          currency: 'CNY',
          maximumFractionDigits: 2,
        }).format(amount);
      } catch {
        return amount + ' CNY';
      }
    }

    /** Paste a personal access token once; the Host writes it for the next boot. */
    function TokenSetup(props) {
      const tr = props.tr;
      const [value, setValue] = React.useState('');
      const [phase, setPhase] = React.useState('idle');
      const [error, setError] = React.useState('');

      const submit = event => {
        event.preventDefault();
        const token = value.trim();
        if (token === '') {
          setError(tr('setup.invalid'));
          return;
        }
        setPhase('saving');
        setError('');
        fetch(TOKEN_ROUTE, {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ token }),
        })
          .then(response =>
            response
              .json()
              .catch(() => null)
              .then(body => ({ status: response.status, body })),
          )
          .then(({ status, body }) => {
            if (!body || !body.ok) {
              throw new Error((body && (body.error || body.code)) || 'HTTP ' + status);
            }
            setValue('');
            setPhase('saved');
          })
          .catch(reason => {
            setPhase('idle');
            setError(fill(tr('setup.error'), { error: String((reason && reason.message) || reason) }));
          });
      };

      if (phase === 'saved') {
        return h(
          'section',
          { style: S.setup, 'aria-live': 'polite' },
          h('h3', { style: S.setupTitle }, tr('setup.title')),
          h('p', { style: S.setupSaved }, tr('setup.saved')),
        );
      }

      return h(
        'section',
        { style: S.setup },
        h('h3', { style: S.setupTitle }, tr('setup.title')),
        h('p', { style: S.setupBody }, tr('setup.body')),
        h(
          'form',
          { style: { display: 'contents' }, onSubmit: submit },
          h(
            'div',
            { style: S.setupRow },
            h('input', {
              type: 'password',
              name: 'token',
              value,
              placeholder: tr('setup.placeholder'),
              autoComplete: 'off',
              spellCheck: false,
              'aria-label': tr('setup.placeholder'),
              style: S.setupInput,
              onChange: event => setValue(event.target.value),
            }),
            h(
              'button',
              {
                type: 'submit',
                disabled: phase === 'saving',
                'aria-busy': phase === 'saving' ? 'true' : 'false',
                style: phase === 'saving' ? S.setupButtonBusy : S.setupButton,
              },
              phase === 'saving' ? tr('setup.saving') : tr('setup.action'),
            ),
          ),
          error ? h('p', { style: S.setupError, role: 'alert' }, error) : null,
        ),
      );
    }

    /** The last 30 days of postings, grouped into transactions by the Host half. */
    function JournalSection(props) {
      const tr = props.tr;
      const localeId = props.localeId;
      const [state, setState] = React.useState({ phase: 'loading' });
      const [reload, setReload] = React.useState(0);
      const [hover, setHover] = React.useState(false);

      React.useEffect(() => {
        const controller = new AbortController();
        let alive = true;
        setState(previous => ({ phase: 'loading', data: previous.data }));
        fetch(JOURNAL_ROUTE + '?days=30', {
          signal: controller.signal,
          cache: 'no-store',
          headers: { accept: 'application/json' },
        })
          .then(response =>
            response
              .json()
              .then(body => ({ status: response.status, body }))
              .catch(() => ({ status: response.status, body: null })),
          )
          .then(({ status, body }) => {
            if (!alive) return;
            if (body && body.ok && Array.isArray(body.entries)) {
              setState({ phase: 'ready', data: body });
              return;
            }
            setState({
              phase: 'error',
              code: body && body.code,
              error: (body && body.error) || 'HTTP ' + status,
            });
          })
          .catch(error => {
            if (!alive || (error && error.name === 'AbortError')) return;
            setState({
              phase: 'error',
              code: 'network',
              error: String((error && error.message) || error),
            });
          });
        return () => {
          alive = false;
          controller.abort();
        };
      }, [reload]);

      const data = state.data;
      const busy = state.phase === 'loading';
      const meta = data
        ? fill(tr('journal.summary'), {
            count: data.total === undefined ? data.count : data.total,
            amount: formatMoney(data.expense ? data.expense.amount : 0, localeId),
          })
        : '';
      const journalTitle =
        data && data.fallback
          ? data.count > 0
            ? fill(tr('journal.titleFallback'), { count: data.count })
            : tr('journal.titleAll')
          : tr('journal.title');

      let content;
      if (state.phase === 'error') {
        content = h(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: 12 } },
          h(
            'p',
            { style: S.journalError, role: 'status' },
            state.code === 'outdated-server'
              ? tr('journal.outdated')
              : state.code === 'missing-tool' || state.code === 'disconnected'
                ? tr('journal.missing')
                : fill(tr('journal.error'), { error: state.error }),
          ),
          state.code === 'disconnected' ? h(TokenSetup, { tr }) : null,
        );
      } else if (data === undefined) {
        content = h('p', { style: S.journalEmpty }, tr('journal.loading'));
      } else if (data.entries.length === 0) {
        content = h(
          'p',
          { style: S.journalEmpty },
          data.fallback ? tr('journal.emptyAll') : tr('journal.empty'),
        );
      } else {
        content = h(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: 8 } },
          h(
            'div',
            { style: S.journalList },
            data.entries.map((entry, index) =>
              h(
                'article',
                { key: entry.id + ':' + index, style: index === 0 ? S.entryFirst : S.entry },
                h(
                  'div',
                  { style: S.entryHead },
                  h(
                    'time',
                    { style: S.entryDate, dateTime: entry.date, title: entry.date },
                    entry.date.slice(5),
                  ),
                  entry.payee
                    ? h('span', { style: S.entryPayee, title: entry.payee }, entry.payee)
                    : null,
                  h(
                    'span',
                    { style: S.entryNarration, title: entry.narration },
                    entry.narration || '—',
                  ),
                ),
                entry.tags && entry.tags.length > 0
                  ? h(
                      'div',
                      { style: S.entryTags },
                      entry.tags.map(tag =>
                        h('span', { key: tag, style: S.tag, title: tag }, '#' + tag),
                      ),
                    )
                  : null,
                h(
                  'ul',
                  { style: S.postings },
                  entry.postings.map((posting, postingIndex) =>
                    h(
                      'li',
                      { key: postingIndex, style: S.posting },
                      h(
                        'span',
                        { style: S.postingAccount, title: posting.account },
                        posting.display || posting.account,
                      ),
                      h('span', { style: S.postingAmount }, posting.amount),
                    ),
                  ),
                ),
              ),
            ),
          ),
          data.truncated
            ? h('p', { style: S.journalNote }, tr('journal.truncated'))
            : null,
          h(
            'p',
            { style: S.journalNote },
            data.fallback
              ? fill(tr('journal.fallbackNote'), {
                  count: data.count,
                  start: data.start,
                  end: data.end,
                })
              : fill(tr('journal.note'), { start: data.start, end: data.end }),
          ),
        );
      }

      return h(
        'section',
        { style: S.section, 'aria-labelledby': 'beancount-panel-journal' },
        h(
          'div',
          { style: S.journalHead },
          h(
            'div',
            { style: S.journalHeadLeft },
            h(
              'h2',
              { id: 'beancount-panel-journal', style: S.sectionTitle },
              journalTitle,
            ),
            meta ? h('span', { style: S.journalMeta }, meta) : null,
          ),
          h(
            'button',
            {
              type: 'button',
              disabled: busy,
              'aria-busy': busy ? 'true' : 'false',
              style: busy ? S.journalRefreshBusy : hover ? S.journalRefreshHover : S.journalRefresh,
              onMouseEnter: () => setHover(true),
              onMouseLeave: () => setHover(false),
              onClick: () => setReload(value => value + 1),
            },
            tr('journal.refresh'),
          ),
        ),
        content,
      );
    }

    return {
      inject: ['slots', 'locale', 'uiWorkspace'],
      apply(ctx) {
        const slots = ctx.slots;
        const locale = ctx.locale;
        const uiWorkspace = ctx.uiWorkspace;
        const t = locale.bind(NS);
        const subscribeLocale = listener => locale.subscribe(listener);
        const readLocale = () => locale.getLocale();

        function LedgerPanel() {
          const localeSnapshot = React.useSyncExternalStore(subscribeLocale, readLocale);
          const tr = locale.bind(NS);
          const localeId = localeSnapshot && localeSnapshot.active;
          const openPrompt = prompt => {
            uiWorkspace.startSession(undefined, { prompt, whenDraftExists: 'keep' });
          };
          const cards = [
            {
              key: 'monthly',
              title: tr('quick.monthly.title'),
              text: tr('quick.monthly.text'),
              prompt: tr('quick.monthly.prompt'),
            },
            {
              key: 'insight',
              title: tr('quick.insight.title'),
              text: tr('quick.insight.text'),
              prompt: tr('quick.insight.prompt'),
            },
            {
              key: 'overview',
              title: tr('quick.overview.title'),
              text: tr('quick.overview.text'),
              prompt: tr('quick.overview.prompt'),
            },
          ];
          const resources = [
            { uri: 'ledger://accounts', label: tr('res.accounts') },
            { uri: 'ledger://tags', label: tr('res.tags') },
            { uri: 'ledger://bql-reference', label: tr('res.bql') },
            { uri: 'ledger://main.bean', label: tr('res.main') },
          ];
          return h(
            'div',
            { style: S.root },
            h(
              'div',
              { style: S.inner },
              h(
                'header',
                { style: S.head },
                h('span', { style: S.mark }, h(Glyph, { size: 22 })),
                h(
                  'div',
                  null,
                  h('h1', { style: S.title }, tr('title')),
                  h('p', { style: S.subtitle }, tr('subtitle')),
                ),
              ),
              h('p', { style: S.intro }, tr('intro')),
              h(JournalSection, { tr, localeId }),
              h(
                'section',
                { style: S.section, 'aria-labelledby': 'beancount-panel-quick' },
                h(
                  'h2',
                  { id: 'beancount-panel-quick', style: S.sectionTitle },
                  tr('quick.title'),
                ),
                h(
                  'div',
                  { style: S.grid },
                  cards.map(card =>
                    h(QuickCard, {
                      key: card.key,
                      title: card.title,
                      text: card.text,
                      action: tr('quick.action'),
                      onOpen: () => openPrompt(card.prompt),
                    }),
                  ),
                ),
              ),
              h(
                'section',
                { style: S.section, 'aria-labelledby': 'beancount-panel-resources' },
                h(
                  'h2',
                  { id: 'beancount-panel-resources', style: S.sectionTitle },
                  tr('res.title'),
                ),
                h(
                  'div',
                  { style: S.grid },
                  resources.map(resource =>
                    h(
                      'div',
                      { key: resource.uri, style: S.resource },
                      h('code', { style: S.resourceUri }, resource.uri),
                      h('span', { style: S.resourceLabel }, resource.label),
                    ),
                  ),
                ),
              ),
              h('footer', { style: S.footer }, tr('footer')),
            ),
          );
        }

        ctx.effect(
          () => {
            const disposeZh = locale.register(NS, 'zh', ZH);
            const disposeEn = locale.register(NS, 'en', EN);
            return () => {
              disposeEn();
              disposeZh();
            };
          },
          'beancount-panel: dictionaries',
        );

        ctx.effect(
          () =>
            slots.inject('main', () =>
              slots.register({ name: 'main', key: PANEL_ID }, LedgerPanel),
            ),
          'beancount-panel: main panel',
        );

        ctx.effect(
          () =>
            slots.inject('sidebar.panellist', () =>
              slots.register(
                {
                  name: 'sidebar.panellist',
                  id: PANEL_ID,
                  order: 15,
                  label: () => t('title'),
                },
                Glyph,
              ),
            ),
          'beancount-panel: sidebar entry',
        );
      },
    };
  },
});
