// Incremental reduced projection. Only explicitly authorized real-user text gets a bounded/redacted preview.
export const STATIONS = ['you', 'model', 'memory', 'files', 'shell', 'network', 'browser', 'agents', 'skills', 'hooks', 'other'];
const SKILLS = new Set(['hf-clarify', 'hf-plan', 'hf-build', 'hf-verify', 'hf-ship', 'hf-rules']);
const TOOLS = {
  read: ['files', 'Read'], read_image: ['files', 'Read image'], write: ['files', 'Write'], edit: ['files', 'Edit'], apply_patch: ['files', 'Patch'], glob: ['files', 'Find files'], grep: ['files', 'Search files'],
  bash: ['shell', 'Shell'], pwsh: ['shell', 'PowerShell'], terminal_open: ['shell', 'Terminal'], terminal_read: ['shell', 'Read terminal'], terminal_signal: ['shell', 'Signal terminal'], terminal_close: ['shell', 'Close terminal'], terminal_list: ['shell', 'List terminals'],
  web_fetch: ['network', 'Fetch web'], web_search: ['network', 'Search web'],
  subagent: ['agents', 'Subagent'], subagent_fork: ['agents', 'Fork agent'], subagent_codex: ['agents', 'Codex agent'], subagent_claude_code: ['agents', 'Claude agent'], list_agents: ['agents', 'List agents'], send_message: ['agents', 'Message agent'], wait_agent: ['agents', 'Wait for agent'], workflow: ['agents', 'Workflow'], job_list: ['agents', 'List jobs'], job_output: ['agents', 'Job output'], job_kill: ['agents', 'Stop job'],
  skill: ['skills', 'Skill'], ask_user_question: ['you', 'Ask user'], todo_write: ['you', 'Update tasks'], present: ['you', 'Present files'],
  plugin_manager: ['hooks', 'Plugin Manager'], plugin_market: ['network', 'Plugin market'],
  cordis_inspect_list: ['hooks', 'List runtime inspectors'], cordis_inspect_query: ['hooks', 'Inspect runtime'],
  create_goal: ['you', 'Create goal'], get_goal: ['you', 'Read goal'], update_goal: ['you', 'Update goal'],
  schedule_create: ['you', 'Create scheduled task'], schedule_edit: ['you', 'Edit scheduled task'], schedule_list: ['you', 'List scheduled tasks'], schedule_view: ['you', 'View scheduled task'],
  create_worktree: ['files', 'Create worktree'], working_directory: ['files', 'Working directory'],
  load_workspace_dependencies: ['hooks', 'Inspect workspace dependencies'], list_subagent_models: ['agents', 'List agent models'],
};
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const natural = value => Number.isSafeInteger(value) && value >= 0;
const identity = value => typeof value === 'string' && value.length > 0 && value.length <= 512;
export function initState() {
  return { rows: [], counts: Object.fromEntries(STATIONS.map(key => [key, 0])), latestSkill: null, revision: 0, omitted: 0, edges: [], model: { name: null, provider: null }, cursor: { turn: null, step: null, attempt: 0 }, tools: {} };
}
function timestamp(value) {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) return value;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(value)) return null;
  const parsed = Date.parse(value); return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}
function digest(value) {
  let a = 2166136261, b = 5381;
  for (let i = 0; i < value.length; i++) { a = Math.imul(a ^ value.charCodeAt(i), 16777619); b = Math.imul(b, 33) ^ value.charCodeAt(i); }
  return `${(a >>> 0).toString(16)}:${(b >>> 0).toString(16)}`;
}
const callKey = value => `tool:${digest(value)}`;
function parseArgs(value) { try { const parsed = JSON.parse(value); return object(parsed) ? parsed : {}; } catch { return {}; } }
function safeModel(value) {
  if (typeof value !== 'string') return null;
  const clean = value.replace(/[\u0000-\u001f\u007f-\u009f]/g, '').slice(0, 80).trim();
  return clean || null;
}
function userPreview(content) {
  // UserMessage.content is readonly ContentBlock[]; only TextBlock has the visible user text.
  if (!Array.isArray(content)) return null;
  const texts = [];
  let remaining = 8192;
  for (const block of content) {
    if (!object(block) || block.type !== 'text' || typeof block.text !== 'string') continue;
    texts.push(block.text.slice(0, remaining));
    remaining -= Math.min(remaining, block.text.length);
    if (remaining <= 0) break;
  }
  return scrubText(texts.join('\n'), 600);
}
function scrubText(value, max) {
  if (typeof value !== 'string') return null;
  let text = value.slice(0, 8192).replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '');
  // Best-effort masking, before display truncation so a boundary never exposes a secret prefix.
  text = text.replace(/\bBearer\s+[^\s,;"'<>]+/gi, 'Bearer [redacted]')
    .replace(/(\b(?:password|passwd|pwd|api[_ -]?key|access[_ -]?token|refresh[_ -]?token|token|secret)\b\s*["']?\s*[:=]\s*)(?:"[^"\n]*"?|'[^'\n]*'?|[^\s,;<>]+)/gi, '$1[redacted]')
    .replace(/\b(?:sk-[a-z0-9_-]{8,}|gh[pousr]_[a-z0-9_]{12,}|github_pat_[a-z0-9_]{12,}|AKIA[A-Z0-9]{16})\b/gi, '[redacted]')
    .replace(/\beyJ[a-z0-9_-]+\.[a-z0-9_-]+\.[a-z0-9_-]+\b/gi, '[redacted]')
    .trim();
  if (!text) return null;
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}
export function safeBasename(value) {
  if (typeof value !== 'string' || value.length > 4096 || /^[a-z][a-z0-9+.-]*:\/\//i.test(value)) return null;
  const parts = value.replaceAll('\\', '/').split('/').filter(Boolean);
  const name = (parts.at(-1) ?? '').replace(/[. ]+$/, '');
  if (!name || name === '.' || name === '..' || /[\u0000-\u001f\u007f-\u009f:*?<>|]/.test(name)) return null;
  if (parts.some(part => /^\.ssh[. ]*$/i.test(part)) || /^\.env(?:\.|$)/i.test(name) || /\.(pem|key)$/i.test(name) || /^(credentials(?:\.|$)|id_(?:rsa|dsa|ecdsa|ed25519)(?:\.|$)|\.npmrc$|\.pypirc$|\.netrc$)/i.test(name)) return '[redacted]';
  // Display a conventional filename only; arbitrary strings and URLs are not labels.
  if (name.length > 80 || !/^[\p{L}\p{N}_. ()@+-]+\.(?:[a-z0-9]{1,12})$/iu.test(name)) return null;
  return name;
}
const PLUGIN_ACTIONS = {
  list_plugins: 'List plugins', list_bundles: 'List bundles', set_plugin: 'Change plugin activation', set_bundle: 'Change bundle activation', install_bundle: 'Install plugin bundle', remove_bundle: 'Remove plugin bundle', list_version_exemptions: 'List version exemptions', set_version_exemption: 'Change version exemption',
};
const MARKET_ACTIONS = { list_indexes: 'List plugin markets', list_plugins: 'Find marketplace plugins', list_versions: 'List plugin versions' };
const GOAL_ACTIONS = { edit: 'Edit goal', pause: 'Pause goal', resume: 'Resume goal', complete: 'Complete goal', blocked: 'Mark goal blocked' };
function allowed(map, key) { return typeof key === 'string' && Object.hasOwn(map, key) ? map[key] : null; }
function toolAction(name, args, label) {
  if (name === 'read') {
    const offset = args.offset === undefined ? 1 : args.offset;
    if (!Number.isSafeInteger(offset) || offset < 1) return 'Read file';
    if (args.limit === undefined) return `Read from line ${offset}`;
    if (!Number.isSafeInteger(args.limit) || args.limit < 1 || args.limit - 1 > Number.MAX_SAFE_INTEGER - offset) return 'Read file';
    return `Read lines ${offset}–${offset + (args.limit - 1)}`;
  }
  if (['bash', 'pwsh', 'terminal_open', 'subagent', 'subagent_fork', 'subagent_codex', 'subagent_claude_code'].includes(name)) {
    return scrubText(args.description, 160)?.replace(/\s+/g, ' ') ?? label;
  }
  if (name === 'glob' || name === 'grep') {
    const scope = safeBasename(args.path);
    return `${name === 'glob' ? 'Find files' : 'Search file contents'}${scope ? ` in ${scope}` : ' in selected scope'}`;
  }
  if (name === 'plugin_manager') return allowed(PLUGIN_ACTIONS, args.action) ?? 'Manage plugins';
  if (name === 'plugin_market') return allowed(MARKET_ACTIONS, args.action) ?? 'Browse plugin market';
  if (name === 'update_goal') return allowed(GOAL_ACTIONS, args.action) ?? 'Update goal';
  if (name === 'schedule_edit') return args.action === 'delete' ? 'Delete scheduled task' : 'Edit scheduled task';
  if (name === 'write') return 'Write file';
  if (name === 'edit') return 'Replace text in file';
  if (name === 'apply_patch') return 'Apply file patch';
  if (name === 'read_image') return 'Read image';
  return Object.hasOwn(TOOLS, name) ? label : null;
}
// Tool names link a row to the plugin that registers it. MCP tools fold to one marker so server/tool names stay
// private. Any other tool comes from an installed plugin (your own included): its plain name is kept so the map can
// show that plugin; names that are not a plain identifier are dropped. Arguments are never kept for these tools.
const PLAIN_TOOL = /^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;
function safeToolName(value) { return typeof value !== 'string' ? null : Object.hasOwn(TOOLS, value) ? value : /^mcp__/.test(value) ? 'mcp__*' : PLAIN_TOOL.test(value) && !(value in Object.prototype) ? value : null; }
function toolInfo(name) {
  if (Object.hasOwn(TOOLS, name)) return TOOLS[name];
  // These are explicit tool namespaces, not inferred from command text.
  if (/^(?:mcp__)?(?:browser|playwright|chrome)(?:__|[_.])/.test(name)) return ['browser', 'Browser'];
  if (/^mcp__/.test(name)) return ['network', 'MCP'];
  return ['other', 'Other'];
}
function bounded(state, updates) {
  const next = { ...state, ...updates };
  let done = 60, running = 128, omitted = state.omitted;
  const rows = [];
  for (let i = next.rows.length - 1; i >= 0; i--) {
    const row = next.rows[i];
    if ((row.status === 'running' ? running-- : done--) > 0) rows.push(row); else omitted++;
  }
  rows.reverse();
  const ids = new Set(rows.map(row => row.id));
  return { ...next, rows, edges: next.edges.filter(edge => ids.has(edge.from) && ids.has(edge.to)).slice(-120), omitted, revision: state.revision + 1 };
}
function edge(from, to, event, label, status = to.status) {
  return { id: `edge:${event.seq}:${label}:${from.id}:${to.id}`, from: from.id, to: to.id, fromStation: from.station, toStation: to.station, seq: event.seq, time: timestamp(event.time), status, label };
}
// Whole-session tool counters keyed by allowlisted tool name; unlike rows they are never trimmed.
// Whole-session counters per tool, plus a short log of its latest calls. The log outlives the bounded rows, so a tool
// called long ago still shows what its recent calls did. Entries carry only the safe action/detail the rows carry.
export const TOOL_LOG = 15;
function tally(tools, row, field) {
  // `first` is the event seq of the tool's first call: the map keeps plugins in the order they were first used.
  const prior = tools[row.tool] ?? { station: row.station, calls: 0, errors: 0, first: row.seq, log: [] };
  return { ...tools, [row.tool]: { ...prior, [field]: prior[field] + 1 } };
}
function logEntry(row) {
  return { id: row.id, status: row.status, action: row.action, detail: row.detail, start: row.start, end: row.end, turn: row.turn, step: row.step };
}
function logCall(tools, row) {
  const prior = tools[row.tool];
  return { ...tools, [row.tool]: { ...prior, log: [...(prior.log ?? []).filter(item => item.id !== row.id), logEntry(row)].slice(-TOOL_LOG) } };
}
function logSettle(tools, row) {
  const prior = tools[row.tool];
  if (!prior) return tools;
  return { ...tools, [row.tool]: { ...prior, log: (prior.log ?? []).map(item => item.id === row.id ? logEntry(row) : item) } };
}
function start(state, row, event, parent, label = 'order') {
  if (state.rows.some(item => item.id === row.id)) return state;
  const edges = parent ? [...state.edges, edge(parent, row, event, label)] : state.edges;
  const tools = row.tool ? logCall(tally(state.tools, row, 'calls'), row) : state.tools;
  return bounded(state, { rows: [...state.rows, row], edges, tools, counts: { ...state.counts, [row.station]: state.counts[row.station] + 1 } });
}
function makeRow(event, station, label, kind, id, turn, step, detail = null, status = 'running') {
  const time = timestamp(event.time);
  return { id, station, label, status, start: time, end: status === 'running' ? null : time, seq: event.seq, endSeq: status === 'running' ? null : event.seq, skill: null, turn, step, detail, kind, preview: null, action: kind === 'model' ? 'Processing model step' : null, tool: null };
}
function modelFor(state, turn, step, runningOnly = false) {
  return state.rows.findLast(row => row.kind === 'model' && row.turn === turn && row.step === step && (!runningOnly || row.status === 'running'));
}
function settle(state, id, status, event, updateSkill = false, resultEdge = false) {
  const row = state.rows.find(item => item.id === id && item.status === 'running');
  if (!row) return state;
  const next = { ...row, status, end: Math.max(timestamp(event.time), row.start), endSeq: event.seq };
  const parent = resultEdge ? modelFor(state, row.turn, row.step) : null;
  const tools = row.tool ? logSettle(status === 'error' ? tally(state.tools, row, 'errors') : state.tools, next) : state.tools;
  return bounded(state, { tools, rows: state.rows.map(item => item === row ? next : item), latestSkill: updateSkill && status === 'success' && row.skill ? row.skill : state.latestSkill, edges: parent ? [...state.edges, edge(next, parent, event, 'result', status)] : state.edges });
}
function finishKind(stream) {
  if (!Array.isArray(stream)) return 'unknown';
  const record = stream.findLast(item => object(item) && item.type === 'chunk' && object(item.chunk) && item.chunk.type === 'finish');
  const kind = record?.chunk?.reason?.kind;
  return kind === 'error' ? 'error' : kind === 'aborted' ? 'cancelled' : ['stop', 'tool-calls', 'max-tokens'].includes(kind) ? 'success' : 'unknown';
}
function validState(state) {
  return object(state) && Array.isArray(state.rows) && Array.isArray(state.edges) && object(state.model) && object(state.cursor) && natural(state.cursor.attempt) && object(state.counts) && object(state.tools) && natural(state.revision) && natural(state.omitted) && STATIONS.every(key => natural(state.counts[key])) && state.rows.every(row => object(row) && typeof row.id === 'string' && STATIONS.includes(row.station) && (row.turn === null || natural(row.turn)) && (row.step === null || natural(row.step)));
}
export function applyEvent(state, event) {
  if (!validState(state) || !object(event) || typeof event.type !== 'string' || !natural(event.seq) || !object(event.data) || timestamp(event.time) === null) return state;
  const data = event.data;
  if (event.type === 'turn/start') {
    if (!natural(data.turn)) return state;
    return bounded(state, { cursor: { turn: data.turn, step: null, attempt: 0 } });
  }
  if (event.type === 'request/context') {
    const model = { name: safeModel(data.model), provider: safeModel(data.provider) };
    if (!model.name || !model.provider || JSON.stringify(model) === JSON.stringify(state.model)) return state;
    return bounded(state, { model });
  }
  if (event.type === 'user/message') {
    if (!object(data.source) || !identity(data.source.kind)) return state;
    const kind = data.source.kind;
    const station = kind === 'user' ? 'you' : kind === 'compact-checkpoint' ? 'memory' : ['skill-invocation', 'skill-catalog'].includes(kind) ? 'skills' : ['agent-instructions', 'time-context', 'runtime-context'].includes(kind) ? 'hooks' : 'other';
    const label = kind === 'user' ? 'User message' : station === 'memory' ? 'Memory context' : station === 'skills' ? 'Skill context' : 'Injected context';
    const row = makeRow(event, station, label, kind === 'user' ? 'user' : 'context', `context:${event.seq}`, state.cursor.turn, state.cursor.step, null, 'success');
    if (kind === 'user') row.preview = userPreview(data.content);
    return start(state, row, event);
  }
  if (event.type === 'compaction/start') {
    if (!identity(data.compactionId) || !(data.turn === null || natural(data.turn))) return state;
    const row = makeRow(event, 'memory', 'Context compaction', 'context', `compaction:${digest(data.compactionId)}`, data.turn, data.turn === null ? null : state.cursor.step);
    return start(state, row, event);
  }
  if (event.type === 'compaction/end') {
    if (!identity(data.compactionId)) return state;
    return settle(state, `compaction:${digest(data.compactionId)}`, data.error !== undefined ? 'error' : 'success', event);
  }
  if (event.type === 'system/message' || event.type === 'developer/message') {
    if (!natural(data.turn) || !natural(data.step) || !object(data.message)) return state;
    return start(state, makeRow(event, 'hooks', event.type === 'system/message' ? 'System context' : 'Developer context', 'context', `context:${event.seq}`, data.turn, data.step, null, 'success'), event);
  }
  if (event.type === 'tool/call') {
    if (!identity(data.callId) || typeof data.name !== 'string' || typeof data.arguments !== 'string' || !natural(data.turn) || !natural(data.step)) return state;
    const [station, label] = toolInfo(data.name), args = parseArgs(data.arguments);
    const skill = data.name === 'skill' && SKILLS.has(args.name) ? args.name : null;
    const detail = station === 'files' ? safeBasename(args.file_path ?? args.path) : skill;
    const row = { ...makeRow(event, station, label, 'tool', callKey(data.callId), data.turn, data.step, detail), skill, action: toolAction(data.name, args, label), tool: safeToolName(data.name) };
    return start(state, row, event, modelFor(state, data.turn, data.step), 'dispatch');
  }
  if (event.type === 'tool/result') {
    if (!natural(data.turn) || !natural(data.step) || !object(data.message)) return state;
    const message = data.message;
    const id = identity(message.toolCallId) ? message.toolCallId : object(message.source) && identity(message.source.callId) ? message.source.callId : null;
    if (!id || (message.isError !== undefined && typeof message.isError !== 'boolean')) return state;
    const row = state.rows.find(item => item.id === callKey(id));
    if (!row || row.turn !== data.turn || row.step !== data.step) return state;
    return settle(state, callKey(id), message.isError === true || data.error != null ? 'error' : 'success', event, true, true);
  }
  if (event.type === 'step/start') {
    if (!natural(data.turn) || !natural(data.step)) return state;
    const row = makeRow(event, 'model', 'Model', 'model', `model:${data.turn}:${data.step}`, data.turn, data.step, 'Request attempt 1');
    const prior = state.rows.filter(item => item.turn === data.turn && (item.endSeq ?? item.seq) < event.seq).reduce((latest, item) => !latest || (item.endSeq ?? item.seq) > (latest.endSeq ?? latest.seq) ? item : latest, null);
    const next = start(state, row, event, prior, prior?.kind === 'user' ? 'request' : 'next-request');
    return next === state ? state : { ...next, cursor: { turn: data.turn, step: data.step, attempt: 1 } };
  }
  if (event.type === 'assistant/attempt' || event.type === 'assistant/message') {
    if (!natural(data.turn) || !natural(data.step) || (event.type === 'assistant/message' && (!object(data.message) || (data.interrupted !== undefined && data.interrupted !== true)))) return state;
    const row = modelFor(state, data.turn, data.step, true);
    if (!row) return state;
    const status = data.interrupted === true ? 'cancelled' : event.type === 'assistant/message' ? 'success' : finishKind(data.stream);
    let next = settle(state, row.id, status, event);
    const source = data.message?.source;
    if (event.type === 'assistant/message' && object(source) && source.kind === 'model') {
      const model = { name: safeModel(source.model), provider: safeModel(source.provider) };
      if (model.name && model.provider) next = { ...next, model };
    }
    return next;
  }
  if (event.type === 'llm/retry') {
    if (!natural(data.turn) || !natural(data.step) || !natural(data.retry) || data.retry < 1 || !identity(data.retryId) || !Number.isFinite(data.delayMs) || data.delayMs < 0) return state;
    const parent = modelFor(state, data.turn, data.step);
    return start(state, makeRow(event, 'model', 'Retry scheduled', 'retry', `retry:${digest(data.retryId)}:${data.retry}`, data.turn, data.step, `Retry ${data.retry}`), event, parent, 'retry');
  }
  if (event.type === 'llm/retry-started') {
    if (!natural(data.turn) || !natural(data.step) || !natural(data.retry) || data.retry < 1 || !identity(data.retryId)) return state;
    const retry = state.rows.find(row => row.id === `retry:${digest(data.retryId)}:${data.retry}` && row.turn === data.turn && row.step === data.step);
    if (!retry || retry.status !== 'running' || retry.detail !== `Retry ${data.retry}`) return state;
    let next = settle(state, retry.id, 'success', event);
    const ordinal = state.cursor.turn === data.turn && state.cursor.step === data.step ? state.cursor.attempt + 1 : state.rows.filter(row => row.kind === 'model' && row.turn === data.turn && row.step === data.step).length + 1;
    next = start(next, makeRow(event, 'model', 'Model', 'model', `model:${data.turn}:${data.step}:retry:${digest(data.retryId)}:${data.retry}`, data.turn, data.step, `Request attempt ${ordinal}`), event, retry, 'retry');
    return { ...next, cursor: { turn: data.turn, step: data.step, attempt: ordinal } };
  }
  if (event.type === 'step/end') {
    if (!natural(data.turn) || !natural(data.step)) return state;
    const row = modelFor(state, data.turn, data.step, true);
    return row ? settle(state, row.id, 'unknown', event) : state;
  }
  if (event.type === 'turn/end') {
    if (!natural(data.turn) || !object(data.reason) || typeof data.reason.kind !== 'string') return state;
    const status = ['interrupted', 'aborted'].includes(data.reason.kind) ? 'cancelled' : 'unknown';
    let changed = false;
    const rows = state.rows.map(row => { if (row.turn !== data.turn || row.status !== 'running') return row; changed = true; return { ...row, status, end: Math.max(timestamp(event.time), row.start), endSeq: event.seq }; });
    return changed ? bounded(state, { rows }) : state;
  }
  return state;
}
