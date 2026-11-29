// Reviewed local adaptations to the pinned upstream renderer; vendor source remains unchanged.
module.exports=function liveFocus(source){
  source=source.replace('export const TRAIL_HOLD_MS = 40_000','export const TRAIL_HOLD_MS = 3_000').replace('export const TRAIL_FADE_MS = 20_000','export const TRAIL_FADE_MS = 2_000');
  const anchor='  for (const e of beams) {';
  if(!source.includes(anchor))throw Error('Upstream beam anchor changed');
  source=source.replace(anchor,`
  // Ambient waiting loop, not a new tool call: at most one lane per running station.
  if (!isStill) {
    const active = recent.filter(e => e.status === 'run');
    const ids = new Set();
    for (const e of active) {
      if (ids.has(e.station)) continue;
      ids.add(e.station);
      const [a,b] = ends(e);
      const path = 'M'+n1(a.x)+' '+n1(a.y)+'L'+n1(b.x)+' '+n1(b.y);
      const color = tone(e)[0];
      const phase = clock(-(now-e.startedAt));
      body += '<g data-waiting="'+e.station+'">' +
        '<path d="'+path+'" fill="none" stroke="'+color+'" stroke-width="1.6" opacity=".24"/>';
      for(let tail=2;tail>=0;tail--){
        const begin=clock(-(now-e.startedAt)+tail*70);
        body += '<circle r="'+n1(3.4-tail*.7)+'" fill="'+color+'" opacity="0">' +
          '<animateMotion path="'+path+'" begin="'+begin+'" dur="2.6s" repeatCount="indefinite"/>' +
          '<animate attributeName="opacity" values="0;'+n1(.8-tail*.22)+';'+n1(.8-tail*.22)+';0;0" keyTimes="0;.12;.65;.85;1" begin="'+begin+'" dur="2.6s" repeatCount="indefinite"/></circle>';
      }
      body += '</g>';
    }
  }
`+anchor);
  // Route retains active branches; completed route legs hold 3s then fade 2s.
  source=source.replace('body += trail(board.entries.slice(-SHOWN), now, c, isStill, shift)',`body += trail(board.entries.slice(-SHOWN).map(e => ({...e, startedAt:e.status==='run'?now:(e.endedAt??e.startedAt)})), now, c, isStill, shift)`);
  // Stable event groups prevent one pulse being morphed into another call's pulse.
  source=source.replace('for (const e of flights) {', 'for (const e of flights) { body += `<g data-key="flight:${escapeXml(e.id)}">`;');
  source=source.replace('  for (const e of returns) {', '  for (const e of returns) { body += `<g data-key="return:${escapeXml(e.id)}">`;');
  source=source.replace('  }\n  for (const e of returns)', '    body += `</g>`;\n  }\n  for (const e of returns)');
  source=source.replace("  }\n\n  body += drawn.map(d => d.over).join('')", "    body += `</g>`;\n  }\n\n  body += drawn.map(d => d.over).join('')");
  return source;
};
