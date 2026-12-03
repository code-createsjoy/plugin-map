import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {harnessModel, layerOf, toolOwners, mapPlugins, badgeLabels, pluginGraph, graphLayout, branchItems, GRAPH, CONTROL_TOOLS, CONTROL_NAMES} from '../harness.js';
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

test('rows keep only allowlisted tool names; MCP folds to one marker', () => {
  const rows = session().rows.filter(row => row.kind === 'tool');
  assert.deepEqual(rows.map(row => row.tool), ['read', 'bash', 'mcp__*', null]);
  assert.equal(JSON.stringify(rows).includes('private_server'), false);
  assert.equal(JSON.stringify(rows).includes('secret-unknown-tool'), false);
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

test('clicking a map station shows its plugins with calls, status and inline detail', async () => {
  const {React, render} = runtime();
  let module;
  globalThis.window = {__ModuleLoader__: {load: def => { module = def; }}, matchMedia: () => ({matches: true, addEventListener() {}, removeEventListener() {}})};
  globalThis.document = {hidden: false, addEventListener() {}, removeEventListener() {}};
  new Function(fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8'))();
  const plugin = module.factory(() => React);
  const registered = {}, dicts = {};
  const ctx = {
    effect: fn => fn(), logger: console, inject: (deps, fn) => { assert.ok([['remote', 'remote.pluginInventory'], ['remote', 'remote.pluginManager']].some(want => JSON.stringify(want) === JSON.stringify(deps))); fn(ctx); },
    locale: {register: (ns, value) => { dicts[ns] = value; }, bind: () => key => dicts.harnessMap.vi[key] ?? key, subscribe: () => () => {}, getSnapshot: () => 'vi', resolveText: text => text.vi ?? text.en},
    sidebarRightTabs: {register() {}}, sidebarRight: {openTab() {}},
    slots: {inject: (_, fn) => fn(), register: (spec, component) => { registered[spec.name] = component; }},
    remote: {pluginInventory: {list: async () => ({ok: true, value: snapshot})}, pluginManager: {listBundles: async () => ({ok: true, value: bundles})}},
  };
  plugin.apply(ctx);
  const state = session();
  const props = {sessionId: 's2', ctx, useProjection: key => key === 'harnessMap' ? state : {projectedTokens: 10, contextWindow: 100}, useTabInfo: () => ({tab: {visible: true}})};
  const draw = () => render(registered['sidebar.right.pane.tab'](props));
  let tree = draw();
  find(tree, node => node.type === 'button' && textOf(node) === 'Trạm')[0].props.onClick();
  tree = draw();
  find(tree, node => node.type === 'button' && node.props['aria-label'] === 'Lọc theo trạm: Shell')[0].props.onClick();
  tree = draw();
  assert.match(textOf(tree), /Plugin ở trạm Shell/);
  const refresh = find(tree, node => node.type === 'button' && node.props['aria-label'] === 'Làm mới')[0];
  await refresh.props.onClick();
  tree = draw();
  const text = textOf(tree);
  assert.match(text, /1 sự kiện đã ghi nhận/);
  assert.match(text, /1 đang chạy · 1 lượt gọi · Đã nạp/);
  assert.match(text, /1 plugin được dùng/);
  assert.doesNotMatch(text, /bash-persistent/, 'unused plugins hidden by default');
  find(tree, node => node.type === 'button' && textOf(node).startsWith('Hiện thêm'))[0].props.onClick();
  assert.match(textOf(draw()), /bash-persistent.*chưa gọi · Đã tắt/);
  find(draw(), node => node.type === 'button' && textOf(node) === 'Chỉ hiện plugin được dùng')[0].props.onClick();
  find(tree, node => node.type === 'button' && node.props.className === 'hv-item hv-sp-row' && textOf(node).startsWith('tool-bash'))[0].props.onClick();
  const detail = textOf(draw());
  assert.match(detail, /@deepseek-ai\/dsh-tool-bash/);
  assert.match(detail, /run tests/);
  assert.match(detail, /Tool mà plugin đăng ký/);
  // Model station lists LLM plugins with their failure, without inventing call counts.
  find(draw(), node => node.type === 'button' && node.props['aria-label'] === 'Lọc theo trạm: Model')[0].props.onClick();
  await find(draw(), node => node.type === 'button' && node.props['aria-label'] === 'Làm mới')[0].props.onClick();
  const modelText = textOf(draw());
  assert.match(modelText, /Chưa có plugin nào ở trạm này được gọi/);
  find(draw(), node => node.type === 'button' && textOf(node).startsWith('Hiện thêm'))[0].props.onClick();
  assert.match(textOf(draw()), /llm-pi-ai.*chưa gọi · Lỗi/);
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

test('clicking a plugin badge on the map selects its station and opens the plugin detail', async () => {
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
  const props = {sessionId: 's3', ctx, useProjection: key => key === 'harnessMap' ? state : {projectedTokens: 10, contextWindow: 100}, useTabInfo: () => ({tab: {visible: true}})};
  const draw = () => render(registered['sidebar.right.pane.tab'](props));
  // The map view reads the inventory itself; resolve it through the station panel's refresh after selecting a station.
  let tree = draw();
  find(tree, node => node.type === 'button' && textOf(node) === 'Trạm')[0].props.onClick();
  tree = draw();
  assert.equal(find(tree, node => node.props?.className === 'hm-plugin-badge').length, 0, 'no badges before the inventory arrives');
  find(tree, node => node.type === 'button' && node.props['aria-label'] === 'Lọc theo trạm: Files')[0].props.onClick();
  await find(draw(), node => node.type === 'button' && node.props['aria-label'] === 'Làm mới')[0].props.onClick();
  find(draw(), node => node.type === 'button' && node.props['aria-pressed'] === true && node.props['aria-label'] === 'Lọc theo trạm: Files')[0].props.onClick();
  tree = draw();
  assert.equal(find(tree, node => node.props?.className === 'hv hv-station').length, 0);
  const badges = find(tree, node => node.props?.className === 'hm-plugin-badge');
  assert.deepEqual(badges.map(textOf).sort(), ['bash 1', 'fs 1', 'mcp 1'], 'only used plugins are drawn');
  assert.equal(badges.some(node => /⧉/.test(textOf(node))), false, 'no badges for unused plugins');
  const bash = badges.find(node => node.props.title.startsWith('@deepseek-ai/dsh-tool-bash ·'));
  assert.equal(bash.props['data-running'], true);
  assert.equal(textOf(bash), 'bash 1');
  bash.props.onClick({stopPropagation() {}});
  const detail = textOf(draw());
  assert.match(detail, /Plugin ở trạm Shell/);
  assert.match(detail, /@deepseek-ai\/dsh-tool-bash/);
  assert.match(detail, /run tests/);
  delete globalThis.window; delete globalThis.document;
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
  assert.equal(graph.total, 3);
  // Without the inventory the static owner table still places the tools.
  assert.equal(pluginGraph(null, state.rows, state.tools).nodes.find(node => node.key === D('dsh-tool-fs')).calls, 1);
  const layout = graphLayout(graph.nodes, D('dsh-tool-fs'));
  assert.equal(layout.placed.length, 3);
  assert.deepEqual(layout.tools.map(item => [item.kind, item.target ? item.file.name : item.tool.tool]), [['tool', 'read']], 'files a tool touched are not drawn on the map');
  assert.equal(layout.focus.node.key, D('dsh-tool-fs'));
  const still = graphLayout(graph.nodes, null);
  assert.deepEqual(layout.viewBox, still.viewBox, 'selecting a plugin never rescales the map');
  assert.deepEqual(layout.placed.map(item => [item.x, item.y]), still.placed.map(item => [item.x, item.y]), 'plugins keep their places when one is selected');
  for (const other of layout.placed.filter(item => item !== layout.focus)) for (const tool of layout.tools) assert.ok(tool.left > other.x + 32 || tool.left + tool.width < other.x - 32 || tool.bottom < other.y - GRAPH.node || tool.top > other.y + GRAPH.node + 30, 'tools never cover another plugin');
  const vb = layout.viewBox;
  for (const item of layout.tools) assert.ok(item.left >= vb.x && item.left + item.width <= vb.x + vb.w && item.top >= vb.y && item.bottom <= vb.y + vb.h, 'tools fit the fixed view box');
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
  assert.equal(nodes.length, 3);
  assert.equal(find(tree, node => node.props?.className === 'pm-orbit' || node.props?.className === 'pm-core-ctx').length, 0, 'no decorations beyond plugins');
  assert.equal(find(tree, node => node.props?.className === 'pm-link' && node.props['data-running'] === true).length, 1, 'running plugins animate their link');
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
  const [mx, my] = spine.props.d.slice(1).split(' ')[0].split(',').map(Number);
  const at = fsNode.props.transform.match(/translate\(([-\d.]+),([-\d.]+)\)/).slice(1).map(Number);
  assert.ok(Math.abs(Math.hypot(mx - at[0], my - at[1]) - GRAPH.node) < 0.3, 'each branch leaves the rim of that plugin');
  assert.match(spine.props.d, / C/, 'branches are curves');
  const pill = find(tree, node => node.props?.className === 'pm-tool')[0].props.transform.match(/translate\(([-\d.]+),([-\d.]+)\)/).slice(1).map(Number);
  assert.ok(Math.hypot(pill[0] - at[0], pill[1] - at[1]) < 120, 'tools sit beside the plugin');
  const focus = find(tree, node => node.props?.className === 'hv pm-focus')[0];
  const text = textOf(focus);
  assert.match(text, /@deepseek-ai\/dsh-tool-fs/);
  assert.match(text, /Tool đã gọi/);
  assert.match(text, /read/);
  assert.doesNotMatch(text, /Việc đã làm/, 'the plugin panel only lists the tools it called');
  assert.match(text, /Bấm vào một tool/);
  assert.match(textOf(tree), /Plugin: tool-fs/);
  // Clicking a tool on the map opens its log: what each call did, its status and timing; the feed follows.
  find(tree, node => node.props?.className === 'pm-tool')[0].props.onClick({stopPropagation() {}});
  tree = draw();
  const log = find(tree, node => node.props?.className === 'hv pm-focus')[0];
  assert.match(textOf(log), /Nhật ký gọi/);
  assert.match(textOf(log), /tool của/);
  assert.match(textOf(log), /app\.ts/);
  assert.match(textOf(log), /Lượt/);
  assert.equal(find(tree, node => node.props?.className === 'pm-tool' && node.props['data-selected'] === true).length, 1, 'the picked tool is marked on the map');
  assert.match(textOf(tree), /Plugin: read/);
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

test('plugin map frame is fixed: every selection of every ring size fits without rescaling', () => {
  const names = ['plugin_manager', 'cordis_inspect_query', 'read', 'web_search', 'apply_patch', 'grep'];
  const vb = GRAPH.view;
  for (let count = 1; count <= 6; count++) for (const tools of [1, 3, 5, 6]) {
    const nodes = Array.from({length: count}, (_, i) => ({key: 'p' + i, tools: names.slice(0, tools).map((tool, k) => ({tool, calls: [16, 999, 151, 3, 12, 7][k], targetKind: 'skill', files: k % 2 ? [] : [{name: 'live-client.template', calls: 9, running: 0, errors: 0, last: 2}, {name: 'harness.js', calls: 3, running: 1, errors: 0, last: 1}]}))}));
    for (const node of nodes) {
      const layout = graphLayout(nodes, node.key);
      assert.deepEqual(layout.viewBox, vb);
      for (const item of layout.tools) assert.ok(item.left >= vb.x && item.left + item.width <= vb.x + vb.w && item.top >= vb.y && item.bottom <= vb.y + vb.h, `fits: ${count} plugins, ${tools} tools, ${node.key}`);
      for (const other of layout.placed.filter(item => item !== layout.focus)) for (const item of layout.tools)
        assert.ok(item.left > other.x + 32 || item.left + item.width < other.x - 32 || item.bottom < other.y - GRAPH.node || item.top > other.y + GRAPH.node + 30, `no cover: ${count}/${tools}/${node.key}`);
    }
  }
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
    const layout = graphLayout(graph.nodes, group.key);
    assert.equal(layout.tools.every(item => item.kind === 'plugin'), true, 'opening the group fans out its plugins');
    assert.equal(graphLayout(graph.nodes, group.members[0].key).focus.node.key, group.key, 'picking a member keeps the group open');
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
