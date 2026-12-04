// Harness inventory view model: harness frame -> plugin layers -> one plugin.
// Input is DSH's read-only pluginInventory/list snapshot plus the reduced harnessMap rows.
// Nothing here mutates plugins; tool ownership comes from an explicit table verified against
// DSH 0.2.2-rc.5 package sources, never from command text or guesses.

export const LAYERS = ['local', 'agent', 'llm', 'tools', 'session', 'ui', 'api', 'host', 'experimental', 'core'];

export function layerOf(moduleName) {
  const name = typeof moduleName === 'string' ? moduleName : '';
  if (!name.startsWith('@deepseek-ai/')) return 'local';
  const short = name.slice('@deepseek-ai/'.length);
  if (/^dsh-experimental-/.test(short)) return 'experimental';
  if (/^dsh-client-/.test(short)) return 'ui';
  if (/^dsh-(?:tool-|tools$|mcp-|skill|web(?:-|$)|bash|pwsh|terminal|fs(?:-|$)|shell|subprocess|computer-use|cua|office-kit)/.test(short)) return 'tools';
  if (/^dsh-(?:llm|token-meter|deepseek-llm)/.test(short)) return 'llm';
  if (/^dsh-(?:agent|subagent|compaction|system-prompt|goal|plan-mode|workflow|persona|schedule|repeat-tool|time-context|tmux-context|harness-dev-context)/.test(short)) return 'agent';
  if (/^dsh-session/.test(short)) return 'session';
  if (/^dsh-api-/.test(short)) return 'api';
  if (/^dsh-host-|^dsh-cordis-|^dsh-desktop-|^dsh-hmr$/.test(short)) return 'host';
  return 'core';
}

export function shortName(moduleName) {
  const name = typeof moduleName === 'string' ? moduleName : '';
  const unscoped = name.startsWith('@') && name.includes('/') ? name.slice(name.indexOf('/') + 1) : name;
  return unscoped.replace(/^cordis:/, '').replace(/^cordis-plugin-/, '').replace(/^dsh-(?:host-|client-)?/, '') || name;
}

// Tool name -> packages that register it (DSH 0.2.2-rc.5). Several candidates mean the profile picks one;
// the inventory then tells which candidate is actually loaded.
const D = name => `@deepseek-ai/${name}`;
export const TOOL_OWNERS = {
  read: [D('dsh-tool-fs')], read_image: [D('dsh-tool-fs')], write: [D('dsh-tool-fs')], edit: [D('dsh-tool-fs')], apply_patch: [D('dsh-tool-fs')],
  glob: [D('dsh-tool-fs-search')], grep: [D('dsh-tool-fs-search')],
  bash: [D('dsh-tool-bash'), D('dsh-tool-bash-persistent')], pwsh: [D('dsh-tool-pwsh'), D('dsh-tool-pwsh-persistent')],
  terminal_open: [D('dsh-tool-terminal')], terminal_read: [D('dsh-tool-terminal')], terminal_signal: [D('dsh-tool-terminal')], terminal_close: [D('dsh-tool-terminal')], terminal_list: [D('dsh-tool-terminal')],
  web_fetch: [D('dsh-tool-web')], web_search: [D('dsh-tool-web')],
  subagent: [D('dsh-tool-subagent')], subagent_fork: [D('dsh-tool-subagent')], subagent_codex: [D('dsh-tool-subagent')], subagent_claude_code: [D('dsh-tool-subagent')], list_subagent_models: [D('dsh-tool-subagent')],
  list_agents: [D('dsh-tool-subagent-control')], send_message: [D('dsh-tool-subagent-control')], wait_agent: [D('dsh-tool-subagent-control')],
  workflow: [D('dsh-tool-workflow')], job_list: [D('dsh-tool-jobs')], job_output: [D('dsh-tool-jobs')], job_kill: [D('dsh-tool-jobs')],
  skill: [D('dsh-tool-skill')], ask_user_question: [D('dsh-tool-ask-user')], todo_write: [D('dsh-tool-todo')], present: [D('dsh-tool-present')],
  plugin_manager: [D('dsh-plugin-manager')], plugin_market: [D('dsh-plugin-market')],
  cordis_inspect_list: [D('dsh-tool-cordis')], cordis_inspect_query: [D('dsh-tool-cordis')],
  create_goal: [D('dsh-tool-goal')], get_goal: [D('dsh-tool-goal')], update_goal: [D('dsh-tool-goal')],
  schedule_create: [D('dsh-tool-schedule')], schedule_edit: [D('dsh-tool-schedule')], schedule_list: [D('dsh-tool-schedule')], schedule_view: [D('dsh-tool-schedule')],
  create_worktree: [D('dsh-experimental-tool-worktree')], working_directory: [D('dsh-tool-working-directory')],
  load_workspace_dependencies: [D('dsh-tool-workspace-dependencies')],
};
const MCP_OWNERS = [D('dsh-mcp-client'), D('dsh-mcp-manager')];

export function toolOwners(tool) {
  if (typeof tool !== 'string') return [];
  if (Object.hasOwn(TOOL_OWNERS, tool)) return TOOL_OWNERS[tool];
  return tool === 'mcp__*' ? MCP_OWNERS : [];
}

const PHASES = ['active', 'pending', 'loading', 'failed', 'unloading', 'none'];
export const phaseOf = entry => entry.enabled === false ? 'disabled' : entry.fiberPhase ?? 'none';

function emptyCounts() { return Object.fromEntries([...PHASES, 'disabled', 'total'].map(key => [key, 0])); }

// Plugin key: the module name; Loader rows and preset rows of one module merge into one plugin.
export function harnessModel(snapshot, rows = [], toolTotals = null) {
  const entries = Array.isArray(snapshot?.entries) ? snapshot.entries : [];
  const presets = Array.isArray(snapshot?.agentPresets) ? snapshot.agentPresets : [];
  const plugins = new Map();
  const add = (row, source, preset) => {
    if (!row || typeof row.moduleName !== 'string') return;
    const key = row.moduleName;
    let plugin = plugins.get(key);
    if (!plugin) {
      plugin = { key, moduleName: row.moduleName, title: row.meta?.title, description: row.meta?.description, layer: layerOf(row.moduleName), loader: [], presets: [], tools: [], usage: null };
      plugins.set(key, plugin);
    }
    if (plugin.title === undefined && row.meta?.title !== undefined) plugin.title = row.meta.title;
    if (plugin.icon === undefined && typeof row.meta?.icon === 'string' && /^data:image\/(?:png|jpeg|gif|webp|svg\+xml);base64,/.test(row.meta.icon)) plugin.icon = row.meta.icon;
    if (plugin.description === undefined && row.meta?.description !== undefined) plugin.description = row.meta.description;
    if (source === 'loader') plugin.loader.push({ entryId: row.entryId, enabled: row.enabled !== false, fiberPhase: row.fiberPhase ?? null, diagnostic: typeof row.diagnostic === 'string' ? row.diagnostic : null });
    else plugin.presets.push({ id: preset.id, name: preset.name ?? preset.id, isDefault: preset.isDefault === true, entryId: row.entryId ?? null, enabled: row.enabled, condition: row.condition ?? null, fiberPhase: row.fiberPhase ?? null });
  };
  for (const entry of entries) add(entry, 'loader');
  for (const preset of presets) for (const row of Array.isArray(preset?.rows) ? preset.rows : []) add(row, 'preset', preset);

  // Effective phase: worst live state across Loader rows and live preset rows.
  for (const plugin of plugins.values()) {
    const states = [...plugin.loader.map(item => item.enabled ? item.fiberPhase ?? 'none' : 'disabled'), ...plugin.presets.map(item => item.enabled === false ? 'disabled' : item.fiberPhase ?? 'none')];
    plugin.phase = ['failed', 'loading', 'pending', 'unloading', 'active', 'none', 'disabled'].find(state => states.includes(state)) ?? 'none';
    plugin.diagnostic = plugin.loader.find(item => item.diagnostic)?.diagnostic ?? null;
  }

  // Tool usage. Calls and errors come from the whole-session per-tool counters (`toolTotals`) when given;
  // running calls, last call and recent calls come from the retained rows. Without totals, rows are counted.
  const ownersOf = tool => {
    const candidates = toolOwners(tool).filter(name => plugins.has(name));
    const live = candidates.filter(name => ['active', 'loading', 'pending'].includes(plugins.get(name).phase));
    return live.length ? live : candidates;
  };
  const usage = new Map();
  const entry = name => usage.get(name) ?? usage.set(name, { calls: 0, running: 0, errors: 0, last: null, tools: new Set(), recent: [], shared: false }).get(name);
  const counted = toolTotals !== null && typeof toolTotals === 'object';
  if (counted) for (const [tool, total] of Object.entries(toolTotals)) {
    if (!total || !(total.calls > 0)) continue;
    const owners = ownersOf(tool);
    for (const name of owners) { const item = entry(name); item.calls += total.calls; item.errors += total.errors ?? 0; item.tools.add(tool); if (owners.length > 1) item.shared = true; }
  }
  for (const row of Array.isArray(rows) ? rows : []) {
    if (row?.kind !== 'tool' || typeof row.tool !== 'string') continue;
    const owners = ownersOf(row.tool);
    for (const name of owners) {
      const item = entry(name);
      if (!counted) { item.calls++; if (row.status === 'error') item.errors++; }
      if (row.status === 'running') item.running++;
      if (item.last === null || row.start > item.last) item.last = row.start;
      item.tools.add(row.tool); if (owners.length > 1) item.shared = true;
      item.recent.push(row);
    }
  }
  for (const [name, item] of usage) {
    const plugin = plugins.get(name);
    plugin.usage = { calls: Math.max(item.calls, item.recent.length), running: item.running, errors: item.errors, last: item.last, shared: item.shared, tools: [...item.tools].sort(), recent: item.recent.slice(-8).reverse() };
  }
  for (const plugin of plugins.values()) plugin.tools = Object.keys(TOOL_OWNERS).filter(tool => TOOL_OWNERS[tool].includes(plugin.moduleName));
  for (const name of MCP_OWNERS) if (plugins.has(name)) plugins.get(name).tools = ['mcp__*'];

  const list = [...plugins.values()];
  const layers = LAYERS.map(id => {
    const items = list.filter(plugin => plugin.layer === id);
    const counts = emptyCounts();
    for (const plugin of items) { counts.total++; counts[plugin.phase] = (counts[plugin.phase] ?? 0) + 1; }
    return { id, plugins: items, counts, running: items.reduce((sum, plugin) => sum + (plugin.usage?.running ?? 0), 0), calls: items.reduce((sum, plugin) => sum + (plugin.usage?.calls ?? 0), 0) };
  }).filter(layer => layer.plugins.length > 0);
  const totals = emptyCounts();
  for (const plugin of list) { totals.total++; totals[plugin.phase] = (totals[plugin.phase] ?? 0) + 1; }
  return {
    layers, plugins: list, totals,
    presets: presets.map(preset => ({ id: preset.id, name: preset.name ?? preset.id, isDefault: preset.isDefault === true, broken: preset.broken ?? null, size: Array.isArray(preset.rows) ? preset.rows.length : 0 })),
    managementAvailable: snapshot?.managementAvailable === true,
    loaderEntries: entries.length,
    // How the plugin total is built: unique Loader modules, plus modules that appear only in preset compositions.
    loaderModules: new Set(entries.map(entry => entry.moduleName)).size,
    presetOnly: list.filter(plugin => plugin.loader.length === 0).length,
  };
}

// Station -> packages that implement it, for plugins that serve a station without a model tool call
// (LLM clients, compaction, context providers). Matched on the unscoped package name; client UI is excluded.
export const STATION_PACKAGES = {
  you: [/^dsh-tool-(?:ask-user|todo|goal|schedule|present)$/, /^dsh-(?:user-questions|goal(?:-|$)|schedule$)/],
  model: [/^dsh-llm(?:-|$)/, /^dsh-agent-loop$/, /^dsh-agent-default-model$/, /^dsh-token-meter$/, /^dsh-deepseek-llm/],
  memory: [/^dsh-compaction(?:-|$)/, /^dsh-session-checkpoint-policy$/, /^dsh-command-compact$/],
  files: [/^dsh-tool-(?:fs|fs-search|working-directory|str-replace-editor)$/, /^dsh-fs(?:-|$)/, /tool-worktree$/],
  shell: [/^dsh-tool-(?:bash|bash-persistent|pwsh|pwsh-persistent|terminal)$/, /^dsh-(?:bash|pwsh|terminal|shell|subprocess)(?:-|$)/],
  network: [/^dsh-tool-web$/, /^dsh-web-(?:fetch|search)/, /^dsh-mcp-/, /^dsh-plugin-market$/, /^dsh-http-proxy$/],
  browser: [/^dsh-(?:computer-use|cua)(?:-|$)/],
  agents: [/^dsh-tool-(?:subagent|subagent-control|workflow|jobs|agent-team)$/, /^dsh-(?:subagent|workflow|jobs|agent-team)(?:-|$)/],
  skills: [/^dsh-tool-skill$/, /^dsh-skill(?:-|$)/],
  hooks: [/^dsh-(?:agent-instructions|system-prompt|time-context|tmux-context|harness-dev-context|persona|repeat-tool-reminder|tool-cordis)$/, /^dsh-plugin-manager$/],
  other: [],
};

// Plugins behind one map station: owners of tool calls observed there, plus packages that implement the station.
// Usage is scoped to the station's retained rows.
export function stationPlugins(snapshot, station, rows = [], totals = null) {
  const scoped = (Array.isArray(rows) ? rows : []).filter(row => row?.station === station);
  const scopedTotals = totals && typeof totals === 'object' ? Object.fromEntries(Object.entries(totals).filter(([, total]) => total?.station === station)) : null;
  const model = harnessModel(snapshot, scoped, scopedTotals);
  const patterns = STATION_PACKAGES[station] ?? [];
  const rank = { failed: 0, loading: 1, pending: 1, unloading: 1, active: 2, none: 3, disabled: 4 };
  const plugins = model.plugins
    .filter(plugin => plugin.usage || (plugin.layer !== 'ui' && patterns.some(pattern => pattern.test(shortPackage(plugin.moduleName)))))
    .sort((a, b) => (b.usage?.running ?? 0) - (a.usage?.running ?? 0) || (b.usage?.calls ?? 0) - (a.usage?.calls ?? 0) || rank[a.phase] - rank[b.phase] || a.moduleName.localeCompare(b.moduleName));
  const status = { running: 0, success: 0, error: 0, cancelled: 0, unknown: 0 };
  for (const row of scoped) if (Object.hasOwn(status, row.status)) status[row.status]++;
  // Tool calls no loaded plugin could be linked to (unknown tool names, or owner not in the inventory).
  const loaded = new Set(model.plugins.map(plugin => plugin.moduleName));
  const unattributed = scoped.filter(row => row.kind === 'tool' && !toolOwners(row.tool).some(name => loaded.has(name))).length;
  return { plugins, status, retained: scoped.length, unattributed };
}
function shortPackage(moduleName) { return moduleName.startsWith('@deepseek-ai/') ? moduleName.slice('@deepseek-ai/'.length) : moduleName; }

// Map badges per station: only plugins that served a tool call in this session are drawn.
// Up to `max` get a named badge with their call count; further used plugins fold into "+N".
export function mapPlugins(snapshot, rows = [], max = 2, totals = null) {
  const out = {};
  for (const station of Object.keys(STATION_PACKAGES)) {
    const used = stationPlugins(snapshot, station, rows, totals).plugins.filter(plugin => plugin.usage?.calls > 0)
      .sort((a, b) => b.usage.running - a.usage.running || b.usage.calls - a.usage.calls);
    const chips = used.slice(0, max);
    const labels = badgeLabels(chips.map(plugin => plugin.moduleName));
    out[station] = {
      chips: chips.map((plugin, index) => ({ key: plugin.key, moduleName: plugin.moduleName, abbr: labels[index], phase: plugin.phase, calls: plugin.usage.calls, running: plugin.usage.running, errors: plugin.usage.errors })),
      more: used.length - chips.length,
      total: used.length,
    };
  }
  return out;
}
// Readable short names: drop the dsh-/tool-/experimental- prefixes, keep up to 8 characters,
// and fall back to more of the name when two badges of one station would read the same.
// Tools DSH ships are in TOOL_OWNERS; MCP tools fold to one marker. Anything else came from a plugin you added.
export const isOwnTool = tool => typeof tool === 'string' && tool !== 'mcp__*' && !Object.hasOwn(TOOL_OWNERS, tool);
const slug = value => value.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
export function guessOwner(tool, moduleNames) {
  const name = slug(tool);
  let best = null, size = 0;
  for (const moduleName of moduleNames) {
    const base = slug(String(moduleName).split('/').pop().replace(/^(?:dsh-)?(?:plugin-|tool-)?/, ''));
    if (base.length >= 3 && (name === base || name.startsWith(base + '_')) && base.length > size) { best = moduleName; size = base.length; }
  }
  return best;
}
export function badgeLabels(moduleNames) {
  const base = moduleNames.map(name => shortName(name).replace(/^(?:tool|experimental|client-ui)-/, ''));
  const short = base.map(name => name.split('-')[0].slice(0, 8));
  return short.map((label, index) => short.indexOf(label) !== short.lastIndexOf(label) ? base[index].slice(0, 10) : label);
}
export function badgeText(moduleName) { return badgeLabels([moduleName])[0]; }

// ---- Personal harness: the user's profile composition, not every DSH plugin. ----
// A harness = DSH + its plugin set (as harness-bench defines it): the bundles the profile selects, in order,
// plus the agent presets that give sessions their model-facing plugins. `bundles` is pluginManager/listBundles.
const BASE_BUNDLES = new Set(['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app', '@deepseek-ai/dsh-headless']);
export function bundleKind(bundle) {
  if (BASE_BUNDLES.has(bundle?.name)) return 'base';
  if (bundle?.official === true || /^@deepseek-ai\//.test(bundle?.name ?? '')) return 'dsh';
  return 'own';
}

export function personalHarness(snapshot, bundles, rows = [], toolTotals = null) {
  const model = harnessModel(snapshot, rows, toolTotals);
  const byModule = new Map(model.plugins.map(plugin => [plugin.moduleName, plugin]));
  const byEntry = new Map();
  for (const plugin of model.plugins) for (const item of plugin.loader) byEntry.set(item.entryId, plugin);
  // `members` = [{plugin, phase}] where phase is the plugin's state inside this component (its Loader row or preset row).
  const summarize = (component, members) => {
    const phases = {};
    for (const member of members) if (member.plugin && !(member.plugin.key in phases)) phases[member.plugin.key] = member.phase ?? member.plugin.phase;
    const unique = [...new Map(members.filter(member => member.plugin).map(member => [member.plugin.key, member.plugin])).values()];
    const counts = emptyCounts();
    for (const plugin of unique) { counts.total++; counts[phases[plugin.key]] = (counts[phases[plugin.key]] ?? 0) + 1; }
    const used = unique.filter(plugin => plugin.usage?.calls > 0);
    return { ...component, plugins: unique, phases, counts, used: used.length, calls: used.reduce((sum, plugin) => sum + plugin.usage.calls, 0), running: unique.reduce((sum, plugin) => sum + (plugin.usage?.running ?? 0), 0), errors: used.reduce((sum, plugin) => sum + plugin.usage.errors, 0), failed: counts.failed };
  };
  const components = [];
  const selected = (Array.isArray(bundles) ? bundles : []).filter(bundle => bundle?.enabled === true);
  for (const bundle of selected) {
    const plugins = (Array.isArray(bundle.rows) ? bundle.rows : []).map(row => {
      const plugin = (row.entryId && byEntry.get(row.entryId)) ?? byModule.get(row.moduleName);
      const entry = plugin?.loader.find(item => item.entryId === row.entryId);
      return { plugin, phase: entry ? (entry.enabled ? entry.fiberPhase ?? 'none' : 'disabled') : row.entryId ? undefined : 'none' };
    });
    components.push(summarize({ id: 'bundle:' + bundle.name, kind: bundleKind(bundle), name: bundle.name, title: bundle.meta?.title, description: bundle.meta?.description ?? bundle.description, version: bundle.version ?? null, source: bundle.source ?? null, overrides: Array.isArray(bundle.overrides) ? bundle.overrides.length : 0, error: bundle.error?.message ?? null }, plugins));
  }
  for (const preset of Array.isArray(snapshot?.agentPresets) ? snapshot.agentPresets : []) {
    const presetRows = Array.isArray(preset.rows) ? preset.rows : [];
    const plugins = presetRows.map(row => ({ plugin: byModule.get(row.moduleName), phase: row.enabled === false ? 'disabled' : row.fiberPhase ?? 'none' }));
    // A preset is live when some session composed it: its rows then carry root-fiber phases.
    components.push(summarize({ id: 'preset:' + preset.id, kind: 'preset', name: preset.id, title: preset.name ?? preset.id, isDefault: preset.isDefault === true, live: presetRows.some(row => row.fiberPhase !== null && row.fiberPhase !== undefined), broken: preset.broken ?? null, overrides: 0 }, plugins));
  }
  const order = { own: 0, preset: 1, dsh: 2, base: 3 };
  components.sort((a, b) => order[a.kind] - order[b.kind] || (a.kind === 'preset' ? (b.isDefault - a.isDefault) || (b.live - a.live) : 0));
  const memberOf = new Map();
  for (const component of components) for (const plugin of component.plugins) memberOf.set(plugin.key, [...(memberOf.get(plugin.key) ?? []), component.id]);
  const used = model.plugins.filter(plugin => plugin.usage?.calls > 0).sort((a, b) => b.usage.running - a.usage.running || b.usage.calls - a.usage.calls);
  return {
    components, memberOf, used,
    plugins: model.plugins,
    bundlesKnown: Array.isArray(bundles),
    counts: Object.fromEntries(['own', 'preset', 'dsh', 'base'].map(kind => [kind, components.filter(component => component.kind === kind).length])),
    defaultPreset: components.find(component => component.kind === 'preset' && component.isDefault)?.name ?? null,
  };
}

// ---- Plugin map: the harness at the centre, the plugins this session used around it, their tools on demand. ----
// Works without the inventory too: tool owners then come from the static TOOL_OWNERS table.
export const GROUP_KEY = '+more';
// Tools that configure or inspect the harness itself rather than do the task: they turn plugins on and off, install
// them, or read the runtime. Their plugins are drawn as control plugins, so they are not read as calling other plugins.
export const CONTROL_TOOLS = new Set(['plugin_manager', 'plugin_market', 'cordis_inspect_list', 'cordis_inspect_query']);
// plugin_manager actions that change which plugins the harness runs.
// Role names for control plugins: their package names ("plugin manager") read as if they ran the other plugins.
export const CONTROL_NAMES = { [D('dsh-plugin-manager')]: 'pmNameManager', [D('dsh-plugin-market')]: 'pmNameMarket', [D('dsh-tool-cordis')]: 'pmNameInspect' };
export const RECONFIG_ACTIONS = new Set(['Change plugin activation', 'Change bundle activation', 'Install plugin bundle', 'Remove plugin bundle']);
export function pluginGraph(snapshot, rows = [], toolTotals = null, max = 6) {
  const model = snapshot ? harnessModel(snapshot, [], null) : null;
  const known = model ? new Map(model.plugins.map(plugin => [plugin.moduleName, plugin])) : null;
  const ownerOf = tool => {
    if (tool === null || tool === undefined) return 'other';
    const candidates = toolOwners(tool);
    // A tool DSH does not ship (your own plugins): its owner is the installed plugin whose name the tool starts with
    // (harness_bench_scan → @local/harness-bench). With no such plugin the tool stands on the map by itself.
    if (!candidates.length) return isOwnTool(tool) ? guessOwner(tool, known ? [...known.keys()] : []) ?? 'tool:' + tool : 'other';
    if (!known) return candidates[0];
    const present = candidates.filter(name => known.has(name));
    const live = present.filter(name => ['active', 'loading', 'pending'].includes(known.get(name).phase));
    return live[0] ?? present[0] ?? candidates[0];
  };
  const tools = new Map();
  const toolEntry = tool => tools.get(tool) ?? tools.set(tool, { tool, station: null, calls: 0, running: 0, errors: 0, last: null, first: Infinity, recent: [] }).get(tool);
  const counted = toolTotals !== null && typeof toolTotals === 'object';
  if (counted) for (const [tool, total] of Object.entries(toolTotals)) if (total?.calls > 0) { const item = toolEntry(tool); item.calls = total.calls; item.errors = total.errors ?? 0; item.station = total.station ?? null; if (Number.isFinite(total.first)) item.first = total.first; }
  for (const row of Array.isArray(rows) ? rows : []) {
    if (row?.kind !== 'tool') continue;
    const key = row.tool ?? null;
    const item = toolEntry(key);
    item.station ??= row.station ?? null;
    if (!counted || key === null) { item.calls++; if (row.status === 'error') item.errors++; }
    if (row.status === 'running') item.running++;
    if (item.last === null || row.start > item.last) item.last = row.start;
    item.recent.push(row);
    if (Number.isFinite(row.seq)) item.first = Math.min(item.first, row.seq);
  }
  const nodes = new Map();
  for (const item of tools.values()) {
    if (!(item.calls > 0) && !(item.running > 0)) continue;
    item.calls = Math.max(item.calls, item.recent.length);
    item.recent = item.recent.slice(-8).reverse();
    const owner = ownerOf(item.tool);
    // The map shows plugins only: calls whose plugin cannot be named are left to the feed.
    if (owner === 'other') continue;
    const plugin = known?.get(owner);
    const loose = owner.startsWith('tool:');
    const node = nodes.get(owner) ?? nodes.set(owner, { key: owner, moduleName: owner === 'other' || loose ? null : owner, title: plugin?.title ?? (loose ? item.tool : undefined),
      own: loose || !owner.startsWith('@deepseek-ai/'), icon: plugin?.icon ?? null, phase: plugin?.phase ?? (owner === 'other' ? 'none' : 'active'), layer: owner === 'other' ? 'core' : layerOf(owner), calls: 0, running: 0, errors: 0, last: null, tools: [], recent: [] }).get(owner);
    node.calls += item.calls; node.running += item.running; node.errors += item.errors;
    if (item.last !== null && (node.last === null || item.last > node.last)) node.last = item.last;
    node.first = Math.min(node.first ?? Infinity, item.first);
    node.tools.push(item); node.recent.push(...item.recent);
  }
  const list = [...nodes.values()];
  const logs = counted ? toolTotals : {};
  for (const node of list) {
    for (const item of node.tools) {
      // What this tool worked on: files (basenames) and skills (allowlisted names), newest or running first, from its
      // session log and retained rows. Other tools record no target, so they show as the tool alone.
      const files = new Map();
      const seen = new Set();
      for (const call of [...(logs[item.tool]?.log ?? []), ...item.recent]) {
        if (!call?.detail || seen.has(call.id)) continue;
        seen.add(call.id);
        const file = files.get(call.detail) ?? files.set(call.detail, { name: call.detail, calls: 0, running: 0, errors: 0, last: 0 }).get(call.detail);
        file.calls++; if (call.status === 'running') file.running++; if (call.status === 'error') file.errors++;
        file.last = Math.max(file.last, call.start ?? 0);
      }
      item.files = [...files.values()].sort((a, b) => b.running - a.running || b.last - a.last);
      item.kind = item.station === 'agents' ? 'agent' : 'tool';
      item.targetKind = item.station === 'files' ? 'file' : item.station === 'skills' ? 'skill' : 'target';
    }
    const live = node.recent.find(row => row.status === 'running');
    node.now = live ? `${live.tool ?? ''}${live.detail && live.station !== 'files' ? ' · ' + live.detail : ''}` : null;
    node.tools.sort((a, b) => b.running - a.running || b.calls - a.calls);
    // The plugin wears the icon of the station its busiest tool belongs to.
    node.station = [...node.tools].sort((a, b) => b.calls - a.calls)[0]?.station ?? 'hooks';
    for (const item of node.tools) if (CONTROL_TOOLS.has(item.tool)) item.station = 'control';
    node.control = node.tools.length > 0 && node.tools.every(item => CONTROL_TOOLS.has(item.tool));
    if (node.control) node.station = 'control';
    node.recent.sort((a, b) => (b.seq ?? 0) - (a.seq ?? 0));
    node.recent = node.recent.slice(0, 8);
  }
  // Places are stable for the whole session: plugins keep the order they were first used in; a new one joins the end.
  list.sort((a, b) => a.first - b.first || String(a.key).localeCompare(String(b.key)));
  const labels = badgeLabels(list.map(node => node.moduleName ?? 'other'));
  list.forEach((node, index) => { node.label = node.key === 'other' ? null : node.key.startsWith('tool:') ? node.key.slice(5) : labels[index]; });
  // Past `max` plugins, the last place becomes a group: the later plugins fold into it and fan out when it is opened.
  let shown = list;
  if (list.length > max) {
    const members = list.slice(max - 1);
    const sum = field => members.reduce((total, node) => total + node[field], 0);
    shown = [...list.slice(0, max - 1), { key: GROUP_KEY, group: true, members, moduleName: null, title: null, label: null, phase: 'active', layer: 'core',
      calls: sum('calls'), running: sum('running'), errors: sum('errors'), last: Math.max(0, ...members.map(node => node.last ?? 0)) || null,
      tools: [], recent: [], station: 'hooks', now: members.find(node => node.now)?.now ?? null, first: members[0].first }];
  }
  return { nodes: shown, all: list, more: list.length - Math.min(list.length, max - (list.length > max ? 1 : 0)), total: list.length, calls: list.reduce((sum, node) => sum + node.calls, 0), running: list.reduce((sum, node) => sum + node.running, 0) };
}

// Sizes for the items under a plugin (names are clipped to nameChars; at most maxItems branches, maxTools tools).
export const GRAPH = { size: 480, cx: 240, cy: 204, ring: 140, node: 21, core: 44, user: { x: 240, y: 40, r: 18 },
  arc: 0.6, maxItems: 6, maxTools: 4, maxFiles: 2, pill: 22, gap: 4, toolR: 11, fileR: 9, nameChars: 14,
  view: { x: -82, y: 0, w: 644, h: 540 } };
export function toolLabel(tool) { const name = tool.tool === null || tool.tool === undefined ? '?' : tool.tool === 'mcp__*' ? 'mcp' : tool.tool; return name.length > GRAPH.nameChars ? name.slice(0, GRAPH.nameChars - 1) + '…' : name; }
const clip = name => name.length > GRAPH.nameChars ? name.slice(0, GRAPH.nameChars - 1) + '…' : name;
function itemLabel(entry) { return entry.target ? clip(entry.file.name) : toolLabel(entry.tool); }
// Text width of an item's name (10px monospace) or count line (9px), whichever is wider.
function textWidth(entry) { const calls = entry.target ? entry.file.calls : entry.tool.calls; return Math.max(itemLabel(entry).length * 6, (String(calls ?? 0).length + 9) * 5.2); }
export function toolTextWidth(tool) { return textWidth({ kind: 'tool', tool }); }
function itemRadius(entry) { return entry.target ? GRAPH.fileR : GRAPH.toolR; }
export function pillWidth(tool) { return Math.round(GRAPH.toolR * 2 + 6 + toolTextWidth(tool)); }
// Which children the selected plugin shows: its busiest tools (subagents included), a skill tool followed by its skills.
// With `all`, every tool shows (the map's "+N tools" opened); otherwise the busiest few.
export function branchItems(node, all = false) {
  if (node.group) {
    // The group's branches are its plugins, each drawn like a tool: icon, name, calls.
    const items = node.members.slice(0, GRAPH.maxItems).map(member => ({ kind: 'plugin', plugin: member, tool: { tool: member.label, station: member.station, calls: member.calls, running: member.running, errors: member.errors }, depth: 0 }));
    return { items, hidden: Math.max(0, node.members.length - items.length) };
  }
  const items = [];
  const cap = all ? Infinity : GRAPH.maxItems;
  const tools = all ? node.tools : node.tools.slice(0, GRAPH.maxTools);
  for (const tool of tools) {
    if (items.length >= cap) break;
    items.push({ kind: tool.kind ?? (tool.station === 'agents' ? 'agent' : 'tool'), tool, depth: 0 });
    // Files a tool touched stay in its log, not on the map; skills it ran branch off it.
    for (const file of tool.targetKind === 'skill' ? (tool.files ?? []).slice(0, GRAPH.maxFiles) : []) {
      if (items.length >= cap) break;
      items.push({ kind: tool.targetKind ?? 'file', tool, file, depth: 1, target: true });
    }
  }
  const toolsShown = new Set(items.map(item => item.tool)).size;
  return { items, hidden: Math.max(0, node.tools.length - toolsShown) };
}
// ---- Work tree: what the harness is doing, drawn as a tree that spreads out evenly, top-down. ----
// Four tiers, each in its own band: the user, the harness, the jobs it does without any plugin, and the plugins it called.
// The trunk runs straight down the middle; each tier fans its nodes out across the width. The opened plugin's tools
// spread under it. The width is fixed, so opening a branch only grows the tree downward and never rescales it.
export const TREE = { w: 440, user: { r: 16 }, core: { r: 26 }, r1: 16, r2: 11, r3: 9, perRow: 6, slot: 70, side: 8,
  drop: 26, label: 28, band: 18, foot: 14, kindMax: 3, row2: 54, head: 22, inset: 4, gap: 10, top: 4, chars: 11 };
export const TIERS = ['user', 'core', 'jobs', 'plugins'];
// The kinds of work a plugin does, by the station of its busiest tool; control plugins are a kind of their own.
const CATEGORY = { files: 'files', shell: 'shell', network: 'web', browser: 'web', skills: 'skills', agents: 'skills', you: 'you' };
export const CATEGORIES = ['files', 'shell', 'web', 'skills', 'you', 'own', 'other'];
// Your own plugins have their own kind unless their tools clearly do file, shell or web work.
export const categoryOf = node => node.control ? 'control' : CATEGORY[node.station] ?? (node.own ? 'own' : 'other');
export const JOBS = ['model', 'context', 'memory', 'retry'];
const JOB_STATION = { model: 'model', context: 'hooks', memory: 'memory', retry: 'model' };
const isCompaction = row => String(row.id ?? '').startsWith('compaction:');
export function jobOf(row) {
  if (!row) return null;
  if (row.kind === 'model') return 'model';
  if (row.kind === 'retry') return 'retry';
  if (isCompaction(row) || (row.kind === 'context' && row.station === 'memory')) return 'memory';
  if (row.kind === 'context') return 'context';
  return null;
}
// Context is injected at once (it has no running time), so a fresh injection counts as live for a moment.
const FRESH = 2500;
// What the harness is doing now, and the jobs it does without any plugin. Only retained rows: counts are recent ones.
export function harnessActivity(rows = [], now = Date.now()) {
  const list = (Array.isArray(rows) ? rows : []).filter(row => row && typeof row === 'object');
  const fresh = row => row.status === 'running' || (row.kind === 'context' && Number.isFinite(row.start) && now - row.start >= 0 && now - row.start < FRESH);
  const jobs = JOBS.map(key => {
    const own = list.filter(row => jobOf(row) === key);
    const live = own.filter(fresh);
    const last = own.at(-1) ?? null;
    return { key, station: JOB_STATION[key], calls: own.length, running: live.length, errors: own.filter(row => row.status === 'error').length, last, live: live.at(-1) ?? null };
  });
  const running = list.filter(row => row.status === 'running');
  const tools = running.filter(row => row.kind === 'tool');
  const model = running.findLast(row => row.kind === 'model') ?? null;
  const job = key => jobs.find(item => item.key === key);
  const lastRow = list.reduce((best, row) => !best || (row.endSeq ?? row.seq ?? 0) > (best.endSeq ?? best.seq ?? 0) ? row : best, null);
  let phase = 'idle';
  if (running.some(isCompaction)) phase = 'compact';
  else if (running.some(row => row.kind === 'retry')) phase = 'retry';
  else if (tools.length) phase = 'tool';
  else if (model) phase = 'model';
  else if (job('context')?.running) phase = 'context';
  // Between a tool's result and the next model step the harness is handing the results back.
  else if (lastRow?.kind === 'tool' && Number.isFinite(lastRow.end) && now - lastRow.end >= 0 && now - lastRow.end < FRESH) phase = 'handoff';
  const at = model ?? tools.at(-1) ?? lastRow;
  return { phase, jobs, tools, model, turn: at?.turn ?? null, step: at?.step ?? null };
}
// `expand.kinds`: the kinds opened to show all their plugins; `expand.tools`: the opened plugin shows all its tools.
export function treeLayout(nodes, jobs = [], selected = null, expand = {}) {
  const T = TREE, f = value => value.toFixed(1), cx = T.w / 2;
  // A tree branch: leaves the parent's bottom, eases down and lands on the child's top.
  const curve = (px, py, x, y) => { const m = (py + y) / 2; return `C${f(px)},${f(m)} ${f(x)},${f(m)} ${f(x)},${f(y)}`; };
  const branch = (px, py, x, y) => `M${f(px)},${f(py)} ${curve(px, py, x, y)}`;
  // Even spread across the width; a row with an even count leaves the middle free for the trunk.
  const spread = count => { const slot = (T.w - 2 * T.side) / count; return Array.from({ length: count }, (_, i) => T.side + slot * (i + 0.5)); };
  const tiers = [], rows = [], wires = [];
  let y = T.top, hidden = 0, focus = null;
  const open = key => { tiers.push({ key, top: y }); y += T.head; };
  const close = () => { y += T.inset; tiers.at(-1).bottom = y; y += T.gap; };
  open('user'); const user = { x: cx, y: y + T.user.r, r: T.user.r }; y += 2 * T.user.r; close();
  open('core'); const core = { x: cx, y: y + T.core.r, r: T.core.r }; y += 2 * T.core.r; close();
  const from = { x: cx, y: core.y + core.r };
  if (jobs.length) {
    open('jobs');
    // The trunk drops below the tier's name before it fans out, so branches never cross the label.
    const join = y, cy = y + T.drop + T.r1;
    spread(jobs.length).forEach((x, i) => {
      const job = jobs[i];
      rows.push({ type: 'job', key: 'job:' + job.key, job, x, y: cy, r: T.r1 });
      wires.push({ key: 'job:' + job.key, d: `M${f(from.x)},${f(from.y)} L${f(cx)},${f(join)} ${curve(cx, join, x, cy - T.r1)}`, running: job.running > 0, kind: 'job', dim: selected !== null && selected !== 'job:' + job.key });
    });
    y += T.drop + 2 * T.r1 + T.label; close();
  }
  open('plugins');
  const groups = [], bands = [];
  if (!nodes.length) y += T.drop + 2 * T.r1 + T.label;
  // Work plugins come first, gathered by the kind of work they do (files, shell, web…); within a kind they keep the
  // order they were first used in. Control plugins (they configure or inspect the harness) get their own row below.
  const lines = [];
  let line = [];
  const used = () => line.reduce((sum, part) => sum + part.nodes.length, 0);
  const flush = () => { if (line.length) lines.push({ control: false, parts: line }); line = []; };
  const wide = new Set(expand.kinds ?? []);
  for (const cat of CATEGORIES) {
    let rest = nodes.filter(node => !node.control && categoryOf(node) === cat);
    // A kind with many plugins shows its first few (and any selected or running one) and a "+N" chip that opens it in
    // place; opened, the chip stays at the end to close it again.
    if (rest.length > T.kindMax) {
      const shown = wide.has(cat) ? rest : rest.filter((node, i) => i < T.kindMax || node.running > 0 || node.key === selected || (node.group && node.members.some(member => member.key === selected)));
      const tucked = rest.filter(node => !shown.includes(node));
      const sum = field => tucked.reduce((total, node) => total + (node[field] ?? 0), 0);
      rest = [...shown, { key: 'kind:' + cat, chip: true, category: cat, hidden: tucked.length, open: wide.has(cat), total: rest.length, calls: sum('calls'), running: sum('running'), errors: sum('errors') }];
    }
    while (rest.length) {
      if (used() >= T.perRow) flush();
      // A kind stays whole on one row when a fresh row can hold it.
      if (rest.length > T.perRow - used() && line.length && rest.length <= T.perRow) { flush(); continue; }
      const room = T.perRow - used();
      line.push({ cat, nodes: rest.slice(0, room) }); rest = rest.slice(room);
    }
  }
  flush();
  const control = nodes.filter(node => node.control);
  for (let i = 0; i < control.length; i += T.perRow) lines.push({ control: true, parts: [{ cat: 'control', nodes: control.slice(i, i + T.perRow) }] });
  // Where a row's nodes go. A row the trunk runs through keeps the middle free: an even number of slots, padded at the
  // ends, so that the middle falls between two kinds rather than inside one where it can.
  const arrange = (sizes, through) => {
    const n = sizes.reduce((sum, size) => sum + size, 0);
    if (!through) return { slots: n, pad: 0 };
    for (let slots = n; slots <= Math.max(n, T.perRow); slots++) {
      if (slots % 2) continue;
      let best = null, prefix = 0;
      for (let j = 0; j <= sizes.length; j++) {
        if (j) prefix += sizes[j - 1];
        const pad = slots / 2 - prefix, tail = slots - n - pad;
        if (pad >= 0 && tail >= 0 && (!best || Math.abs(pad - tail) < Math.abs(best.pad - best.tail))) best = { slots, pad, tail };
      }
      if (best) return best;
    }
    return { slots: n + (n % 2), pad: 0 };
  };
  // Items under the opened plugin sit on a fixed grid of even slots (the middle stays free), in the window nearest it.
  const grid = spread(T.perRow);
  const near = (k, x) => {
    let best = 0;
    for (let s = 0; s + k <= grid.length; s++) if (Math.abs((grid[s] + grid[s + k - 1]) / 2 - x) < Math.abs((grid[best] + grid[best + k - 1]) / 2 - x)) best = s;
    return grid.slice(best, best + k);
  };
  const openItems = () => {
    const all = !!expand.tools;
    const list = branchItems(focus.node, all);
    hidden = list.hidden;
    // All tools, when opened, wrap onto rows of six; the skills they ran follow on their own rows.
    const top = list.items.filter(entry => !entry.depth), low = list.items.filter(entry => entry.depth);
    // More tools than shown: a "+N" chip takes the next slot in the tool row (like the plugin kinds' chip); opened, it
    // becomes a "−" chip after the last tool.
    const extra = focus.node.group ? 0 : focus.node.tools.length - GRAPH.maxTools;
    const toolChip = !focus.node.group && (hidden > 0 || (all && extra > 0));
    if (toolChip) {
      const shown = new Set(top.map(entry => entry.tool));
      const rest = focus.node.tools.filter(tool => !shown.has(tool));
      top.push({ chip: true, hidden, open: all && !hidden, calls: rest.reduce((sum, tool) => sum + tool.calls, 0), running: rest.reduce((sum, tool) => sum + tool.running, 0) });
    }
    const chunks = [];
    for (let i = 0; i < top.length; i += T.perRow) chunks.push([top.slice(i, i + T.perRow), T.r2]);
    for (let i = 0; i < low.length; i += T.perRow) chunks.push([low.slice(i, i + T.perRow), T.r3]);
    const placed = new Map();
    for (const [group, r] of chunks) {
      if (!group.length) continue;
      const cy = y + T.drop - 6 + r;
      const parents = group.map(entry => entry.depth ? placed.get(entry.tool) : focus);
      near(group.length, parents.reduce((sum, parent) => sum + parent.x, 0) / parents.length).forEach((x, i) => {
        const entry = group[i], parent = parents[i];
        if (entry.chip) {
          rows.push({ type: 'toolchip', key: 'toolchip', x, y: cy, r: r - 2, hidden: entry.hidden, open: entry.open, calls: entry.calls, running: entry.running });
          wires.push({ key: 'i:toolchip', d: branch(parent.x, parent.y + parent.r + 28 + (focus.node.control ? 0 : T.foot), x, cy - r + 2), running: false, kind: 'item', chip: true, tool: 'toolchip' });
          return;
        }
        const item = { type: 'item', key: entry.plugin ? 'm:' + entry.plugin.key : (entry.target ? 'f:' + entry.tool.tool + '/' + entry.file.name : 't:' + entry.tool.tool), ...entry, x, y: cy, r };
        const running = entry.target ? entry.file.running > 0 : entry.tool.running > 0;
        wires.push({ key: 'i:' + item.key, d: branch(parent.x, parent.y + parent.r + (parent === focus ? 28 + (focus.node.control ? 0 : T.foot) : 26), x, cy - r), running, kind: 'item', file: !!entry.depth, tool: item.key });
        rows.push(item);
        if (!entry.depth) placed.set(entry.tool, item);
      });
      y += T.drop - 6 + 2 * r + T.label;
    }
    if (focus.node.group && hidden) { rows.push({ type: 'more', key: 'more', x: T.w - T.side, y: y - 2, hidden, open: false, group: true }); y += 14; }
  };
  lines.forEach((row, index) => {
    if (row.control) { if (index) y += 10; bands.push({ key: 'control', top: y }); y += T.band; }
    const sizes = row.parts.map(part => part.nodes.length);
    const { slots, pad } = arrange(sizes, index < lines.length - 1);
    const xs = spread(slots).slice(pad);
    const join = y, cy = y + T.drop + T.r1;
    let at = 0, opened = false;
    for (const part of row.parts) {
      const first = xs[at];
      for (const node of part.nodes) {
        const x = xs[at++];
        if (node.chip) {
          rows.push({ type: 'chip', key: node.key, chip: node, x, y: cy, r: T.r1 - 3, category: part.cat });
          wires.push({ key: 'p:' + node.key, d: `M${f(from.x)},${f(from.y)} L${f(cx)},${f(join)} ${curve(cx, join, x, cy - T.r1 + 3)}`, running: node.running > 0 && !node.open, kind: 'chip', dim: selected !== null });
          continue;
        }
        const isSel = selected === node.key || (node.group && node.members.some(member => member.key === selected));
        const item = { type: 'plugin', key: node.key, node, x, y: cy, r: T.r1, selected: isSel, category: part.cat };
        rows.push(item);
        if (isSel) { focus = item; opened = true; }
        wires.push({ key: 'p:' + node.key, d: `M${f(from.x)},${f(from.y)} L${f(cx)},${f(join)} ${curve(cx, join, x, cy - T.r1)}`, running: node.running > 0, kind: 'plugin', control: !!node.control, dim: selected !== null && !isSel });
      }
      if (!row.control) {
        const last = xs[at - 1], mid = (first + last) / 2;
        // Under each kind: a thin rule spanning its plugins, with the kind's name on it.
        groups.push({ key: part.cat + ':' + index, category: part.cat, x0: first - T.slot / 2 + 8, x1: last + T.slot / 2 - 8, mid, y: cy + T.r1 + T.label + 2 });
      }
    }
    y += T.drop + 2 * T.r1 + T.label + (row.control ? 0 : T.foot);
    // The opened plugin's tools spread right under its own row, before the rows that follow.
    if (opened) openItems();
    if (row.control) { y += 2; bands.at(-1).bottom = y; }
  });
  close();
  return { user, core, rows, wires, tiers, groups, bands, focus, hidden, width: T.w, height: Math.ceil(y - T.gap + T.top) };
}
