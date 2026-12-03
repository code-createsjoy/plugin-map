import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { apply, stateSchema } from '../index.js';
import { initState, applyEvent } from '../activity.js';
const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');

test('Host registers a validated incremental projection, not event listeners or tool mutators', async () => {
  let definition;
  await apply({ sessionProjections: { async register(value) { definition = value; return { dispose() {} }; } } });
  assert.equal(definition.key, 'harnessMap');
  assert.equal(definition.wire.summary, false);
  assert.strictEqual(definition.apply, applyEvent);
  const state = definition.init();
  assert.deepEqual(stateSchema.parse(state), initState());
  assert.strictEqual(definition.wire.view(state), state);
  assert.equal(stateSchema.safeParse({...state, command: 'SECRET'}).success, false);
});

test('Client lazily registers only native tab and launcher; unregister releases resources', () => {
  let module;
  const React = { createElement: (...args) => args, Component: class {} };
  vm.runInNewContext(read('client.js'), {window: {__ModuleLoader__: {load(value) { module = value; }}}, console});
  assert.equal(module.id, '@local/harness-map');
  const implementation = module.factory(name => { assert.equal(name, 'react'); return React; });
  const active = new Set();
  const cleanup = [];
  const add = key => { assert.ok(!active.has(key)); active.add(key); return () => active.delete(key); };
  const ctx = {
    effect(fn) { const disposer = fn(); cleanup.push(disposer); return disposer; },
    locale: {register: () => add('locale'), bind: () => key => key},
    sidebarRightTabs: {register(definition) { assert.equal(definition.kind, 'harness-map'); assert.equal(definition.priority,'extension'); return add('tab'); }},
    slots: {
      inject(name, fn) { assert.ok(['sidebar.right.pane.tab','conversation.composer.dock'].includes(name)); const dispose = fn(); cleanup.push(dispose); return dispose; },
      register(options, component) { assert.equal(typeof component,'function'); return add(options.key ?? options.id); },
    },
  };
  ctx.inject = (deps, fn) => {
    const name = deps[1];
    assert.ok(['remote.pluginInventory', 'remote.pluginManager'].includes(name) && deps[0] === 'remote');
    fn({remote: {pluginInventory: {list: async () => ({ok: true, value: {entries: []}})}, pluginManager: {listBundles: async () => ({ok: true, value: []})}}, effect(fn) { const d = fn(); cleanup.push(d); add(name); cleanup.push(() => active.delete(name)); return d; }});
  };
  implementation.apply(ctx);
  assert.equal(active.size,6);
  for (const dispose of cleanup.reverse()) dispose();
  assert.equal(active.size,0);
});

test('Plugin has no standalone page, iframe, remote script or internal client runtime imports', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.dsh.client.platform,'web');
  assert.equal(pkg.dsh.bundle.patch,'./cordis.patch.yml');
  const client = read('client.js');
  assert.doesNotMatch(client, /<iframe|document\.body|fetch\(|XMLHttpRequest|require\(['"]@deepseek|\.innerHTML/);
  assert.match(client,/useProjection\('harnessMap'\)/);
  for (const language of ['en','vi']) assert.equal(JSON.parse(read(`locale/${language}.json`)).meta.title,'Harness Map');
});
