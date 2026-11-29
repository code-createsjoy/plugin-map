// DSH metadata -> lot-map Board. No raw session payloads reach the renderer.
export function boardFrom(state, pressure) {
  const stationOf = key => key === 'network' ? 'web' : key;
  const known = new Set(['you','model','memory','files','shell','web','browser','agents','skills','hooks']);
  const rows = state?.rows ?? [];
  const latestHuman = rows.filter(row => row.kind === 'user').at(-1)?.seq ?? -1;
  const faults = {};
  const entries = rows.filter(row => known.has(stationOf(row.station)) && ['running','success','error'].includes(row.status)).map(row => {
    const station = stationOf(row.station);
    if (row.status === 'error' && row.seq > latestHuman) faults[station] = (faults[station] ?? 0) + 1;
    return {
      id: row.id, station, label: row.detail ? `${row.label} · ${row.detail}` : row.label,
      from: row.kind === 'user' || row.kind === 'context' ? 'inbound' : 'core',
      startedAt: row.start, ...(row.end === null ? {} : { endedAt: row.end }),
      status: row.status === 'running' ? 'run' : row.status === 'success' ? 'ok' : row.status === 'error' ? 'err' : 'block',
    };
  });
  const counts = Object.fromEntries(Object.entries(state?.counts ?? {}).filter(([key])=>known.has(stationOf(key))).map(([key,value])=>[stationOf(key),value]));
  const used = pressure?.projectedTokens ?? pressure?.pressureTokens;
  const capacity = pressure?.contextWindow;
  const context = Number.isFinite(used) && Number.isFinite(capacity) && capacity > 0 ? Math.max(0,used/capacity*100) : undefined;
  return { entries, counts, faults, ...(state?.model?.name ? {model:[...state.model.name].slice(0,18).join('')+(state.model.name.length>18?'…':'')} : {}), ...(context === undefined ? {} : {context}) };
}

// Rebase metadata timestamps for display only when an actually new committed row/result arrives.
// Hydrated history retains its real age and does not replay on open/session switch.
export function presentationBoard(board, previous, now, visible) {
  const times = new Map(previous?.times ?? []);
  const baseline = !previous || !previous.visible || !visible;
  const before = new Map(previous?.board?.entries.map(entry=>[entry.id,entry]) ?? []);
  const entries = board.entries.map(entry=>{
    const old = before.get(entry.id);
    let time = times.get(entry.id);
    if (baseline) time={...time,silentStart:true,silentEnd:entry.endedAt!==undefined};
    if (!baseline && !old && Math.abs(now-entry.startedAt)<5000) time={start:now,...(entry.endedAt===undefined?{}:{end:now})};
    if (!baseline && old && old.endedAt===undefined && entry.endedAt!==undefined && Math.abs(now-entry.endedAt)<5000) time={...time,end:now,silentEnd:false};
    if(time)times.set(entry.id,time);
    return {...entry,silentStart:time?.silentStart??false,silentEnd:time?.silentEnd??false,startedAt:time?.start??entry.startedAt,...(entry.endedAt===undefined?{}:{endedAt:time?.end??entry.endedAt})};
  });
  const ids=new Set(board.entries.map(entry=>entry.id));
  for(const id of times.keys())if(!ids.has(id))times.delete(id);
  return {display:{...board,entries},previous:{board,times,visible}};
}
