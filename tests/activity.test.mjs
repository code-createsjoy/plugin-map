import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initState, applyEvent, STATIONS, safeBasename } from '../activity.js';
import { stateSchema } from '../index.js';

let seq = 0;
const event = (type, data, time = 1000 + seq) => ({ type, seq: seq++, time, data });
const call = (callId, name = 'read', args = '{}', extra = {}) => event('tool/call', {turn: 1, step: 1, callId, name, arguments: args, ...extra});
const result = (callId, isError = false, extra = {}) => event('tool/result', {turn: 1, step: 1, message: {toolCallId: callId, isError, content: []}, ...extra});
const fold = events => events.reduce((state, event) => { const next = applyEvent(state, event); assert.equal(stateSchema.safeParse(next).success, true, JSON.stringify(next)); return next; }, initState());

test('initial state is bounded plain JSON and ignored events preserve exact reference', () => {
  const state = initState();
  assert.deepEqual(JSON.parse(JSON.stringify(state)), state);
  assert.deepEqual(state.counts, Object.fromEntries(STATIONS.map(name => [name, 0])));
  for (const type of ['request/context', 'unhandled', 'agent/status']) assert.equal(applyEvent(state, event(type, {secret: 'CANARY'})), state);
  assert.equal(state.revision, 0);
});

test('calls settle by stable identity despite parallel, out-of-order results', () => {
  let state = fold([call('a', 'read'), call('b', 'pwsh'), call('c', 'web_fetch')]);
  const before = state;
  const ids = state.rows.map(row => row.id);
  assert.equal(new Set(ids).size, 3);
  assert.equal(applyEvent(state, call('b', 'pwsh')), state);
  state = applyEvent(state, result('b', true));
  assert.equal(state.rows[1].status, 'error');
  assert.equal(state.rows[0].status, 'running');
  assert.equal(before.rows[1].status, 'running', 'input remains immutable');
  state = applyEvent(state, result('c'));
  state = applyEvent(state, result('a'));
  assert.deepEqual(state.rows.map(row => row.id), ids);
  assert.deepEqual(state.rows.map(row => row.status), ['success', 'error', 'success']);
  assert.deepEqual([state.counts.files, state.counts.shell, state.counts.network], [1, 1, 1]);
  assert.equal(applyEvent(state, result('a')), state);
  assert.equal(applyEvent(state, result('never-started')), state);
});

test('result source fallback and error envelope are supported without retaining contents', () => {
  let state = applyEvent(initState(), call('a'));
  state = applyEvent(state, event('tool/result', {turn: 1, step: 1, message: {source: {callId: 'a'}, content: ['CANARY']}, error: {secret: 'CANARY'}}));
  assert.equal(state.rows[0].status, 'error');
  assert.equal(JSON.stringify(state).includes('CANARY'), false);
});

test('only exact allowlisted skill names become latest after success', () => {
  let state = applyEvent(initState(), call('one', 'skill', '{"name":"hf-plan"}'));
  assert.equal(state.latestSkill, null);
  assert.equal(state.rows[0].skill, 'hf-plan');
  state = applyEvent(state, result('one'));
  assert.equal(state.latestSkill, 'hf-plan');
  state = applyEvent(state, call('two', 'skill', '{"name":"hf-build"}'));
  state = applyEvent(state, result('two', true));
  assert.equal(state.latestSkill, 'hf-plan');
  for (const args of ['{"name":"hf-ship-CANARY"}', '{"name":"HF-PLAN"}', '{"skill":"hf-ship"}', '{"name":{}}', 'null', '[]', 'broken']) {
    const id = `bad:${args}`;
    state = applyEvent(state, call(id, 'skill', args));
    assert.equal(state.rows.at(-1).skill, null);
    state = applyEvent(state, result(id));
    assert.equal(state.latestSkill, 'hf-plan');
  }
  for (const skill of ['hf-clarify', 'hf-plan', 'hf-build', 'hf-verify', 'hf-ship', 'hf-rules']) {
    state = applyEvent(state, call(skill, 'skill', JSON.stringify({name: skill})));
    state = applyEvent(state, result(skill));
    assert.equal(state.latestSkill, skill);
  }
});

test('privacy canaries from all event payload fields never enter retained state', () => {
  const secret = 'PRIVATE_CANARY_79myPass';
  const state = fold([
    // A tool name is kept only when it is a plain identifier (a plugin's registered name); this one is not.
    call(secret, secret + ' /x', JSON.stringify({path: secret, command: secret, content: secret})),
    result(secret, true, {error: {message: secret}}),
    call('skill-safe', 'skill', JSON.stringify({name: 'hf-build', extra: secret})),
    result('skill-safe', false, {message: {toolCallId: 'skill-safe', content: [{text: secret}]}}),
    event('request/context', {provider: 'provider-safe', model: 'model-safe', contextWindow: secret}),
    event('step/start', {turn: 2, step: 0}),
    event('assistant/message', {turn: 2, step: 0, message: {content: secret}, usage: secret, stream: {content: secret}}),
  ]);
  assert.equal(JSON.stringify(state).includes(secret), false);
  assert.equal(state.rows[0].station, 'other');
  assert.equal(state.rows[0].label, 'Other');
  assert.equal(state.latestSkill, 'hf-build');
  assert.deepEqual(Object.keys(state.rows[0]).sort(), ['action', 'detail', 'end', 'endSeq', 'id', 'kind', 'label', 'preview', 'seq', 'skill', 'start', 'station', 'status', 'step', 'tool', 'turn']);
});

test('tool actions describe read ranges and file operations without copied content', () => {
  const cases = [
    ['read', {file_path:'C:/project/app.ts',offset:12,limit:4}, 'Read lines 12–15'],
    ['read', {offset:9}, 'Read from line 9'], ['read', {}, 'Read from line 1'],
    ['read', {offset:0,limit:2}, 'Read file'], ['read', {offset:2,limit:-1}, 'Read file'],
    ['read', {offset:'7',limit:3}, 'Read file'], ['read', {offset:Number.MAX_SAFE_INTEGER,limit:2}, 'Read file'],
    ['edit', {old_string:'PRIVATE',new_string:'PRIVATE'}, 'Replace text in file'],
    ['write', {content:'PRIVATE'}, 'Write file'],
    ['grep', {path:'C:/private/app.ts',pattern:'PRIVATE'}, 'Search file contents in app.ts'],
    ['glob', {path:'C:/private/source',pattern:'PRIVATE'}, 'Find files in selected scope'],
    ['glob', {path:'C:/private/.env',pattern:'PRIVATE'}, 'Find files in [redacted]'],
  ];
  for (const [name,args,expected] of cases) {
    const state=fold([call('action',name,JSON.stringify(args))]);
    assert.equal(state.rows[0].action,expected);
    assert.equal(JSON.stringify(state).includes('PRIVATE'),false);
    assert.equal(JSON.stringify(state).includes('C:/private'),false);
  }
});
test('only authorized shell and subagent descriptions are scrubbed and bounded, never command or prompt', () => {
  for (const name of ['pwsh','bash','terminal_open','subagent','subagent_fork','subagent_codex','subagent_claude_code']) {
    const state=fold([call('describe',name,JSON.stringify({description:'Run checks\u0000 token=abc123 Bearer hidden-secret sk-123456789abc '+ 'x'.repeat(300),command:'COMMAND_CANARY',prompt:'PROMPT_CANARY',content:'CONTENT_CANARY'}))]);
    const action=state.rows[0].action;
    assert.ok(action.length<=160);assert.match(action,/Run checks/);assert.match(action,/\[redacted\]/);
    for(const secret of ['abc123','hidden-secret','sk-123456789abc','COMMAND_CANARY','PROMPT_CANARY','CONTENT_CANARY'])assert.equal(JSON.stringify(state).includes(secret),false);
    assert.doesNotMatch(action,/[\u0000-\u001f]/);
  }
  for(const args of ['broken','[]','null','{"description":42}','{"description":{"text":"NO"}}']) {
    const state=fold([call('bad','pwsh',args)]);assert.equal(state.rows[0].action,'PowerShell');
  }
  const unrelated=fold([call('not-authorized','web_search',JSON.stringify({description:'DESCRIPTION_CANARY',queries:['QUERY_CANARY']}))]);
  assert.equal(unrelated.rows[0].action,'Search web');assert.doesNotMatch(JSON.stringify(unrelated),/CANARY/);
});
test('known runtime tools use static labels and operation allowlists while unknown fields stay private', () => {
  const cases = [
    ['plugin_manager',{action:'set_bundle',target:'TARGET_CANARY',description:'DESCRIPTION_CANARY'},'Plugin Manager','Change bundle activation'],
    ['plugin_manager',{action:'install_bundle'},'Plugin Manager','Install plugin bundle'],
    ['plugin_manager',{action:'EVIL_CANARY'},'Plugin Manager','Manage plugins'],
    ['cordis_inspect_query',{provider:'PROVIDER_CANARY',method:'METHOD_CANARY'},'Inspect runtime','Inspect runtime'],
    ['cordis_inspect_list',{},'List runtime inspectors','List runtime inspectors'],
    ['plugin_market',{action:'list_plugins',query:'QUERY_CANARY'},'Plugin market','Find marketplace plugins'],
    ['update_goal',{action:'complete',objective:'GOAL_CANARY'},'Update goal','Complete goal'],
    ['schedule_view',{id:'ID_CANARY'},'View scheduled task','View scheduled task'],
    ['todo_write',{todos:[{content:'TODO_CANARY'}]},'Update tasks','Update tasks'],
  ];
  for(const [name,args,label,action] of cases) {
    const state=fold([call('static',name,JSON.stringify(args))]);
    assert.equal(state.rows[0].label,label);assert.equal(state.rows[0].action,action);assert.doesNotMatch(JSON.stringify(state),/CANARY/);
  }
  const model=fold([event('step/start',{turn:1,step:4})]);assert.equal(model.rows[0].action,'Processing model step');
  // A tool from a plugin you added keeps its plain name (so the map can show that plugin), never its arguments.
  const unknown=fold([call('unknown','my_plugin_tool','{"description":"PRIVATE_DESCRIPTION_CANARY"}')]);assert.equal(unknown.rows[0].action,null);assert.equal(unknown.rows[0].tool,'my_plugin_tool');assert.doesNotMatch(JSON.stringify(unknown),/CANARY/);
  const odd=fold([call('odd','has space/CANARY','{}')]);assert.equal(odd.rows[0].tool,null);assert.doesNotMatch(JSON.stringify(odd),/CANARY/);
});

test('unknown and prototype-like tool names get no raw label', () => {
  for (const name of ['constructor', '__proto__', 'toString', 'secret-mcp-server', 'Read']) {
    const state = applyEvent(initState(), call('a', name));
    assert.equal(state.rows[0].label, 'Other');
    assert.equal(state.rows[0].station, 'other');
    assert.equal(state.counts.other, 1);
    if (['constructor', '__proto__', 'toString'].includes(name)) assert.equal(state.rows[0].tool, null, 'prototype names are never kept');
  }
});

test('completed bound does not evict running calls; counts only increase starts', () => {
  let state = applyEvent(initState(), call('keep-running'));
  for (let i = 0; i < 80; i++) {
    state = applyEvent(state, call(`done-${i}`));
    state = applyEvent(state, result(`done-${i}`));
  }
  assert.equal(state.rows.length, 61);
  assert.equal(state.rows.filter(row => row.status !== 'running').length, 60);
  assert.equal(state.rows[0].status, 'running');
  assert.equal(state.counts.files, 81);
  assert.equal(state.omitted, 20);
  state = applyEvent(state, result('keep-running'));
  assert.equal(state.rows.length, 60);
  assert.equal(state.counts.files, 81);
  assert.equal(state.omitted, 21);
  assert.equal(applyEvent(state, result('keep-running')), state);
  assert.equal(state.omitted, 21, 'ignored events do not double-count eviction');
});

test('running bound drops oldest overflow with omitted count and no fake completion', () => {
  let state = initState();
  for (let i = 0; i < 140; i++) state = applyEvent(state, call(`running-${i}`));
  assert.equal(state.rows.length, 128);
  assert.equal(state.omitted, 12);
  assert.equal(state.counts.files, 140);
  assert.equal(state.rows.every(row => row.status === 'running'), true);
  assert.equal(applyEvent(state, result('running-0')), state);
  state = applyEvent(state, result('running-139'));
  assert.equal(state.rows.at(-1).status, 'success');
  assert.equal(state.omitted, 12);
});

test('model start, assistant result, and fallback step end have distinct outcomes', () => {
  let state = applyEvent(initState(), event('step/start', {turn: 3, step: 1}));
  assert.equal(state.rows[0].id, 'model:3:1');
  assert.equal(applyEvent(state, event('step/start', {turn: 3, step: 1})), state);
  state = applyEvent(state, event('assistant/message', {turn: 3, step: 1, message: {content: []}}));
  assert.equal(state.rows[0].status, 'success');
  assert.equal(applyEvent(state, event('step/end', {turn: 3, step: 1})), state);
  state = applyEvent(state, event('step/start', {turn: 3, step: 2}));
  state = applyEvent(state, event('step/end', {turn: 3, step: 2}));
  assert.equal(state.rows[1].status, 'unknown');
  assert.equal(state.counts.model, 2);
});

test('interrupted assistant and cancelled turns never fabricate success or latest skill', () => {
  const interrupted = fold([event('step/start', {turn: 2, step: 1}), event('assistant/message', {turn: 2, step: 1, message: {}, stream: [], interrupted: true})]);
  assert.equal(interrupted.rows[0].status, 'cancelled');
  for (const kind of ['interrupted', 'cancelled', 'aborted', 'completed', 'error']) {
    const state = fold([call('a', 'skill', '{"name":"hf-ship"}'), event('step/start', {turn: 1, step: 1}), event('turn/end', {turn: 1, reason: {kind}})]);
    assert.equal(state.latestSkill, null);
    assert.equal(state.rows.every(row => row.status === (['interrupted', 'aborted'].includes(kind) ? 'cancelled' : 'unknown')), true);
  }
});

test('timestamps normalize ISO and never produce negative elapsed time', () => {
  let state = applyEvent(initState(), {...call('a'), time: '2026-11-30T00:00:00Z'});
  assert.equal(state.rows[0].start, 1795996800000);
  state = applyEvent(state, {...result('a'), time: 1});
  assert.equal(state.rows[0].end, state.rows[0].start);
});

test('malformed and irrelevant events are ignored without exceptions or allocations', () => {
  const state = initState();
  const invalid = [null, undefined, [], 3, {}, {type: 'tool/call'},
    {...call('a'), seq: NaN}, {...call('a'), time: 'not-a-date'}, {...call('a'), time: -1},
    {...call('a'), data: null}, {...call('a'), data: {}}, call('', 'read'),
    call('a', 'read', {}), call('a', 'read', '{}', {turn: -1}),
    event('tool/result', {turn: 1, step: 1, message: {isError: 'yes', toolCallId: 'a'}}),
    event('step/start', {turn: 1, step: '1'}), event('assistant/message', {turn: 1, step: 1, message: null}),
    event('turn/end', {turn: 1, reason: null})];
  for (const value of invalid) assert.equal(applyEvent(state, value), state);
  assert.equal(applyEvent(null, call('a')), null);
  const corrupt = {...initState(), rows: [null]};
  assert.equal(applyEvent(corrupt, call('a')), corrupt);
});

test('turn closure preserves completed evidence and later results cannot revive unknown calls', () => {
  let state = fold([call('done'), result('done'), call('pending'), event('turn/end', {turn: 1, reason: {kind: 'completed'}})]);
  assert.deepEqual(state.rows.map(row => row.status), ['success', 'unknown']);
  assert.equal(applyEvent(state, result('pending')), state);
  assert.equal(applyEvent(state, event('turn/end', {turn: 1, reason: {kind: 'interrupted'}})), state);
  assert.equal(state.counts.files, 2);
});

test('file detail exposes safe basename only and redacts secrets, never full paths or commands', () => {
  assert.equal(safeBasename('C:\\Users\\Private\\src\\main.tsx'), 'main.tsx');
  assert.equal(safeBasename('/home/private/.env.production'), '[redacted]');
  assert.equal(safeBasename('/home/private/.ssh/config'), '[redacted]');
  assert.equal(safeBasename('C:\\private\\secret.pem'), '[redacted]');
  for (const value of ['https://secret.test/foo.ts', 'echo TOKEN', 'foo.ts:secret', 'a\n.ts', 'a'.repeat(90) + '.ts']) assert.equal(safeBasename(value), null);
  const state = fold([call('file', 'read', JSON.stringify({file_path:'/private/account/src/main.tsx', command:'SECRET_CMD', content:'SECRET_CONTENT'}))]);
  assert.equal(state.rows[0].detail, 'main.tsx');
  assert.doesNotMatch(JSON.stringify(state), /private|account|SECRET_CMD|SECRET_CONTENT/);
});

test('user source and explicit context evidence remain distinct without content inference', () => {
  const state = fold([
    event('turn/start', {turn: 9}),
    event('user/message', {id:'user-9',role:'user',source:{kind:'user'}, content:[{type:'text',text:'Authorized actual prompt'}]}),
    event('user/message', {source:{kind:'agent-instructions', form:'instructions'}, content:[{text:'CANARY'}]}),
    event('user/message', {source:{kind:'skill-invocation', name:'private-skill'}, content:[{text:'CANARY'}]}),
    event('user/message', {source:{kind:'unknown-memory-hook'}, content:[{text:'CANARY'}]}),
    event('compaction/start', {compactionId:'compact-1',turn:9}),
    event('compaction/end', {compactionId:'compact-1',turn:9,error:'CANARY'}),
  ]);
  assert.deepEqual(state.rows.map(row=>row.station), ['you','hooks','skills','other','memory']);
  assert.equal(state.rows[0].turn, 9); assert.equal(state.rows[0].step, null);
  assert.equal(state.rows[0].preview, 'Authorized actual prompt');
  assert.ok(state.rows.slice(1).every(row=>row.preview===null));
  assert.equal(state.rows.at(-1).status,'error');
  assert.doesNotMatch(JSON.stringify(state),/CANARY|private-skill|unknown-memory-hook/);
  assert.equal(stateSchema.safeParse(state).success,true);
});

test('real user text-block preview is sanitized, redacted and bounded without retaining other content', () => {
  const data={id:'u-1',role:'user',source:{kind:'user'},content:[
    {type:'text',text:'Please inspect auth\u0000\u202e\r\npassword="two words secret" token=abcd access_token: access-secret api-key: api-secret Bearer bearer-secret sk-abcdefghijk'},
    {type:'image',text:'IMAGE_PRIVATE',source:{url:'PRIVATE_URL'}},
    {type:'reasoning',text:'REASONING_PRIVATE'},
    {type:'text',text:'second text block'},
  ]};
  const state=fold([event('user/message',data)]);
  const preview=state.rows[0].preview;
  assert.match(preview,/Please inspect auth\n/); assert.match(preview,/second text block/);
  assert.doesNotMatch(preview,/two words secret|abcd|access-secret|api-secret|bearer-secret|sk-abcdefghijk|PRIVATE|[\u0000\u202e]/);
  assert.match(preview,/\[redacted\]/);
  assert.deepEqual(data.content[0].text.includes('bearer-secret'),true,'input remains unchanged');
  const long=fold([event('user/message',{source:{kind:'user'},content:[{type:'text',text:'x'.repeat(590)+' token='+ 'S'.repeat(900)}]})]).rows[0].preview;
  assert.ok(long.length<=600);assert.ok(long.endsWith('…'));assert.doesNotMatch(long,/SSSS/);
});
test('preview accepts only canonical text blocks and never synthetic user-role context', () => {
  for(const content of [null, 'raw string not ContentBlock[]', [{text:'MALFORMED'}], [{type:'text',text:123}], [{type:'image',text:'PRIVATE'}], [null,42]]){
    const state=fold([event('user/message',{source:{kind:'user'},content})]);
    assert.equal(state.rows[0].preview,null);
  }
  for(const kind of ['agent-instructions','runtime-context','compact-checkpoint','skill-invocation','unknown']){
    const state=fold([event('user/message',{role:'user',source:{kind},content:[{type:'text',text:'SYNTHETIC_PRIVATE'}]})]);
    assert.equal(state.rows[0].preview,null);assert.doesNotMatch(JSON.stringify(state),/SYNTHETIC_PRIVATE/);
  }
  const state=fold([call('a','read'),result('a'),event('step/start',{turn:1,step:1}),event('assistant/message',{turn:1,step:1,message:{content:[{type:'text',text:'ASSISTANT_PRIVATE'}]},stream:[]})]);
  assert.ok(state.rows.every(row=>row.preview===null));
  assert.doesNotMatch(JSON.stringify(state),/ASSISTANT_PRIVATE/);
  assert.equal(stateSchema.safeParse({...state,rows:[{...state.rows[0],preview:'x'.repeat(601)}]}).success,false);
});

test('request retry attempts use recorded retry identity and finish records, not header frequency', () => {
  const initial = event('step/start',{turn:2,step:1});
  const failed = event('assistant/attempt',{turn:2,step:1,stream:[{type:'chunk',time:1000,chunk:{type:'finish',reason:{kind:'error',failure:{message:'PRIVATE'}}}}]});
  const scheduled = event('llm/retry',{turn:2,step:1,retryId:'r1',retry:1,delayMs:500,provider:'p',failure:{message:'PRIVATE'},mode:'normal',maxRetries:3});
  const started = event('llm/retry-started',{turn:2,step:1,retryId:'r1',retry:1});
  const ended = event('assistant/message',{turn:2,step:1,message:{source:{kind:'model',model:'model-a',provider:'provider-a',replayState:'PRIVATE'},content:[]},stream:[]});
  const state=fold([initial,failed,scheduled,started,ended]);
  assert.deepEqual(state.rows.map(row=>[row.kind,row.status,row.detail]),[['model','error','Request attempt 1'],['retry','success','Retry 1'],['model','success','Request attempt 2']]);
  assert.equal(state.rows[0].endSeq,failed.seq); assert.equal(state.rows[2].seq,started.seq);
  assert.deepEqual(state.model,{name:'model-a',provider:'provider-a'});
  assert.deepEqual(state.edges.map(row=>row.label),['retry','retry']);
  assert.doesNotMatch(JSON.stringify(state),/PRIVATE/);
  assert.equal(stateSchema.safeParse(state).success,true);
});

test('retryId reuse and route-specific retry counters preserve universal attempt ordinals', () => {
  const events=[event('step/start',{turn:2,step:3})];
  for(const [id,retry] of [['chain',1],['chain',2],['other-route',1]]){
    events.push(event('assistant/attempt',{turn:2,step:3,stream:[{type:'chunk',time:1000,chunk:{type:'finish',reason:{kind:'error'}}}]}));
    events.push(event('llm/retry',{turn:2,step:3,retryId:id,retry,delayMs:1}));
    events.push(event('llm/retry-started',{turn:2,step:3,retryId:id,retry}));
  }
  const state=fold(events);
  assert.deepEqual(state.rows.filter(r=>r.kind==='model').map(r=>r.detail),['Request attempt 1','Request attempt 2','Request attempt 3','Request attempt 4']);
  assert.equal(state.cursor.attempt,4);
  assert.equal(new Set(state.rows.map(r=>r.id)).size,state.rows.length);
});

test('manual compaction preserves missing turn and source form alone never invents memory', () => {
  const state=fold([event('turn/start',{turn:8}),event('compaction/start',{compactionId:'manual',turn:null}),event('user/message',{source:{kind:'unknown',form:'recall'},content:[]})]);
  assert.equal(state.rows[0].turn,null); assert.equal(state.rows[0].step,null);
  assert.equal(state.rows[1].station,'other');
});

test('edges retain parallel dispatch/result pairing and label chronological request order honestly', () => {
  const state=fold([event('step/start',{turn:1,step:1}),event('assistant/message',{turn:1,step:1,message:{},stream:[]}),call('a','read'),call('b','pwsh'),result('b'),result('a'),event('step/end',{turn:1,step:1}),event('step/start',{turn:1,step:2})]);
  const [model,a,b,next]=state.rows;
  assert.deepEqual(state.edges.filter(e=>e.label==='dispatch').map(e=>[e.from,e.to]),[[model.id,a.id],[model.id,b.id]]);
  assert.deepEqual(state.edges.filter(e=>e.label==='result').map(e=>[e.from,e.to]),[[b.id,model.id],[a.id,model.id]]);
  assert.equal(state.edges.some(e=>e.from===a.id&&e.to===b.id),false,'parallel tools never acquire fake causal edge');
  assert.equal(state.edges.at(-1).label,'next-request'); assert.equal(state.edges.at(-1).to,next.id);
  assert.equal(state.edges.every(e=>Number.isInteger(e.seq)&&Number.isFinite(e.time)),true);
});

test('model metadata strips controls and bounds length; mismatched result and turn closure cannot settle other work', () => {
  let state=fold([event('request/context',{provider:'p\u0000route',model:'m'.repeat(100)}),call('a','read'),call('b','read','{}',{turn:2,step:1})]);
  assert.equal(state.model.provider,'proute'); assert.equal(state.model.name.length,80);
  assert.equal(applyEvent(state,result('a',false,{turn:2})),state);
  state=applyEvent(state,event('turn/end',{turn:1,reason:{kind:'aborted'}}));
  assert.deepEqual(state.rows.map(r=>r.status),['cancelled','running']);
});

test('edge retention is bounded and all endpoints refer to retained rows', () => {
  let state=fold([event('step/start',{turn:1,step:1}),event('assistant/message',{turn:1,step:1,message:{}})]);
  for(let i=0;i<150;i++){state=applyEvent(state,call(`edge-${i}`));state=applyEvent(state,result(`edge-${i}`));}
  assert.ok(state.edges.length<=120);
  const ids=new Set(state.rows.map(r=>r.id));
  assert.equal(state.edges.every(e=>ids.has(e.from)&&ids.has(e.to)),true);
  assert.equal(stateSchema.safeParse(state).success,true);
});

test('frozen valid state and event are supported', () => {
  const state = initState();
  Object.freeze(state.rows); Object.freeze(state.counts); Object.freeze(state);
  const input = call('a'); Object.freeze(input.data); Object.freeze(input);
  const next = applyEvent(state, input);
  assert.notEqual(next, state);
  assert.equal(state.rows.length, 0);
  assert.equal(next.rows.length, 1);
});

test('each tool keeps a short log of its latest calls after the rows roll off', () => {
  let state = initState();
  for (let i = 0; i < 20; i++) {
    state = applyEvent(state, call('w' + i, 'write', JSON.stringify({file_path: `src/f${i}.ts`})));
    state = applyEvent(state, result('w' + i, i === 19));
  }
  for (let i = 0; i < 80; i++) { state = applyEvent(state, call('r' + i)); state = applyEvent(state, result('r' + i)); }
  assert.equal(state.rows.filter(row => row.tool === 'write').length, 0, 'the write rows rolled off');
  const log = state.tools.write.log;
  assert.equal(state.tools.write.calls, 20);
  assert.equal(log.length, 15);
  assert.equal(log.at(-1).detail, 'f19.ts');
  assert.equal(log.at(-1).status, 'error');
  assert.ok(log.every(item => item.end !== null));
  assert.equal(JSON.stringify(log).includes('src/'), false, 'only the safe basename is kept');
  assert.ok(stateSchema.safeParse(state).success);
});
