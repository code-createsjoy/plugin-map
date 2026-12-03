import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {boardFrom,presentationBoard} from '../lot-adapter.js';
const read=name=>fs.readFileSync(new URL('../'+name,import.meta.url),'utf8');
const context={};vm.runInNewContext(read('renderer.generated.js')+';this.lot=createLotRenderer()',context);
const lot=context.lot;
const setup={theme:'dark',background:'transparent',colors:{},layout:'you-top',core:'HARNESS',motion:'full',contextCost:false,t:{stations:Object.fromEntries(lot.STATIONS.map(s=>[s.id,s.id]))}};
const row=(patch={})=>({id:'file-1',station:'files',label:'Read',detail:'app.ts',kind:'tool',status:'running',seq:2,start:1000,end:null,...patch});

test('upstream source hashes are pinned; renderer exposes original animation constants',()=>{
  const manifest=JSON.parse(read('vendor/lot-map/manifest.json'));
  assert.equal(manifest.commit,'0e831203adf3d3c9625d8e76d070ca077755ccd3');
  for(const source of manifest.sourceFiles)assert.equal(createHash('sha256').update(read('vendor/lot-map/'+source.name)).digest('hex'),source.sha256);
  assert.equal(lot.PULSE_MS,800);assert.equal(lot.GLOW_MS,3200);assert.equal(lot.TRAIL_HOLD_MS,3000);assert.equal(lot.TRAIL_FADE_MS,2000);
});
test('original renderer clips pulses outside core and draws tails, landing ripple and running halo',()=>{
  const board=boardFrom({rows:[row()],counts:{files:1},model:{name:'model-x'}},{projectedTokens:50,contextWindow:100});
  const svg=lot.drawMap(board,1100,setup);
  assert.match(svg,/viewBox="0 0 460 430"/);
  assert.match(svg,/animateMotion/);assert.match(svg,/dur="0.800s"/);
  assert.match(svg,/dur="0.450s"/);assert.match(svg,/dur="1.4s"/);
  assert.match(svg,/model-x/);assert.match(svg,/>50%<\/text>/);
  assert.doesNotMatch(svg,/M230 212L/); // pulse begins at core rim, never hidden at centre
  const after=lot.drawMap({...board,entries:board.entries.map(e=>({...e,status:'ok',endedAt:2000}))},2050,setup);
  assert.match(after,/animateMotion/);
});
test('reduced motion removes moving pulse/ripple while keeping status',()=>{
  const board=boardFrom({rows:[row()],counts:{files:1}},{});
  const svg=lot.drawMap(board,1100,{...setup,motion:'reduced'});
  assert.doesNotMatch(svg,/animateMotion|animateTransform/);assert.match(svg,/files/);
});
test('adapter maps network and inbound user, excludes unsupported states and escapes model',()=>{
  const state={rows:[row({station:'network'}),row({id:'x',station:'other'}),row({id:'u',station:'you',kind:'user',status:'success'}),row({id:'z',status:'unknown'})],counts:{network:1,other:1},model:{name:'<script>bad</script>'}};
  const board=boardFrom(state,{});
  assert.equal(board.entries.length,2);assert.equal(board.entries[0].station,'web');assert.equal(board.entries[1].from,'inbound');
  assert.equal(board.counts.web,1);assert.equal(board.counts.other,undefined);
  const svg=lot.drawMap(board,1100,setup);assert.doesNotMatch(svg,/<script>/);assert.match(svg,/&lt;script&gt;/);
});
test('presentation baseline suppresses hydration replay; new live events preserve phase across redraw',()=>{
  const old={entries:[{id:'a',startedAt:10,status:'ok',endedAt:20}]};
  let frame=presentationBoard(old,null,10000,true);assert.equal(frame.display.entries[0].startedAt,10);
  const next={entries:[...old.entries,{id:'b',startedAt:9900,status:'run'}]};
  frame=presentationBoard(next,frame.previous,10000,true);assert.equal(frame.display.entries[1].startedAt,10000);
  frame=presentationBoard(next,frame.previous,10300,true);assert.equal(frame.display.entries[1].startedAt,10000);
  const ended={entries:[old.entries[0],{...next.entries[1],status:'ok',endedAt:10400}]};
  frame=presentationBoard(ended,frame.previous,10500,true);assert.equal(frame.display.entries[1].endedAt,10500);
  frame=presentationBoard(ended,frame.previous,10800,true);assert.equal(frame.display.entries[1].endedAt,10500);
});
test('fresh hydration and finish while hidden do not replay flights after reveal',()=>{
  const b={entries:[{id:'fresh',station:'files',startedAt:9900,endedAt:9950,status:'ok'}],counts:{files:1}};
  let frame=presentationBoard(b,null,10000,true);
  assert.doesNotMatch(lot.drawMap(frame.display,10000,setup),/animateMotion/);
  const active={entries:[{id:'a',station:'files',startedAt:9990,status:'run'}],counts:{files:1}};
  frame=presentationBoard(active,frame.previous,10000,true);
  frame=presentationBoard(active,frame.previous,10010,false);
  const ended={...active,entries:[{...active.entries[0],endedAt:10020,status:'ok'}]};
  frame=presentationBoard(ended,frame.previous,10030,true);
  assert.doesNotMatch(lot.drawMap(frame.display,10030,setup),/animateMotion/);
});
test('waiting loop is ambient and limited to running stations, suppressed in reduced motion',()=>{
  const board=boardFrom({rows:[row(),row({id:'second'})],counts:{files:2}},{});
  const svg=lot.drawMap(board,2500,setup);
  assert.equal((svg.match(/data-waiting="files"/g)??[]).length,1);
  assert.match(svg,/dur="2.6s" repeatCount="indefinite"/);
  const ended={...board,entries:board.entries.map(e=>({...e,status:'ok',endedAt:2000}))};
  assert.doesNotMatch(lot.drawMap(ended,2500,setup),/data-waiting/);
  assert.doesNotMatch(lot.drawMap(board,2500,{...setup,motion:'reduced'}),/data-waiting/);
});
test('native client embeds actual renderer with no standalone UI or history controls',()=>{
  const source=read('client.js');
  assert.ok(source.includes(read('renderer.generated.js')));
  assert.match(source,/lot\.STATIONS/);assert.match(source,/useProjection\('harnessMap'\)/);
  assert.doesNotMatch(source,/type:'range'|Inspecting history|<iframe|fetch\(/);
  assert.match(source,/media\.addEventListener/);
});
