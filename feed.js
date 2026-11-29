// foldRows ported verbatim (types removed) from alexeyw/lot-map v0.14.2,
// commit 0e831203adf3d3c9625d8e76d070ca077755ccd3, hooks/feed.ts.
// Copyright (c) 2026 Aleksei Volodin. MIT; see vendor/lot-map/LICENSE.
const rowOf = (e, took) => ({ entry: e, times: 1, tookMs: took, ...(e.tokens !== undefined ? { tokens: e.tokens, ...(e.shared ? { isShared: true } : {}) } : {}) });
function fold(row, e, took) {
  row.times++;
  row.tookMs += took;
  if (e.tokens === undefined && row.tokens === undefined) return;
  if (e.tokens === undefined || row.tokens === undefined || e.shared) row.isShared = true;
  row.tokens = (row.tokens ?? 0) + (e.tokens ?? 0);
}
const isPlain = e => e.status === 'ok' && e.mark === undefined;
export const LIST_ROWS = 16;
export function foldRows(entries, max = LIST_ROWS, apart = false) {
  const rows = [];
  const running = [];
  let isCut = false;
  const held = Math.max(1, Math.floor(max / 2));
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i];
    if (e === undefined) continue;
    const took = e.endedAt === undefined ? 0 : Math.max(0, e.endedAt - e.startedAt);
    const last = rows[rows.length - 1];
    if (!isCut && last !== undefined && isPlain(e) && isPlain(last.entry) && last.entry.station === e.station && last.entry.from === e.from && (!apart || last.entry.agentId === e.agentId)) {
      fold(last, e, took);
      continue;
    }
    if (rows.length >= max) {
      isCut = true;
      if (e.status !== 'run') continue;
      const oldest = running[running.length - 1];
      if (running.length < held || oldest === undefined) running.push({ ...rowOf(e, took), isHeld: true });
      else oldest.times++;
      continue;
    }
    rows.push(rowOf(e, took));
  }
  return running.length === 0 ? rows : [...rows.slice(0, max - running.length), ...running];
}

// Native DSH display adaptation. No historical model identity is inferred from current route.
export function feedEntries(rows, currentModel, stepLabel='step', translate=value=>value) {
  const status = {running:'run',success:'ok',error:'err',cancelled:'cancelled',unknown:'unknown'};
  const activeModel = rows.filter(row=>row.station==='model'&&row.status==='running').at(-1)?.id;
  return rows.map(row=>({
    id:row.id, station:row.station,
    label:row.station==='model'
      ? `${row.id===activeModel&&currentModel ? shortFeedModel(currentModel)+' · ' : ''}${row.action?translate(row.action):(row.detail??row.label)} · ${stepLabel} ${row.step??'—'}`
      : row.preview ? row.preview : `${translate(row.action??row.label)}${row.detail?' · '+row.detail:''}`,
    detail:row.detail??null,preview:row.preview??null,action:row.action?translate(row.action):null,operation:translate(row.label),turn:row.turn??null,step:row.step??null,
    from:row.kind==='user'||row.kind==='context'?'inbound':'core',
    status:status[row.status]??'unknown',startedAt:row.start,
    ...(row.end===null||row.end===undefined?{}:{endedAt:row.end}),
    // Model attempts/context boundaries must not disappear into neighbouring success rows.
    ...(row.kind==='model'||row.kind==='retry'||row.kind==='context'||row.kind==='user'?{mark:'boundary'}:{}),
    noDuration:row.kind==='context'||row.kind==='user',
  }));
}
export function foldedDetails(entries, row) {
  if(row.isHeld)return [row.entry]; // held overflow can span stations; do not invent members
  const index=entries.findIndex(entry=>entry.id===row.entry.id);
  if(index<0)return [row.entry];
  const result=[row.entry];
  for(let i=index-1;i>=0&&result.length<row.times;i--){const entry=entries[i];if(entry.status!=='ok'||entry.mark!==undefined||entry.station!==row.entry.station||entry.from!==row.entry.from)break;result.push(entry);}
  return result;
}
export function shortFeedModel(name) {
  const clean=String(name).replace(/[\u0000-\u001f\u007f]/g,'');
  const match=/claude-([a-z]+)-(\d+)(?:-(\d+))?/.exec(clean);
  const text=match?`${match[1]} ${match[2]}${match[3]?'.'+match[3]:''}`:clean;
  return [...text].length>24?[...text].slice(0,23).join('')+'…':text;
}
export function feedTime(row, runningLabel='running') {
  if(row.entry.noDuration)return '—';
  if(row.entry.status==='run')return runningLabel;
  if(row.entry.endedAt===undefined)return '—';
  return row.tookMs<1000?`${Math.round(row.tookMs)} ms`:`${(row.tookMs/1000).toFixed(1)} s`;
}
export function nowLine(entries, model, context, stationName, idle, more) {
  const running=entries.filter(entry=>entry.status==='run');
  const top=running.at(-1);
  return {
    what:top?`${stationName(top.station)}: ${top.label}${running.length>1?more(running.length-1):''}`:idle,
    meter:[Number.isFinite(context)?`≈${Math.round(context)}%`:'',top?.station==='model'?'':model?shortFeedModel(model):''].filter(Boolean).join(' · '),
  };
}
