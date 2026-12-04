import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {categoryOf, guessOwner, isOwnTool, harnessModel, layerOf, toolOwners, mapPlugins, badgeLabels, pluginGraph, treeLayout, harnessActivity, jobOf, branchItems, TREE, GRAPH, CONTROL_TOOLS, CONTROL_NAMES} from '../harness.js';
import {initState, applyEvent} from '../activity.js';

const D = name => `@deepseek-ai/${name}`;
const snapshot = {
  managementAvailable: true,
  entries: [
    {entryId: 'tool-fs', moduleName: D('dsh-tool-fs'), enabled: true, fiberPhase: 'active', meta: {title: 'File tools', description: 'Read and edit files'}},
    {entryId: 'bash', moduleName: D('dsh-tool-bash'), enabled: true, fiberPhase: 'active'},
    {entryId: 'bash-p', moduleName: D('dsh-tool-bash-persistent'), enabled: false, fiberPhase: null},
    {entryId: 'ui-chat', moduleName: D('dsh-client-ui-chat'), enabled: true, fiberPhase: 'active'},
    {entryId: 'llm', moduleName: D('dsh-llm-pi-ai'), enabled: true, fiberPhase: 'failed', diagnostic: 'missing api key'},
    {entryId: 'hm', moduleName: '@local/harness-map', enabled: true, fiberPhase: 'active'},
    {entryId: 'mcp', moduleName: D('dsh-mcp-client'), enabled: true, fiberPhase: 'active'},
  ],
  agentPresets: [
    {id: 'default', name: 'Default', isDefault: true, rows: [
      {entryId: 'skill', moduleName: D('dsh-tool-skill'), enabled: true, fiberPhase: 'active'},
      {entryId: null, moduleName: D('dsh-tool-fs'), enabled: 'conditional', condition: 'env.X', fiberPhase: null},
    ]},
    {id: 'broken', isDefault: false, broken: 'parse error', rows: []},
  ],
};
const bundles = [
  {name: D('dsh-base'), official: false, enabled: true, version: '0.2.2-rc.5', rows: ['tool-fs', 'bash', 'bash-p', 'ui-chat', 'llm', 'mcp'].map(id => ({rowId: id, moduleName: snapshot.entries.find(entry => entry.entryId === id).moduleName, entryId: id})), overrides: []},
  {name: '@local/harness-map', official: false, enabled: true, version: '0.6.7', source: 'link:D:/harness-map', description: 'Work map', rows: [{rowId: 'hm', moduleName: '@local/harness-map', entryId: 'hm'}], overrides: ['bash-p']},
  {name: D('dsh-experimental-forge'), official: true, enabled: false, rows: []},
];
let seq = 0;
const ev = (type, data) => ({type, seq: ++seq, time: 1000 + seq, data});
function session() {
  let state = initState();
  for (const event of [
    ev('turn/start', {turn: 1}), ev('step/start', {turn: 1, step: 0}),
    ev('tool/call', {turn: 1, step: 0, callId: 'a', name: 'read', arguments: '{"file_path":"x/app.ts"}'}),
    ev('tool/call', {turn: 1, step: 0, callId: 'b', name: 'bash', arguments: '{"description":"run tests"}'}),
    ev('tool/call', {turn: 1, step: 0, callId: 'c', name: 'mcp__private_server__tool', arguments: '{}'}),
    ev('tool/call', {turn: 1, step: 0, callId: 'd', name: 'secret-unknown-tool', arguments: '{}'}),
    ev('tool/result', {turn: 1, step: 0, message: {toolCallId: 'a'}}),
    ev('tool/result', {turn: 1, step: 0, message: {toolCallId: 'c', isError: true}}),
  ]) state = applyEvent(state, event);
  return state;
}

test('your own plugins: owner guessed from the tool name, icon from the inventory', () => {
  assert.equal(guessOwner('harness_bench_scan', ['@local/harness-bench', '@local/harness-map']), '@local/harness-bench');
  assert.equal(guessOwner('whale_pet_feed', ['dsh-plugin-whale-pet']), 'dsh-plugin-whale-pet');
  assert.equal(guessOwner('harness_map_x', ['@local/harness', '@local/harness-map']), '@local/harness-map', 'the longest matching name wins');
  assert.equal(guessOwner('mapper', ['@local/map']), null, 'a name must end at a word boundary');
  assert.equal(isOwnTool('read'), false);
  assert.equal(isOwnTool('mcp__*'), false);
  assert.equal(isOwnTool('harness_bench_scan'), true);
  const icon = 'data:image/png;base64,iVBORw0KGgo=';
  const own = {entries: [...snapshot.entries, {entryId: 'hb', moduleName: '@local/harness-bench', enabled: true, fiberPhase: 'active', meta: {title: 'Harness Bench', icon}},
    {entryId: 'bad', moduleName: '@local/bad', enabled: true, fiberPhase: 'active', meta: {icon: 'javascript:alert(1)'}}]};
  let state = initState();
  for (const event of [ev('turn/start', {turn: 1}), ev('step/start', {turn: 1, step: 0}),
    ev('tool/call', {turn: 1, step: 0, callId: 'h', name: 'harness_bench_scan', arguments: '{"source":"latest"}'}),
    ev('tool/result', {turn: 1, step: 0, message: {toolCallId: 'h'}})]) state = applyEvent(state, event);
  const graph = pluginGraph(own, state.rows, state.tools, Infinity);
  const node = graph.nodes.find(item => item.key === '@local/harness-bench');
  assert.ok(node, 'the call is credited to the installed plugin');
  assert.equal(node.icon, icon);
  assert.equal(node.own, true);
  assert.equal(categoryOf(node), 'own');
  assert.deepEqual(node.tools.map(tool => tool.tool), ['harness_bench_scan']);
  assert.equal(harnessModel(own).plugins.find(plugin => plugin.key === '@local/bad').icon, undefined, 'only image data URLs are used');
});

test('rows keep plugin tool names; MCP folds to one marker', () => {
  const rows = session().rows.filter(row => row.kind === 'tool');
  assert.deepEqual(rows.map(row => row.tool), ['read', 'bash', 'mcp__*', 'secret-unknown-tool']);
  assert.equal(JSON.stringify(rows).includes('private_server'), false);
});

test('layers classify module names and tool owners resolve against the loaded inventory', () => {
  assert.equal(layerOf(D('dsh-tool-fs')), 'tools');
  assert.equal(layerOf(D('dsh-client-ui-chat')), 'ui');
  assert.equal(layerOf(D('dsh-experimental-forge')), 'experimental');
  assert.equal(layerOf('@local/harness-map'), 'local');
  assert.equal(layerOf(D('dsh-llm-pi-ai')), 'llm');
  assert.deepEqual(toolOwners('mcp__*'), [D('dsh-mcp-client'), D('dsh-mcp-manager')]);
  assert.deepEqual(toolOwners('nope'), []);

  const model = harnessModel(snapshot, session().rows);
  const byName = Object.fromEntries(model.plugins.map(plugin => [plugin.moduleName, plugin]));
  assert.equal(model.totals.total, 8);
  assert.equal(model.totals.failed, 1);
  assert.equal(byName[D('dsh-llm-pi-ai')].diagnostic, 'missing api key');
  // fs appears in Loader and in a preset: one plugin, both memberships kept.
  assert.equal(byName[D('dsh-tool-fs')].loader.length, 1);
  assert.equal(byName[D('dsh-tool-fs')].presets[0].enabled, 'conditional');
  assert.equal(byName[D('dsh-tool-fs')].usage.calls, 1);
  assert.deepEqual(byName[D('dsh-tool-fs')].usage.tools, ['read']);
  // bash: only the enabled, active candidate gets the call.
  assert.equal(byName[D('dsh-tool-bash')].usage.running, 1);
  assert.equal(byName[D('dsh-tool-bash-persistent')].usage, null);
  assert.equal(byName[D('dsh-tool-bash-persistent')].phase, 'disabled');
  assert.equal(byName[D('dsh-mcp-client')].usage.errors, 1);
  assert.deepEqual(byName[D('dsh-tool-fs')].tools.slice(0, 2), ['read', 'read_image']);
  const tools = model.layers.find(layer => layer.id === 'tools');
  assert.equal(tools.running, 1);
  assert.deepEqual(model.presets.map(preset => [preset.id, preset.isDefault, preset.broken]), [['default', true, null], ['broken', false, 'parse error']]);
  assert.deepEqual(harnessModel(null, []).plugins, []);
});

// Minimal hook runtime: enough to render the built client's components without React.
function runtime() {
  const slots = new Map(); let path = '';
  const React = {
    createElement: (type, props, ...children) => ({type, props: props ?? {}, children: children.flat()}),
    Fragment: 'fragment', Component: class { constructor(props) { this.props = props; } },
    useState(init) { const key = path + ':' + (React.i++); if (!slots.has(key)) slots.set(key, typeof init === 'function' ? init() : init); return [slots.get(key), value => slots.set(key, typeof value === 'function' ? value(slots.get(key)) : value)]; },
    useMemo: fn => fn(), useCallback: fn => fn, useRef: value => ({current: value}),
    useEffect() {}, useLayoutEffect() {}, useSyncExternalStore: (_, get) => get(),
    i: 0,
  };
  function render(node, at = 'r') {
    if (node === null || node === undefined || node === false || typeof node !== 'object') return node;
    if (Array.isArray(node)) return {type: 'fragment', props: {}, children: node.map((child, index) => render(child, `${at}[${index}]`))};
    if (typeof node.type === 'function') {
      if (node.type.prototype instanceof React.Component) { const instance = new node.type({...node.props, children: node.children}); instance.state = {}; return render(instance.render(), at + '/c'); }
      const saved = [path, React.i]; path = at + '/' + (node.type.name || 'f'); React.i = 0;
      const out = node.type({...node.props, children: node.children});
      [path, React.i] = saved;
      return render(out, at + '/' + (node.type.name || 'f'));
    }
    return {...node, children: node.children.map((child, index) => render(child, `${at}.${index}`))};
  }
  return {React, render, slots};
}
const textOf = node => node === null || node === undefined || node === false || node === true ? '' : typeof node !== 'object' ? String(node) : node.type === 'style' ? '' : node.children.map(textOf).join('');
function find(node, predicate, out = []) { if (node && typeof node === 'object') { if (predicate(node)) out.push(node); node.children.forEach(child => find(child, predicate, out)); } return out; }

test('built client renders the harness frame, a layer and a plugin detail', async () => {
  const {React, render} = runtime();
  let module;
  globalThis.window = {__ModuleLoader__: {load: def => { module = def; }}, matchMedia: () => ({matches: true, addEventListener() {}, removeEventListener() {}})};
  globalThis.document = {hidden: false, addEventListener() {}, removeEventListener() {}};
  new Function(fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8'))();
  const plugin = module.factory(name => { assert.equal(name, 'react'); return React; });
  const registered = {};
  const dicts = {};
  const ctx = {
    effect: fn => fn(), logger: console, inject: (deps, fn) => { assert.ok([['remote', 'remote.pluginInventory'], ['remote', 'remote.pluginManager']].some(want => JSON.stringify(want) === JSON.stringify(deps))); fn(ctx); },
    locale: {register: (ns, value) => { dicts[ns] = value; }, bind: () => key => dicts.harnessMap.vi[key] ?? key, subscribe: () => () => {}, getSnapshot: () => 'vi', resolveText: text => text.vi ?? text.en},
    sidebarRightTabs: {register() {}}, sidebarRight: {openTab() {}},
    slots: {inject: (_, fn) => fn(), register: (spec, component) => { registered[spec.name] = component; }},
    remote: {pluginInventory: {list: async () => ({ok: true, value: snapshot})}, pluginManager: {listBundles: async () => ({ok: true, value: bundles})}},
  };
  plugin.apply(ctx);
  const state = session();
  const props = {sessionId: 's1', ctx, useProjection: key => key === 'harnessMap' ? state : {projectedTokens: 10, contextWindow: 100}, useTabInfo: () => ({tab: {visible: true}})};
  const draw = () => render(registered['sidebar.right.pane.tab'](props));
  let tree = draw();
  const switchTo = find(tree, node => node.type === 'button' && textOf(node) === 'Harness')[0];
  assert.ok(switchTo, 'view switch exists');
  switchTo.props.onClick();
  tree = draw();
  assert.match(textOf(tree), /Đang đọc danh sách plugin/);
  // Resolve the inventory: call the loader the panel uses, then redraw.
  const refresh = find(tree, node => node.type === 'button' && textOf(node).includes('Làm mới'))[0];
  await refresh.props.onClick();
  tree = draw();
  const text = textOf(tree);
  // Level 1: your harness, not every DSH plugin.
  assert.match(text, /Harness của bạn/);
  assert.match(text, /DSH \+ 1 bundle của bạn \+ 0 bundle DSH tùy chọn · agent preset mặc định: default/);
  assert.match(text, /Đang dùng trong phiên này/);
  assert.match(text, /File tools/, 'used plugin listed');
  assert.match(text, /Thành phần harness/);
  assert.match(text, /harness-map · 1 plugin/);
  assert.ok(find(tree, node => node.props?.className === "hv-spark").length > 0, "called plugins carry a calls bar");
  assert.match(text, /Nền DSH \(có sẵn/);
  assert.equal(find(tree, node => node.props?.className === 'hv-layer').length, 0, 'DSH layers are one level away');
  assert.doesNotMatch(text, /forge/, 'unselected bundles are not part of the harness');
  // Level 2: a part of the harness.
  find(tree, node => node.type === 'button' && node.props['data-kind'] === 'own')[0].props.onClick();
  tree = draw();
  assert.match(textOf(tree), /Bundle của bạn · 0\.6\.7/);
  assert.match(textOf(tree), /Nguồnlink:D:\/harness-map/);
  assert.match(textOf(tree), /Harness của bạn›harness-map/);
  find(tree, node => node.type === 'button' && textOf(node) === 'Harness của bạn')[0].props.onClick();
  tree = draw();
  find(tree, node => node.type === 'button' && node.props['data-kind'] === 'preset')[0].props.onClick();
  tree = draw();
  assert.match(textOf(tree), /Agent preset · mặc định/);
  // Level 3: plugin detail.
  find(tree, node => node.type === 'button' && String(node.props.className).split(' ').includes('hv-prow') && textOf(node).includes('File tools'))[0].props.onClick();
  tree = draw();
  const detail = textOf(tree);
  assert.match(detail, /@deepseek-ai\/dsh-tool-fs/);
  assert.match(detail, /Read and edit files/);
  assert.match(detail, /1lượt gọi/);
  assert.match(detail, /app\.ts/);
  assert.match(detail, /có điều kiện/);
  assert.match(detail, /Harness của bạn›default›File tools/);
  // Every DSH plugin stays reachable, one level away.
  find(tree, node => node.type === 'button' && textOf(node) === 'Harness của bạn')[0].props.onClick();
  tree = draw();
  find(tree, node => node.type === 'button' && textOf(node).startsWith('Xem tất cả plugin của DSH (8)'))[0].props.onClick();
  tree = draw();
  assert.match(textOf(tree), /8 = 7 module khác nhau từ 7 mục Loader .* \+ 1 module chỉ có trong agent preset/);
  find(tree, node => node.type === 'button' && node.props.className === 'hv-layer' && textOf(node).startsWith('Tool & năng lực'))[0].props.onClick();
  assert.match(textOf(draw()), /Harness của bạn›Tất cả plugin DSH›Tool & năng lực/);
  delete globalThis.window; delete globalThis.document;
});

test('map badges show only plugins used in this session', () => {
  const badges = mapPlugins(snapshot, session().rows);
  assert.deepEqual(badges.shell.chips.map(chip => [chip.abbr, chip.calls, chip.running]), [['bash', 1, 1]]);
  assert.deepEqual(badges.files.chips.map(chip => [chip.abbr, chip.calls]), [['fs', 1]]);
  assert.deepEqual(badges.network.chips.map(chip => [chip.abbr, chip.errors]), [['mcp', 1]]);
  for (const station of ['model', 'skills', 'memory', 'you', 'hooks']) assert.deepEqual([badges[station].chips, badges[station].more], [[], 0], station);
  const rows = ['read', 'glob', 'bash', 'pwsh'].map((tool, i) => ({id: 'r' + i, kind: 'tool', tool, status: 'success', start: i, station: ['files', 'files', 'shell', 'shell'][i]}));
  const inventory = {entries: ['dsh-tool-fs', 'dsh-tool-fs-search', 'dsh-tool-bash', 'dsh-tool-pwsh', 'dsh-tool-terminal'].map(name => ({entryId: name, moduleName: D(name), enabled: true, fiberPhase: 'active'}))};
  const result = mapPlugins(inventory, rows, 1);
  assert.deepEqual([result.files.chips.length, result.files.more, result.shell.total], [1, 1, 2], 'terminal is loaded but unused, so not counted');
});

test('badge labels stay readable and distinct within a station', () => {
  assert.deepEqual(badgeLabels([D('dsh-tool-fs'), D('dsh-tool-pwsh'), D('dsh-mcp-client')]), ['fs', 'pwsh', 'mcp']);
  assert.deepEqual(badgeLabels([D('dsh-fs-local'), D('dsh-fs-patch')]), ['fs-local', 'fs-patch']);
  assert.deepEqual(badgeLabels([D('dsh-compaction-basic')]), ['compacti']);
});

test('plugin call counts cover the whole session, not only retained rows', () => {
  let state = initState(), n = 0;
  const at = (type, data) => ({type, seq: ++n, time: 5000 + n, data});
  state = applyEvent(state, at('turn/start', {turn: 1}));
  state = applyEvent(state, at('step/start', {turn: 1, step: 0}));
  for (let i = 0; i < 100; i++) {
    state = applyEvent(state, at('tool/call', {turn: 1, step: 0, callId: 'r' + i, name: 'read', arguments: '{}'}));
    state = applyEvent(state, at('tool/result', {turn: 1, step: 0, message: {toolCallId: 'r' + i, isError: i < 3}}));
  }
  assert.ok(state.rows.filter(row => row.tool === 'read').length < 100, 'rows are trimmed');
  assert.deepEqual({...state.tools.read, log: state.tools.read.log.length}, {station: 'files', calls: 100, errors: 3, first: 3, log: 15});
  const files = harnessModel(snapshot, state.rows, state.tools).plugins.find(plugin => plugin.moduleName === D('dsh-tool-fs'));
  assert.equal(files.usage.calls, 100);
  assert.equal(files.usage.errors, 3);
  assert.equal(mapPlugins(snapshot, state.rows, 2, state.tools).files.chips[0].calls, 100);
  assert.equal(mapPlugins(snapshot, state.rows, 2, state.tools).shell.total, 0, 'station totals stay scoped');
});

test('plugin graph: used plugins around the harness, tools grouped under their plugin', () => {
  const state = session();
  const graph = pluginGraph(snapshot, state.rows, state.tools);
  const keys = graph.nodes.map(node => node.key);
  assert.equal(keys[0], D('dsh-tool-fs'), 'plugins keep the order they were first used in, running or not');
  assert.ok(keys.includes(D('dsh-tool-fs')));
  assert.ok(!keys.includes('other'), 'only plugins on the map: unattributed calls stay in the feed');
  assert.ok(!keys.includes(D('dsh-tool-bash-persistent')), 'disabled candidate is not credited');
  const fs = graph.nodes.find(node => node.key === D('dsh-tool-fs'));
  assert.deepEqual(fs.tools.map(tool => [tool.tool, tool.calls]), [['read', 1]]);
  assert.equal(fs.recent[0].detail, 'app.ts');
  const mcp = graph.nodes.find(node => node.key === D('dsh-mcp-client'));
  assert.equal(mcp.errors, 1);
  // A tool no DSH plugin ships stands on the map by itself, as one of yours, until its plugin can be named.
  const loose = graph.nodes.find(node => node.key === 'tool:secret-unknown-tool');
  assert.ok(loose && loose.own && loose.label === 'secret-unknown-tool');
  assert.equal(categoryOf(loose), 'own');
  assert.equal(categoryOf(fs), 'files', 'DSH plugins keep their kind');
  assert.equal(graph.total, 4);
  // Without the inventory the static owner table still places the tools.
  assert.equal(pluginGraph(null, state.rows, state.tools).nodes.find(node => node.key === D('dsh-tool-fs')).calls, 1);
  const layout = treeLayout(graph.nodes, [], D('dsh-tool-fs'));
  assert.equal(layout.rows.filter(row => row.type === 'plugin').length, 4);
  assert.deepEqual(layout.rows.filter(row => row.type === 'item').map(item => [item.kind, item.target ? item.file.name : item.tool.tool]), [['tool', 'read']], 'files a tool touched are not drawn on the map');
  assert.equal(layout.focus.node.key, D('dsh-tool-fs'));
  const still = treeLayout(graph.nodes, [], null);
  assert.equal(layout.width, still.width, 'opening a plugin never rescales the tree: the width is fixed');
  const fsRow = layout.rows.find(row => row.key === D('dsh-tool-fs')), read = layout.rows.find(row => row.type === 'item');
  assert.ok(read.y > Math.max(...layout.rows.filter(row => row.type === 'plugin').map(row => row.y)), 'its tools hang one level below the plugins');
  assert.ok(Math.abs(read.x - fsRow.x) <= (TREE.w - 2 * TREE.side) / TREE.perRow / 2 + 0.5, 'a single tool sits under its plugin, on the nearest slot');
  const plugins = layout.rows.filter(row => row.type === 'plugin');
  assert.ok(new Set(plugins.map(row => row.y)).size === 1 && new Set(plugins.map(row => row.x)).size === 4, 'plugins spread out side by side in one row');
});

test('error tone: red until you open the node, red for good when failures outnumber successes', () => {
  const {React, render} = runtime();
  let module;
  globalThis.window = {__ModuleLoader__: {load: def => { module = def; }}, matchMedia: () => ({matches: true, addEventListener() {}, removeEventListener() {}})};
  globalThis.document = {hidden: false, addEventListener() {}, removeEventListener() {}};
  new Function(fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8'))();
  const plugin = module.factory(() => React);
  const registered = {}, dicts = {};
  const ctx = {
    effect: fn => fn(), logger: console, inject: (deps, fn) => fn(ctx),
    locale: {register: (ns, value) => { dicts[ns] = value; }, bind: () => key => dicts.harnessMap.vi[key] ?? key, subscribe: () => () => {}, getSnapshot: () => 'vi', resolveText: text => text.vi ?? text.en},
    sidebarRightTabs: {register() {}}, sidebarRight: {openTab() {}},
    slots: {inject: (_, fn) => fn(), register: (spec, component) => { registered[spec.name] = component; }},
    remote: {pluginInventory: {list: async () => ({ok: true, value: snapshot})}, pluginManager: {listBundles: async () => ({ok: true, value: bundles})}},
  };
  plugin.apply(ctx);
  let state = initState();
  const events = [ev('turn/start', {turn: 1}), ev('step/start', {turn: 1, step: 0})];
  // read: three calls, one failed. mcp: one call, failed.
  for (const id of ['r1', 'r2', 'r3']) events.push(ev('tool/call', {turn: 1, step: 0, callId: id, name: 'read', arguments: '{"file_path":"a.ts"}'}));
  events.push(ev('tool/result', {turn: 1, step: 0, message: {toolCallId: 'r1'}}), ev('tool/result', {turn: 1, step: 0, message: {toolCallId: 'r2'}}), ev('tool/result', {turn: 1, step: 0, message: {toolCallId: 'r3', isError: true}}));
  events.push(ev('tool/call', {turn: 1, step: 0, callId: 'm', name: 'mcp__x__y', arguments: '{}'}), ev('tool/result', {turn: 1, step: 0, message: {toolCallId: 'm', isError: true}}));
  for (const event of events) state = applyEvent(state, event);
  const props = {sessionId: 'err-tone', ctx, useProjection: key => key === 'harnessMap' ? state : {projectedTokens: 10, contextWindow: 100}, useTabInfo: () => ({tab: {visible: true}})};
  const draw = () => render(registered['sidebar.right.pane.tab'](props));
  const tone = (tree, name) => find(tree, node => node.props?.className === 'pm-node' && node.props['aria-label']?.includes(name))[0].props['data-tone'];
  let tree = draw();
  assert.equal(tone(tree, 'tool-fs'), 'err', 'a new error shows red');
  assert.equal(tone(tree, 'mcp-client'), 'err');
  find(tree, node => node.props?.className === 'pm-node' && node.props['aria-label']?.includes('tool-fs'))[0].props.onClick({stopPropagation() {}});
  tree = draw();
  find(tree, node => node.props?.className === 'pm-node' && node.props['aria-label']?.includes('mcp-client'))[0].props.onClick({stopPropagation() {}});
  tree = draw();
  assert.equal(tone(tree, 'tool-fs'), 'idle', 'once seen, one error in three calls is back to normal');
  find(tree, node => node.props?.className === 'pm-node' && node.props['aria-label']?.includes('mcp-client'))[0].props.onClick({stopPropagation() {}});
  tree = draw();
  assert.equal(tone(tree, 'mcp-client'), 'err', 'more failures than successes stays red');
});

test('work map: harness in the centre, clicking a plugin shows its tools, work and filtered feed', async () => {
  const {React, render} = runtime();
  let module;
  globalThis.window = {__ModuleLoader__: {load: def => { module = def; }}, matchMedia: () => ({matches: true, addEventListener() {}, removeEventListener() {}})};
  globalThis.document = {hidden: false, addEventListener() {}, removeEventListener() {}};
  new Function(fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8'))();
  const plugin = module.factory(() => React);
  const registered = {}, dicts = {};
  const ctx = {
    effect: fn => fn(), logger: console, inject: (deps, fn) => fn(ctx),
    locale: {register: (ns, value) => { dicts[ns] = value; }, bind: () => key => dicts.harnessMap.vi[key] ?? key, subscribe: () => () => {}, getSnapshot: () => 'vi', resolveText: text => text.vi ?? text.en},
    sidebarRightTabs: {register() {}}, sidebarRight: {openTab() {}},
    slots: {inject: (_, fn) => fn(), register: (spec, component) => { registered[spec.name] = component; }},
    remote: {pluginInventory: {list: async () => ({ok: true, value: snapshot})}, pluginManager: {listBundles: async () => ({ok: true, value: bundles})}},
  };
  plugin.apply(ctx);
  const state = session();
  const props = {sessionId: 's9', ctx, useProjection: key => key === 'harnessMap' ? state : {projectedTokens: 10, contextWindow: 100}, useTabInfo: () => ({tab: {visible: true}})};
  const draw = () => render(registered['sidebar.right.pane.tab'](props));
  // Composer dock: a pill with the map glyph, its name and live status; it opens the tab.
  const dock = render(registered['conversation.composer.dock'](props));
  const dockPill = find(dock, node => node.props?.className === 'hm-dock')[0];
  assert.match(textOf(dockPill), /^Harness Map/);
  assert.match(textOf(dockPill), /đang chạy|lượt gọi/);
  assert.equal(dockPill.props['aria-label'], 'Mở Harness Map');
  assert.equal(render(registered['conversation.composer.dock']({})) !== null, true, 'works without projection props');
  let tree = draw();
  // Default view: plugin map, harness core in the middle, no station renderer.
  assert.equal(find(tree, node => node.props?.className === 'pm-core').length, 1);
  assert.equal(find(tree, node => node.props?.className === 'hm-map-wrap').length, 0, 'station map only in the Stations view');
  const nodes = find(tree, node => node.props?.className === 'pm-node');
  assert.equal(nodes.length, 4, 'one node per plugin called');
  const jobs = find(tree, node => node.props?.className === 'pm-node pm-job');
  assert.deepEqual(jobs.map(node => node.props['aria-label'].split(' · ')[0]), ['Gọi model', 'Nạp ngữ cảnh', 'Nén ngữ cảnh', 'Gọi lại model'], 'the jobs the harness does itself have their own tier');
  assert.deepEqual(find(tree, node => node.props?.className === 'pm-tier pm-cap').map(node => node.props['data-tier']), ['user', 'core', 'jobs', 'plugins'], 'four tiers, top-down');
  assert.match(textOf(tree), /1 · Người dùng/);
  assert.match(textOf(tree), /3 · Việc không dùng plugin/);
  assert.match(textOf(tree), /4 · Plugin đã gọi · 4/);
  // A feed row opens to the full record of that event: source, timing, turn and step, and what else ran in the step.
  const rowButton = find(tree, node => node.props?.className === 'hm-row-text hm-row-open')[0];
  rowButton.props.onClick();
  tree = draw();
  const feedDetail = find(tree, node => node.props?.className === 'hm-log-detail')[0];
  assert.ok(feedDetail, 'the row expands');
  for (const label of ['Trạng thái', 'Nguồn', 'Bắt đầu', 'Vị trí', 'Mã lượt gọi']) assert.match(textOf(feedDetail), new RegExp(label));
  find(tree, node => node.props?.className === 'hm-row-text hm-row-open')[0].props.onClick();
  tree = draw();
  assert.equal(find(tree, node => node.props?.className === 'pm-orbit' || node.props?.className === 'pm-core-ctx').length, 0, 'no decorations beyond plugins');
  assert.equal(find(tree, node => node.props?.className === 'pm-link' && node.props['data-running'] === true).length, 2, 'running plugins animate their link');
  const core = find(tree, node => node.props?.className === 'pm-core')[0];
  assert.match(core.props['aria-label'], /Đang chạy/, 'the harness says what it is doing now');
  assert.equal(find(tree, node => node.type === 'animateMotion').length, 0, 'reduced motion: no moving dots');
  assert.match(textOf(tree), /HARNESS/);
  const user = find(tree, node => node.props?.className === 'pm-user')[0];
  assert.ok(user, 'the user sits on top of the harness');
  assert.match(textOf(user), /Bạn/);
  assert.equal(find(tree, node => node.props?.className === 'pm-link pm-request').length, 1, 'the request is wired into the harness');
  const fsNode = nodes.find(node => node.props['aria-label'].startsWith('tool-fs'));
  fsNode.props.onClick({stopPropagation() {}});
  tree = draw();
  assert.equal(find(tree, node => node.props?.className === 'pm-tool').length, 1, 'its tools fan out, without the files they touched');
  const spine = find(tree, node => node.props?.className === 'pm-link pm-wire')[0];
  assert.ok(spine, 'the tools are wired to the selected plugin');
  const at = fsNode.props.transform.match(/translate\(([-\d.]+),([-\d.]+)\)/).slice(1).map(Number);
  const [mx, my] = spine.props.d.slice(1).split(' ')[0].split(',').map(Number);
  assert.ok(Math.abs(mx - at[0]) < 0.1, 'each branch leaves from under that plugin');
  assert.ok(Math.abs(my - (at[1] + TREE.r1 + 28 + TREE.foot)) < 0.2, 'below the plugin, its labels and its kind');
  assert.match(spine.props.d, / C/, 'branches are curves');
  const pill = find(tree, node => node.props?.className === 'pm-tool')[0].props.transform.match(/translate\(([-\d.]+),([-\d.]+)\)/).slice(1).map(Number);
  assert.ok(pill[1] > at[1], 'tools hang under the plugin');
  const focus = find(tree, node => node.props?.className === 'hv pm-focus')[0];
  const text = textOf(focus);
  assert.match(text, /@deepseek-ai\/dsh-tool-fs/);
  assert.match(text, /Tool đã gọi/);
  assert.match(text, /read/);
  assert.doesNotMatch(text, /Việc đã làm/, 'the plugin panel only lists the tools it called');
  assert.match(text, /Bấm vào một tool/);
  assert.equal(find(tree, node => node.props?.className === 'hm-feed').length, 0, 'the plugin panel replaces the feed');
  // Clicking a tool on the map opens its log: what each call did, its status and timing; the feed follows.
  find(tree, node => node.props?.className === 'pm-tool')[0].props.onClick({stopPropagation() {}});
  tree = draw();
  const log = find(tree, node => node.props?.className === 'hv pm-focus')[0];
  assert.match(textOf(log), /Nhật ký gọi/);
  assert.match(textOf(log), /tool của/);
  assert.match(textOf(log), /app\.ts/);
  assert.match(textOf(log), /Lượt/);
  assert.equal(find(tree, node => node.props?.className === 'pm-tool' && node.props['data-selected'] === true).length, 1, 'the picked tool is marked on the map');
  assert.equal(find(tree, node => node.props?.className === 'hm-feed').length, 0, 'the tool log replaces the feed');
  // Clicking one log entry expands its details: timing, where it ran, other calls in that step, its id.
  const entry = find(log, node => node.props?.className === 'pm-log-hit')[0];
  assert.equal(entry.props['aria-expanded'], false);
  entry.props.onClick();
  tree = draw();
  const opened = find(tree, node => node.props?.className === 'pm-log-more')[0];
  assert.ok(opened, 'the entry expands');
  const more = textOf(opened);
  for (const label of ['Trạng thái', 'Bắt đầu', 'Kết thúc', 'Thời gian chạy', 'Vị trí', 'Mã lượt gọi', 'Các lượt gọi khác cùng bước']) assert.match(more, new RegExp(label));
  assert.match(more, /app\.ts/);
  find(tree, node => node.props?.className === 'pm-log-hit')[0].props.onClick();
  tree = draw();
  assert.equal(find(tree, node => node.props?.className === 'pm-log-more').length, 0, 'clicking again collapses it');
  // Back returns to the plugin's tool list.
  find(log, node => node.type === 'button' && node.props['aria-label'] === 'Quay lại')[0].props.onClick();
  tree = draw();
  const focus2 = find(tree, node => node.props?.className === 'hv pm-focus')[0];
  assert.match(textOf(focus2), /Tool đã gọi/);
  // The tool list in the panel opens the log too.
  find(focus2, node => node.props?.className === 'pm-tool-row')[0].props.onClick();
  assert.match(textOf(draw()), /Nhật ký gọi/);
  find(find(draw(), node => node.props?.className === 'hv pm-focus')[0], node => node.type === 'button' && node.props['aria-label'] === 'Quay lại')[0].props.onClick();
  tree = draw();
  // Full details open in the Harness tab at that plugin.
  find(find(tree, node => node.props?.className === 'hv pm-focus')[0], node => node.type === 'button' && textOf(node).startsWith('Xem đầy đủ'))[0].props.onClick();
  tree = draw();
  const refresh = find(tree, node => node.type === 'button' && textOf(node).includes('Làm mới'))[0];
  await refresh.props.onClick();
  assert.match(textOf(draw()), /Harness của bạn›File tools/);
  delete globalThis.window; delete globalThis.document;
});

test('work tree: fixed width, rows never overlap and every branch reaches its node', () => {
  const names = ['plugin_manager', 'cordis_inspect_query', 'read', 'web_search', 'apply_patch', 'grep'];
  const jobs = harnessActivity([], 0).jobs;
  for (let count = 1; count <= 10; count++) for (const tools of [1, 3, 6]) {
    const nodes = Array.from({length: count}, (_, i) => ({key: 'p' + i, calls: 3, running: 0, tools: names.slice(0, tools).map((tool, k) => ({tool, calls: [16, 999, 151, 3, 12, 7][k], targetKind: 'skill', files: k % 2 ? [] : [{name: 'hf-plan', calls: 9, running: 0, errors: 0, last: 2}]}))}));
    for (const key of [null, ...nodes.map(node => node.key)]) {
      const layout = treeLayout(nodes, jobs, key);
      assert.equal(layout.width, TREE.w);
      const drawn = layout.rows.filter(row => row.type !== 'more');
      for (const a of drawn) {
        assert.ok(a.x - TREE.slot / 2 >= 0 && a.x + TREE.slot / 2 <= TREE.w, `inside the width: ${a.key}`);
        for (const b of drawn) if (a !== b) assert.ok(Math.abs(a.y - b.y) < 1 ? Math.abs(a.x - b.x) >= TREE.slot - 0.5 : Math.abs(a.y - b.y) >= 40, `apart: ${count}/${tools}/${key} ${a.key} ${b.key}`);
      }
      assert.ok(layout.height >= Math.max(...drawn.map(row => row.y)) + TREE.r1 + 24, 'the tree holds its last row and its labels');
      for (let i = 1; i < layout.tiers.length; i++) assert.ok(layout.tiers[i].top > layout.tiers[i - 1].bottom, 'tiers never overlap');
      for (const row of layout.rows.filter(row => row.type !== 'more')) {
        const tier = layout.tiers.find(item => item.key === (row.type === 'job' ? 'jobs' : 'plugins'));
        assert.ok(row.y - row.r >= tier.top + TREE.head - 2 && row.y + row.r <= tier.bottom, `${row.key} stays in its tier`);
      }
      for (const row of layout.rows.filter(row => row.type !== 'more')) {
        const wire = layout.wires.find(item => item.d.endsWith(` ${row.x.toFixed(1)},${(row.y - row.r).toFixed(1)}`));
        assert.ok(wire, `a branch ends at ${row.key}`);
      }
    }
  }
});

test('harness activity: says what the harness does when no plugin runs', () => {
  const row = (extra) => ({id: 'x' + Math.random(), status: 'success', start: 0, end: 10, seq: 1, turn: 2, step: 1, ...extra});
  assert.equal(harnessActivity([], 0).phase, 'idle');
  assert.deepEqual(harnessActivity([], 0).jobs.map(job => job.key), ['model', 'context', 'memory', 'retry'], 'all four harness jobs, even before they happen (the trunk runs between them)');
  const model = harnessActivity([row({kind: 'model', status: 'running', end: null, step: 3})], 100);
  assert.equal(model.phase, 'model');
  assert.equal(model.step, 3);
  assert.equal(model.jobs[0].running, 1);
  assert.equal(harnessActivity([row({kind: 'model', status: 'running'}), row({kind: 'tool', tool: 'read', status: 'running'})], 100).phase, 'tool');
  assert.equal(harnessActivity([row({id: 'compaction:a', kind: 'context', station: 'memory', status: 'running'})], 100).phase, 'compact');
  assert.equal(harnessActivity([row({kind: 'retry', status: 'running'})], 100).phase, 'retry');
  const ctx = [row({kind: 'context', station: 'hooks', start: 1000})];
  assert.equal(harnessActivity(ctx, 1500).phase, 'context', 'a fresh injection is live for a moment');
  assert.equal(harnessActivity(ctx, 9000).phase, 'idle', 'then it fades');
  assert.equal(harnessActivity([row({kind: 'tool', tool: 'read', end: 1000, seq: 5})], 1200).phase, 'handoff');
  assert.equal(jobOf(row({kind: 'context', station: 'memory'})), 'memory');
  assert.equal(jobOf(row({kind: 'tool'})), null, 'tools belong to plugins, not to the harness jobs');
});

test('plugin branches show skills and subagents it used', () => {
  const node = {key: 'p', tools: [
    {tool: 'skill', station: 'skills', calls: 2, running: 0, errors: 0, kind: 'tool', targetKind: 'skill', files: [{name: 'hf-plan', calls: 2, running: 0, errors: 0, last: 1}]},
    {tool: 'subagent', station: 'agents', calls: 1, running: 1, errors: 0, kind: 'agent', targetKind: 'target', files: []},
  ]};
  const items = branchItems(node).items.map(item => [item.kind, item.target ? item.file.name : item.tool.tool]);
  assert.deepEqual(items, [['tool', 'skill'], ['skill', 'hf-plan'], ['agent', 'subagent']]);
});

test('plugin places are stable: first-use order, and plugins past six fold into one group', () => {
  const owners = ['read', 'pwsh', 'web_fetch', 'subagent', 'skill', 'plugin_manager', 'todo_write', 'cordis_inspect_query'];
  const totals = Object.fromEntries(owners.map((tool, i) => [tool, {station: 'other', calls: 10 - i, errors: 0, first: i * 10, log: []}]));
  const graph = pluginGraph(null, [], totals);
  const order = graph.all.map(node => node.key);
  // A later burst of calls (or a running call) moves nothing.
  const busy = pluginGraph(null, [{kind: 'tool', tool: owners.at(-1), status: 'running', start: 9, seq: 999, station: 'hooks'}], {...totals, [owners.at(-1)]: {...totals[owners.at(-1)], calls: 500}});
  assert.deepEqual(busy.all.map(node => node.key), order, 'order does not follow running or call counts');
  if (graph.all.length > 6) {
    assert.equal(graph.nodes.length, 6);
    const group = graph.nodes.at(-1);
    assert.equal(group.group, true);
    assert.deepEqual(group.members.map(node => node.key), order.slice(5));
    assert.equal(busy.nodes.at(-1).running, 1, 'the group runs when one of its plugins runs');
    const layout = treeLayout(graph.nodes, [], group.key);
    assert.equal(layout.rows.filter(row => row.type === 'item').every(item => item.kind === 'plugin'), true, 'opening the group lists its plugins');
    assert.equal(treeLayout(graph.nodes, [], group.members[0].key).focus.node.key, group.key, 'picking a member keeps the group open');
  }
});

test('control plugins (plugin manager, market, runtime inspector) are marked as such, not as task plugins', () => {
  const totals = {read: {station: 'files', calls: 3, errors: 0, first: 1, log: []}, plugin_manager: {station: 'hooks', calls: 16, errors: 0, first: 2, log: []}};
  const graph = pluginGraph(null, [], totals);
  const manager = graph.nodes.find(node => node.tools.some(tool => tool.tool === 'plugin_manager'));
  const fs = graph.nodes.find(node => node.tools.some(tool => tool.tool === 'read'));
  assert.equal(manager.control, true);
  assert.equal(manager.station, 'control');
  assert.equal(fs.control, false);
  assert.ok(CONTROL_TOOLS.has('cordis_inspect_query'));
  assert.equal(CONTROL_NAMES[manager.key], 'pmNameManager', 'shown by its role, not as "plugin manager"');
});

test('plugin tier: work plugins gathered by kind, control plugins in their own row, tools open under their row', () => {
  const totals = {web_search: {station: 'network', calls: 3, errors: 0, first: 1, log: []}, skill: {station: 'skills', calls: 2, errors: 0, first: 2, log: []},
    pwsh: {station: 'shell', calls: 47, errors: 0, first: 3, log: []}, read: {station: 'files', calls: 151, errors: 0, first: 4, log: []},
    cordis_inspect_query: {station: 'hooks', calls: 8, errors: 0, first: 5, log: []}, grep: {station: 'files', calls: 4, errors: 3, first: 6, log: []},
    todo_write: {station: 'you', calls: 3, errors: 0, first: 7, log: []}, plugin_manager: {station: 'hooks', calls: 16, errors: 0, first: 8, log: []}};
  const graph = pluginGraph(null, [], totals, 10);
  const skill = graph.nodes.find(node => node.tools.some(tool => tool.tool === 'skill'));
  const layout = treeLayout(graph.nodes, [], skill.key);
  const plugins = layout.rows.filter(row => row.type === 'plugin');
  const work = plugins.filter(row => !row.node.control), control = plugins.filter(row => row.node.control);
  assert.deepEqual([...new Set(work.map(row => row.category))], ['files', 'shell', 'web', 'skills', 'you'], 'kinds in a fixed order');
  assert.equal(new Set(work.map(row => row.y)).size, 1, 'six work plugins share one row');
  assert.equal(control.length, 2);
  assert.ok(Math.min(...control.map(row => row.y)) > work[0].y, 'control plugins sit in their own row below');
  assert.equal(layout.bands.length, 1);
  assert.ok(layout.bands[0].top < Math.min(...control.map(row => row.y)) && layout.bands[0].bottom > Math.max(...control.map(row => row.y)));
  assert.deepEqual(layout.groups.map(group => group.category), ['files', 'shell', 'web', 'skills', 'you']);
  const files = work.filter(row => row.category === 'files');
  const box = layout.groups.find(group => group.category === 'files');
  assert.ok(files.every(row => row.x > box.x0 && row.x < box.x1 && box.y > row.y + TREE.r1), 'a kind rule spans its plugins, under them');
  const items = layout.rows.filter(row => row.type === 'item');
  assert.ok(items.length > 0 && items.every(item => item.y > work[0].y && item.y < Math.min(...control.map(row => row.y))), 'tools open right under their plugin row, above the rows after it');
  for (const group of layout.groups) assert.ok(group.x1 < TREE.w / 2 || group.x0 > TREE.w / 2, 'the trunk runs between kinds, never through one');
});

test('many plugins of a kind fold behind a "+N" chip that opens in place; "+N tools" shows every tool', () => {
  const node = (i, extra = {}) => ({key: 'f' + i, station: 'files', calls: 10 - i, running: 0, errors: 0, tools: [], ...extra});
  const nodes = [0, 1, 2, 3, 4].map(i => node(i));
  let layout = treeLayout(nodes, [], null);
  assert.deepEqual(layout.rows.filter(row => row.type === 'plugin').map(row => row.key), ['f0', 'f1', 'f2'], 'the first three show');
  const chip = layout.rows.find(row => row.type === 'chip');
  assert.equal(chip.chip.hidden, 2);
  assert.equal(chip.chip.calls, 7 + 6, 'the chip counts the calls it hides');
  assert.equal(chip.category, 'files', 'the chip stays inside its kind');
  assert.ok(layout.wires.some(wire => wire.key === 'p:' + chip.key));
  layout = treeLayout(nodes, [], 'f4');
  assert.ok(layout.rows.some(row => row.key === 'f4'), 'a selected plugin is never hidden');
  layout = treeLayout([...nodes.slice(0, 4), node(4, {running: 1})], [], null);
  assert.ok(layout.rows.some(row => row.key === 'f4'), 'nor a running one');
  layout = treeLayout(nodes, [], null, {kinds: ['files']});
  assert.equal(layout.rows.filter(row => row.type === 'plugin').length, 5, 'opened, the kind shows all');
  assert.equal(layout.rows.find(row => row.type === 'chip').chip.open, true, 'and keeps a chip to close it');
  const names = ['read', 'write', 'edit', 'glob', 'apply_patch', 'read_image', 'grep'];
  const wide = {key: 'fs', station: 'files', calls: 9, running: 0, errors: 0, tools: names.map(tool => ({tool, calls: 1, running: 0, errors: 0, kind: 'tool', targetKind: 'file', files: []}))};
  layout = treeLayout([wide], [], 'fs');
  assert.equal(layout.rows.filter(row => row.type === 'item').length, GRAPH.maxTools);
  const toolChip = layout.rows.find(row => row.type === 'toolchip');
  assert.deepEqual([toolChip.hidden, toolChip.open, toolChip.calls], [3, false, 3], 'the hidden tools fold behind a "+N" toolChip');
  assert.equal(toolChip.y, layout.rows.find(row => row.type === 'item').y, 'the toolChip takes a slot in the tool row');
  assert.ok(layout.rows.filter(row => row.type === 'item').every(row => Math.abs(row.x - toolChip.x) >= 50), 'it never sits on a tool label');
  assert.ok(layout.wires.some(wire => wire.key === 'i:toolchip'));
  assert.equal(layout.rows.filter(row => row.type === 'more').length, 0);
  layout = treeLayout([wide], [], 'fs', {tools: true});
  const items = layout.rows.filter(row => row.type === 'item');
  assert.equal(items.length, 7, 'opened, every tool shows');
  assert.equal(new Set(items.map(row => row.y)).size, 2, 'six to a row');
  assert.deepEqual(layout.rows.filter(row => row.type === 'toolchip').map(row => [row.hidden, row.open]), [[0, true]], 'with a chip to show fewer');
});
