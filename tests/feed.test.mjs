import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {stripTypeScriptTypes} from 'node:module';
import {foldRows,foldedDetails,feedEntries,feedTime,nowLine,LIST_ROWS} from '../feed.js';
const entry=(id,station='files',status='ok',extra={})=>({id,station,status,from:'core',label:id,startedAt:100,endedAt:200,...extra});

test('finished adjacent plain calls fold exactly upstream, including token sums',()=>{
  const rows=foldRows([entry('a','files','ok',{tokens:20}),entry('b','files','ok',{tokens:30}),entry('c','shell'),entry('d','files')]);
  assert.equal(rows.length,3);assert.equal(rows[2].times,2);assert.equal(rows[2].entry.id,'b');assert.equal(rows[2].tookMs,200);assert.equal(rows[2].tokens,50);
});
test('expanded folded rows retain distinct recorded operations, never invent held overflow members',()=>{
  const entries=[entry('read','files','ok',{label:'Read a.ts'}),entry('edit','files','ok',{label:'Replace text b.ts'})];
  const row=foldRows(entries)[0];assert.deepEqual(foldedDetails(entries,row).map(e=>e.label),['Replace text b.ts','Read a.ts']);
  assert.deepEqual(foldedDetails(entries,{...row,isHeld:true}),[row.entry]);
});
test('errors, running, cancelled, unknown and marked boundaries never fold into successful neighbours',()=>{
  for(const status of ['err','run','cancelled','unknown']){
    assert.equal(foldRows([entry('a'),entry('middle','files',status),entry('b')]).length,3);
  }
  assert.equal(foldRows([entry('a'),entry('b','files','ok',{mark:'boundary'}),entry('c')]).length,3);
  assert.equal(foldRows([entry('a'),entry('b','files','ok',{from:'inbound'})]).length,2);
});
test('fixed16 rows hold old running calls within half-cap and fold overflow count',()=>{
  assert.equal(LIST_ROWS,16);
  const entries=Array.from({length:30},(_,i)=>entry('run'+i,'agents','run',{endedAt:undefined}));
  entries.push(...Array.from({length:24},(_,i)=>entry('done'+i,i%2?'files':'shell')));
  const result=foldRows(entries);
  assert.equal(result.length,16);assert.equal(result.filter(row=>row.isHeld).length,8);
  assert.equal(result.filter(row=>row.isHeld).reduce((n,row)=>n+row.times,0),30);
  assert.ok(result.slice(0,8).every(row=>row.entry.status==='ok'));
});
test('DSH labels show file+operation and do not assign current model to historical steps',()=>{
  const raw=(patch)=>({id:'a',station:'files',label:'Read',detail:'app.ts',kind:'tool',status:'success',start:10,end:20,step:1,...patch});
  const entries=feedEntries([raw({}),raw({id:'old',station:'model',kind:'model',label:'Model request',detail:'Request attempt 1'}),raw({id:'active',station:'model',kind:'model',label:'Model request',detail:'Request attempt 2',status:'running',end:null})],'new-model');
  assert.equal(entries[0].label,'Read · app.ts');
  assert.doesNotMatch(entries[1].label,/new-model/);assert.match(entries[2].label,/new-model/);assert.match(entries[1].label,/step 1/);
  assert.equal(feedTime(foldRows([entries[2]])[0],'running'),'running');
  assert.equal(feedTime({entry:{noDuration:true,status:'ok'},tookMs:200}),'—');
  assert.equal(feedTime({entry:{status:'ok',endedAt:1},tookMs:125}),'125 ms');
  assert.equal(feedTime({entry:{status:'ok',endedAt:1},tookMs:1250}),'1.3 s');
});
test('tool descriptions and observed line ranges appear as primary action without guessing purpose',()=>{
  const rows=[{id:'r',station:'files',kind:'tool',label:'Read',detail:'app.ts',action:'Read lines 10–30',status:'success',start:1,end:2},{id:'s',station:'shell',kind:'tool',label:'PowerShell',action:'Run plugin tests',status:'running',start:2,end:null}];
  const result=feedEntries(rows);
  assert.equal(result[0].label,'Read lines 10–30 · app.ts');assert.equal(result[1].label,'Run plugin tests');assert.equal(result[1].operation,'PowerShell');
});
test('authorized prompt preview is used in feed with expansion metadata',()=>{
  const entry=feedEntries([{id:'u',station:'you',kind:'user',label:'User message',preview:'Hãy sửa trang đăng nhập',start:1,end:1,status:'success',turn:2,step:null}])[0];
  assert.equal(entry.label,'Hãy sửa trang đăng nhập');assert.equal(entry.operation,'User message');assert.equal(entry.turn,2);
});
test('current activity includes station, newest running label, more count and context meter',()=>{
  const now=nowLine([entry('one','files','run'),entry('two','shell','run')],'model-x',55,key=>key,'Idle',n=>` and ${n} more`);
  assert.equal(now.what,'shell: two and 1 more');assert.equal(now.meter,'≈55% · model-x');
});
test('foldRows parity against pinned upstream source over mixed neighbour/cut scenarios',()=>{
  const vendor=readFileSync(new URL('../vendor/lot-map/feed.ts',import.meta.url),'utf8');
  const prefix=vendor.slice(0,vendor.indexOf('/**\n * The tools of Claude Code'));
  assert.ok(prefix.includes('export function foldRows'));
  const js=stripTypeScriptTypes(prefix.replace(/^import[^\n]*\n/gm,'').replace(/^export /gm,''),{mode:'strip'});
  const scope={};vm.runInNewContext(js+';this.foldRows=foldRows;',scope);
  for(let count=0;count<70;count++){
    const entries=Array.from({length:count},(_,i)=>entry(String(i),['files','shell','model'][i%3],['ok','ok','run','err','cancelled','unknown'][Math.floor(i/3)%6],{tokens:i%2?i:undefined,from:i%5?'core':'inbound'}));
    assert.equal(JSON.stringify(foldRows(entries)),JSON.stringify(scope.foldRows(entries)));
  }
});
test('compact native feed has one-line columns, full label tooltip, no old metadata card',()=>{
  const template=readFileSync(new URL('../scripts/live-client.template',import.meta.url),'utf8');
  assert.match(template,/\/\* FEED \*\//);assert.match(template,/foldRows\(entries,LIST_ROWS\)/);
  assert.match(template,/grid-template-columns:1ch var\(--hm-station-width,8ch\) minmax\(0,1fr\) minmax\(6ch,max-content\)/);
  assert.match(template,/font:11px\/20px/);assert.match(template,/className:'hm-row-text hm-row-open',title:label/);
  assert.match(template,/data-status=run.*brand-primary/);assert.match(template,/data-status=err.*state-error-primary/);
  assert.doesNotMatch(template,/h\('h3',null,t\('recent'\)\)|className:'hm-sub'.*t\('step'\)/);
  assert.match(template,/feedTime\(row,t\('running'\)\)/);
  assert.match(template,/'aria-expanded':expanded===entry.id/);
  assert.match(template,/width:92%;max-width:480px/);
  assert.doesNotMatch(template,/h\('footer'/);
  assert.match(template,/border-radius:50%!important/);
  assert.match(template,/height:`\$\{10\.5\*460\/430\}%`/);
  assert.match(template,/hm-select-glow 2\.8s/);
  assert.match(template,/brand-primary,#4d6bfe/);
  assert.match(template,/data-status=ok.*state-success-primary/);
  assert.match(template,/className:'hm-station-hit'/);
  assert.match(template,/'aria-pressed':filter===key/);
  assert.match(template,/onFilter\(filter===key\?'all':key\)/);
  assert.match(template,/entries\.filter\(entry=>entry\.station===filter\)/);
  assert.match(template,/React\.useEffect\(\(\)=>\{setFilter\('all'\);setSelected\(null\);setSelectedTool\(undefined\);\},\[sessionId\]\)/);
});
