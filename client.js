// Native DSH adapter for lot-map v0.14.2. Upstream MIT notice: vendor/lot-map/LICENSE.
window.__ModuleLoader__.load({id:'@local/harness-map',factory(require){
  const React=require('react'),h=React.createElement;
  const NS='harnessMap',ID='@local/harness-map',KIND='harness-map';
  // GENERATED from lot-map v0.14.2 0e831203adf3d3c9625d8e76d070ca077755ccd3 (MIT).
// Copyright (c) 2026 Aleksei Volodin. See vendor/lot-map/LICENSE.
// Adaptation: TypeScript/import/export removal; factory isolation; exact classify helpers only.
function createLotRenderer() {
function shortModel(model) {
  const m = /claude-([a-z]+)-(\d+)(?:-(\d+))?/.exec(model);
  return m === null ? model : `${m[1]} ${m[2]}${m[3] !== undefined ? `.${m[3]}` : ''}`;
}
function formatTokens(tokens) {
  const n = Math.max(0, Math.round(tokens));
  if (n < 1000) return String(n);
  const k = Math.round(n / 1000);
  return k < 1000 ? `${k}k` : `${Math.round(n / 1_000_000)}M`;
}

// The map's colors: the dark and the light palette, the rules that turn one into the other, and the names a person writes for them.

                
                
                
              
               
              
             
             
                
             
             
             
                
                                                                                                                                                 
               
 

const DARK          = {
  ground: '#0a0c11',
  raised: '#12151c',
  line: '#272c36',
  spoke: '#1a1e27',
  bone: '#ebe6dc',
  ash: '#9ba1ab',
  dim: '#6b7280',
  accent: '#e1ac6e',
  hot: '#f0c595',
  red: '#e8654f',
  mem: '#62c7ba',
  memHot: '#a5e6dc',
  // One step away from `bone`, so that the light rules can give the route a color of its own.
  trail: '#ebe6dd',
}

const LIGHT          = {
  ground: '#f5f2ea',
  raised: '#ffffff',
  line: '#cfc9bc',
  spoke: '#e3ded2',
  bone: '#1f2228',
  ash: '#5f6570',
  dim: '#8b909a',
  accent: '#b8762a',
  hot: '#8f560f',
  red: '#c5402b',
  mem: '#1c8c81',
  memHot: '#136a62',
  trail: '#9c978b',
}

/**
 * For `auto`: the drawing is made in the dark palette, and these rules repaint it where the surface around it is light.
 * Every color on the map is one of the palette's, written as a plain attribute, so a rule per color reaches all of it;
 * a surface that drops the rules shows the dark map, whole.
 */
const lightRules = (own                   = {})         =>
  `<style>@media (prefers-color-scheme: light){${(Object.keys(DARK)                     )
    // A color the person set stays as it is, and so does anything that shares its value with one.
    .filter(k => own[k] === undefined && !Object.values(own).includes(DARK[k]))
    .map(k => `[fill="${DARK[k]}"]{fill:${LIGHT[k]}}[stroke="${DARK[k]}"]{stroke:${LIGHT[k]}}`)
    .join('')}}</style>`

/** The names a person writes for the places of the palette. */
const COLOR_NAMES                                = {
  background: 'ground',
  node: 'raised',
  line: 'line',
  spoke: 'spoke',
  text: 'bone',
  label: 'ash',
  faint: 'dim',
  accent: 'accent',
  active: 'hot',
  error: 'red',
  memory: 'mem',
  memoryActive: 'memHot',
  route: 'trail',
}

// What the map is made of and what the person set: the stations, and the mod's options made ready to use.
// Nothing here touches the engine.

// ---- stations ---------------------------------------------------------------------------------

const STATIONS                                    = [
  { id: 'you', icon: `${ring(0, -3.6, 3.4)}M-6.5 8c0-4 3-6.2 6.5-6.2s6.5 2.2 6.5 6.2` },
  { id: 'model', icon: 'M-5 -5h10v10h-10zM-2 -8.5v3.5M2 -8.5v3.5M-2 5v3.5M2 5v3.5M-8.5 -2h3.5M-8.5 2h3.5M5 -2h3.5M5 2h3.5' },
  { id: 'memory', icon: `M-5 4.5L0 -5L6 3.5M-5 4.5L6 3.5${ring(-5, 4.5, 2.1)}${ring(0, -5, 2.1)}${ring(6, 3.5, 2.1)}` },
  { id: 'files', icon: 'M-5.5 -8h7.5l3.5 3.5v12.5h-11zM2 -8v3.5h3.5' },
  { id: 'shell', icon: 'M-7.5 -5l5 5l-5 5M0 6h7.5' },
  { id: 'web', icon: `${ring(0, 0, 7.8)}M-7.8 0h15.6M0 -7.8c-4.2 4.2 -4.2 11.4 0 15.6M0 -7.8c4.2 4.2 4.2 11.4 0 15.6` },
  { id: 'browser', icon: 'M-8.5 -6.5h17v13h-17zM-8.5 -2.8h17M-6.3 -4.7h.1M-3.8 -4.7h.1' },
  { id: 'agents', icon: `M0 -4v3.5M0 -.5L-6 4M0 -.5L6 4${ring(0, -6, 2.1)}${ring(-6.5, 5.5, 2.1)}${ring(6.5, 5.5, 2.1)}` },
  { id: 'skills', icon: 'M1.5 -8.5L-5.5 1h4.5l-1.5 7.5l7.5 -9.8h-4.5z' },
  { id: 'hooks', icon: `M2.5 -5.5v8a4.2 4.2 0 1 1 -8.4 0v-1.5${ring(2.5, -7.3, 1.8)}` },
]

function ring(x        , y        , r        )         {
  return `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`
}


// How the board is drawn: one SVG, the agent in the centre and a station for each kind of work.
// Nothing here touches the engine.

const W = 460
const H = 430
/** Height over width of the drawing, for a surface that sizes it itself. */
const MAP_ASPECT = H / W
const CX = 230
const CY = 212
const RX = 176
const RY = 164
const NODE = 22
const CORE = 40
/** Where spokes and pulses meet the core: outside the context ring. */
const HUB = CORE + 8

const FONT = 'font-family="SF Mono, ui-monospace, Menlo, monospace"'

// The braille map keeps these times too, so that the two drawings of one board light and fade together.
const PULSE_MS = 800
const RIPPLE_MS = 450
const GLOW_MS = 3200
const ALARM_MS = 6000
const SWITCH_MS = 8000
const DONE_MS = 1100
const TRAIL_STOPS = 7
/** A leg of the route stays for a while after it was drawn, then fades: the route shows where the work is going, and the spokes keep where it went. */
const TRAIL_HOLD_MS = 3_000
const TRAIL_FADE_MS = 2_000

                                     

/** The angle of place `i` on a ring turned `shift` places. */
const turn = (i        , shift        )         => ((i + shift) * 2 * Math.PI) / STATIONS.length
const at = (a        , f = 1)        => ({ x: CX + RX * f * Math.sin(a), y: CY - RY * f * Math.cos(a) })
const place = (i        , shift        )        => at(turn(i, shift))
const indexOf = (id           )         => STATIONS.findIndex(s => s.id === id)

const n1 = (v        )         => (Math.round(v * 10) / 10).toString()
/** A moment on the drawing's own clock, which starts at zero each time it is drawn; a past moment is negative. */
const clock = (ms        )         => `${(ms / 1000).toFixed(3)}s`

/** Where a straight line from `from` to `to` meets the circle of radius `r` around `from`. */
function edge(from       , to       , r        )        {
  const d = Math.hypot(to.x - from.x, to.y - from.y) || 1
  return { x: from.x + ((to.x - from.x) * r) / d, y: from.y + ((to.y - from.y) * r) / d }
}

/** The same line moved sideways, so that several pulses on one spoke fly side by side. */
function aside(a       , b       , off        )                 {
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1
  const dx = (-(b.y - a.y) * off) / d
  const dy = ((b.x - a.x) * off) / d
  return [{ x: a.x + dx, y: a.y + dy }, { x: b.x + dx, y: b.y + dy }]
}

/** A pulse with a short tail behind it. A hollow one is a signal nobody asked for. */
function pulse(a       , b       , color        , age        , radius        , isHollow = false)         {
  // A negative begin carries on where the last drawing left off, so a redraw never restarts a flight.
  const path = `M${n1(a.x)} ${n1(a.y)}L${n1(b.x)} ${n1(b.y)}`
  let out = ''
  for (let k = isHollow ? 0 : 2; k >= 0; k--) {
    const timing = `begin="${clock(k * 45 - age)}" dur="${clock(PULSE_MS)}" fill="freeze"`
    const peak = n1(1 - 0.36 * k)
    const paint = isHollow ? `fill="none" stroke="${color}" stroke-width="1.4"` : `fill="${color}"`
    out +=
      `<circle r="${n1(radius * (1 - 0.27 * k))}" ${paint} opacity="0">` +
      `<animateMotion path="${path}" ${timing}/>` +
      `<animate attributeName="opacity" values="${peak};${peak};0" keyTimes="0;.82;1" ${timing}/>` +
      `</circle>`
  }
  return out
}

/** A ring that spreads from where a pulse lands, at the moment it lands. */
function ripple(p       , r        , color        , age        )         {
  const timing = `begin="${clock(PULSE_MS - age)}" dur="${clock(RIPPLE_MS)}" fill="freeze"`
  return (
    `<circle cx="${n1(p.x)}" cy="${n1(p.y)}" r="${r}" fill="none" stroke="${color}" stroke-width="1.2" opacity="0">` +
    `<animate attributeName="r" values="${r};${r + 11}" ${timing}/>` +
    `<animate attributeName="opacity" values=".7;0" ${timing}/></circle>`
  )
}

function beam(a       , b       , color        , age        , isDashed         )         {
  return (
    `<line x1="${n1(a.x)}" y1="${n1(a.y)}" x2="${n1(b.x)}" y2="${n1(b.y)}" stroke="${color}" stroke-width="1.4"${isDashed ? ' stroke-dasharray="3 4"' : ''} opacity="0">` +
    `<animate attributeName="opacity" values=".75;0" begin="${clock(-age)}" dur="${clock(GLOW_MS / 2)}" fill="freeze"/></line>`
  )
}

/** How far from the core a leg bends, by how many stations apart its ends are: far enough in to clear the labels under the nodes, far enough out to clear the core. */
const BEND = [0.5, 0.5, 0.4, 0.45, 0.55, 0.75]

/** The way from one station to another: a curve through the room between the core and the ring. */
function leg(i        , j        , shift        )                               {
  const n = STATIONS.length
  let steps = (((j - i) % n) + n) % n
  if (steps > n / 2) steps -= n
  const bend = at(turn(i + steps / 2, shift), BEND[Math.abs(steps)] ?? 0.5)
  const a = edge(place(i, shift), bend, NODE + 4)
  const b = edge(place(j, shift), bend, NODE + 4)
  return { path: `M${n1(a.x)} ${n1(a.y)}Q${n1(bend.x)} ${n1(bend.y)} ${n1(b.x)} ${n1(b.y)}`, end: b }
}

/** The stations the main loop went through, oldest first, a station visited twice in a row counted once. */
function routeOf(entries                  , max = TRAIL_STOPS)                                       {
  const stops                                       = []
  for (const e of entries) {
    if (e.from === 'agents' || e.station === 'model') continue
    const last = stops[stops.length - 1]
    if (last !== undefined && last.station === e.station) last.at = e.startedAt
    else stops.push({ station: e.station, at: e.startedAt })
  }
  return stops.slice(-max)
}

function trail(entries                  , now        , c         , isStill         , shift        )         {
  const stops = routeOf(entries)
  let out = ''
  for (let k = 1; k < stops.length; k++) {
    const from = stops[k - 1]
    const to = stops[k]
    if (from === undefined || to === undefined) continue
    const { path, end } = leg(indexOf(from.station), indexOf(to.station), shift)
    const isHead = k === stops.length - 1
    const age = now - to.at
    if (age >= TRAIL_HOLD_MS + TRAIL_FADE_MS) continue
    const opacity = n1(0.12 + (0.5 * k) / (stops.length - 1))
    // The fading is written into the drawing, so a leg goes out on time even when nothing redraws the map.
    const fade = `<animate attributeName="opacity" values="${opacity};0" begin="${clock(TRAIL_HOLD_MS - age)}" dur="${clock(TRAIL_FADE_MS)}" fill="freeze"/>`
    // The newest leg draws itself; the rest are already there.
    const drawing = isHead && !isStill
      ? ` pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"><animate attributeName="stroke-dashoffset" values="1;0" begin="${clock(to.at - now)}" dur=".5s" fill="freeze"/>`
      : '>'
    out += `<path d="${path}" fill="none" stroke="${c.trail}" stroke-width="${isHead ? 1.5 : 1.1}" stroke-linecap="round" opacity="${opacity}"${drawing}${fade}</path>`
    if (isHead) {
      out +=
        `<circle cx="${n1(end.x)}" cy="${n1(end.y)}" r="2.4" fill="${c.trail}" opacity="${isStill ? '.85' : '0'}">` +
        (isStill ? '' : `<animate attributeName="opacity" values="0;.85" begin="${clock(to.at - now + 400)}" dur=".15s" fill="freeze"/>`) +
        `<animate attributeName="opacity" values=".85;0" begin="${clock(TRAIL_HOLD_MS - age)}" dur="${clock(TRAIL_FADE_MS)}" fill="freeze"/></circle>`
    }
  }
  return out
}

/** How many of the last calls a drawing looks at. */
const SHOWN = 40

/**
 * The calls a drawing looks at: the last ones, and with them every call still running, however long ago it began.
 * A background task outlives many calls, and its station is at work until it ends, as its row says.
 */
const shownOf = (entries                  )                   => {
  const from = entries.length - SHOWN
  return from <= 0 ? entries : entries.filter((e, i) => i >= from || e.status === 'run')
}

              
                           
              
             
            
                            
                  
               
                                                                                                   
                                   
 

function station(s                           , i        , { entries, board, now, c, names, isStill, shift, spent }       )                                  {
  const p = place(i, shift)
  const x = n1(p.x)
  const y = n1(p.y)
  const count = board.counts[s.id] ?? 0
  const own = entries.filter(e => e.station === s.id)
  const running = own.filter(e => e.status === 'run')
  const latest = own.length > 0 ? own[own.length - 1] : undefined
  const since = latest === undefined ? Infinity : now - (latest.endedAt ?? latest.startedAt)
  const alarm = own.filter(e => e.status === 'block' || e.status === 'err').pop()
  const alarmAge = alarm === undefined ? Infinity : now - (alarm.endedAt ?? alarm.startedAt)
  const isAlarm = alarmAge < ALARM_MS
  const isLit = running.length > 0 || since < GLOW_MS
  const [main, hot] = s.id === 'memory' ? [c.mem, c.memHot] : [c.accent, c.hot]
  const color = isAlarm ? c.red : main
  const fade = isAlarm ? alarmAge : since
  const span = isAlarm ? ALARM_MS : GLOW_MS

  let under = ''
  if (isLit || isAlarm) {
    under +=
      running.length > 0 && !isAlarm
        ? `<circle cx="${x}" cy="${y}" r="${NODE + 10}" fill="${color}" opacity=".16"/>`
        : `<circle cx="${x}" cy="${y}" r="${NODE + 10}" fill="${color}" opacity="0">` +
          `<animate attributeName="opacity" values=".3;0" begin="${clock(-fade)}" dur="${clock(span)}" fill="freeze"/></circle>`
  }
  if (running.length > 0) {
    const elapsed = now - Math.min(...running.map(e => e.startedAt))
    const beat = `begin="${clock(-(elapsed % 1400))}" dur="1.4s" repeatCount="indefinite"`
    // The beat is a ring that spreads: with reduced motion the steady halo and the clock hands say the same.
    if (!isStill) {
      under +=
        `<circle cx="${x}" cy="${y}" r="${NODE}" fill="none" stroke="${color}" stroke-width="1.3">` +
        `<animate attributeName="r" values="${NODE};${NODE + 15}" ${beat}/>` +
        `<animate attributeName="opacity" values=".9;0" ${beat}/></circle>`
    }
    // Two hands of a clock around the node: the inner one goes round in a minute, the outer one in ten.
    const hand = (r        , width        , lapMs        , isOnce         )         =>
      `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${hot}" stroke-width="${width}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" transform="rotate(-90 ${x} ${y})">` +
      `<animate attributeName="stroke-dashoffset" values="1;0" begin="${clock(-(isOnce ? Math.min(elapsed, lapMs) : elapsed % lapMs))}" dur="${clock(lapMs)}" ${isOnce ? 'fill="freeze"' : 'repeatCount="indefinite"'}/></circle>`
    under += hand(NODE + 4, 2.2, 60_000, false) + hand(NODE + 8, 1.2, 600_000, true)
  }

  // A lit node wears a ring of its color while something runs; afterwards the ring fades back to the resting line.
  const lit = `<circle cx="${x}" cy="${y}" r="${NODE}" fill="none" stroke="${color}" stroke-width="1.2"`
  const cooling =
    running.length > 0
      ? `${lit}/>`
      : isLit || isAlarm
        ? `${lit} opacity="0"><animate attributeName="opacity" values="1;0" begin="${clock(-fade)}" dur="${clock(span)}" fill="freeze"/></circle>`
        : ''
  const glyphColor = isAlarm ? c.red : isLit ? hot : s.id === 'memory' && count > 0 ? main : c.ash
  // The words stand on a rim of the ground's own color, so a line that passes behind them never strikes them through.
  const rim = `paint-order="stroke" stroke="${c.ground}" stroke-width="3.5" stroke-linejoin="round"`
  let over =
    `<circle cx="${x}" cy="${y}" r="${NODE}" fill="${c.raised}" stroke="${c.line}" stroke-width="1.2"/>${cooling}` +
    `<path transform="translate(${x} ${y})" d="${s.icon}" fill="none" stroke="${glyphColor}" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<text x="${x}" y="${n1(p.y + NODE + 15)}" text-anchor="middle" ${FONT} font-size="11.5" ${rim} fill="${isLit || isAlarm ? c.bone : c.ash}">${names[s.id]}</text>`

  if (count > 0) {
    // Memory keeps two counts: what was asked for, and what a hook brought down unasked.
    const pushed = s.id === 'memory' ? Math.min(count, board.pushed ?? 0) : 0
    const asked = count - pushed
    const figures =
      pushed === 0 ? String(count) : `${asked > 0 ? `${asked} ` : ''}<tspan fill="${main}">↓${pushed}</tspan>`
    // With `contextCost`, after the counts, about how much the station's calls added to the context: in the counts' own colour.
    const tokens = spent?.[s.id] ?? 0
    const cost = tokens > 0 ? ` · ${formatTokens(tokens)}` : ''
    over += `<text x="${x}" y="${n1(p.y + NODE + 28)}" text-anchor="middle" ${FONT} font-size="9.5" ${rim} fill="${c.dim}">${figures}${cost}</text>`
  }

  // Top right: how many run at once. Top left: what went wrong since the last message, until the next one.
  const corner = NODE * 0.74
  if (running.length > 1) {
    over +=
      `<circle cx="${n1(p.x + corner)}" cy="${n1(p.y - corner)}" r="8" fill="${c.raised}" stroke="${color}" stroke-width="1"/>` +
      `<text x="${n1(p.x + corner)}" y="${n1(p.y - corner + 3)}" text-anchor="middle" ${FONT} font-size="8.5" fill="${hot}">×${running.length}</text>`
  }
  const faults = board.faults?.[s.id] ?? 0
  if (faults > 0) {
    over +=
      `<circle cx="${n1(p.x - corner)}" cy="${n1(p.y - corner)}" r="7.5" fill="${c.red}"/>` +
      `<text x="${n1(p.x - corner)}" y="${n1(p.y - corner + 3.1)}" text-anchor="middle" ${FONT} font-size="9" font-weight="700" fill="${c.ground}">${faults > 99 ? '99+' : faults}</text>`
  }
  return { under, over }
}


/** The board as one SVG. With `contextCost` on, each station's count line also says how much of the context its calls added. */
function drawMap(board       , now        , setup       )         {
  const c          = { ...(setup.theme === 'light' ? LIGHT : DARK), ...setup.colors }
  // How many places the ring is turned. The stations keep their order, so the far side of the person is always the network.
  const shift = setup.layout === 'you-bottom' ? STATIONS.length / 2 : 0
  const core        = { x: CX, y: CY }
  const recent = shownOf(board.entries)
  // With reduced motion nothing flies, spreads or spins. A call still shows: its spoke flashes and fades, its station
  // lights and cools, the route gets its leg; those only change their opacity. The clock hands stay, as slow as a clock's.
  const isStill = setup.motion === 'reduced'
  const flights = isStill ? [] : recent.filter(e => !e.silentStart && now - e.startedAt < PULSE_MS + RIPPLE_MS).slice(-14)
  const returns = isStill ? [] : recent.filter(e => !e.silentEnd && e.endedAt !== undefined && e.from !== 'inbound' && now - e.endedAt < PULSE_MS + RIPPLE_MS).slice(-14)
  const beams = recent.filter(e => !e.silentStart && now - e.startedAt < GLOW_MS / 2).slice(-10)
  const anyRunning = recent.some(e => e.status === 'run')
  const agentsAt = place(indexOf('agents'), shift)
  const isBad = (e       )          => e.status === 'block' || e.status === 'err'
  const tone = (e       )                   => (e.station === 'memory' ? [c.mem, c.memHot] : [c.accent, c.hot])

  // Without its ground the map keeps the rim around its words, in the ground's color: a faint halo on a surface of another shade.
  let body = setup.background === 'transparent' ? '' : `<rect width="${W}" height="${H}" rx="12" fill="${c.ground}"/>`

  // Contours around the core.
  for (const [rx, ry] of [[66, 62], [104, 97], [142, 132]]) {
    body += `<ellipse cx="${CX}" cy="${CY}" rx="${rx}" ry="${ry}" fill="none" stroke="${c.line}" stroke-width=".7" opacity=".45" stroke-dasharray="2 5"/>`
  }

  // Spokes first, then whatever flies along them, then the nodes on top.
  // A spoke wears in with use: by the end of a session the map shows where the work went.
  STATIONS.forEach((s, i) => {
    const p = place(i, shift)
    const a = edge(core, p, HUB)
    const b = edge(p, core, NODE)
    const worn = Math.min(1, Math.log2(1 + (board.counts[s.id] ?? 0)) / 7)
    const line = `<line x1="${n1(a.x)}" y1="${n1(a.y)}" x2="${n1(b.x)}" y2="${n1(b.y)}" stroke-width="${n1(1 + 2.6 * worn)}" stroke-linecap="round"`
    body += `${line} stroke="${c.spoke}"/>`
    if (worn > 0) body += `${line} stroke="${s.id === 'memory' ? c.mem : c.accent}" opacity="${n1(worn * 0.55)}"/>`
  })

  const scene        = { entries: recent, board, now, c, names: setup.t.stations, isStill, shift, spent: setup.contextCost ? board.spent : undefined }
  const drawn = STATIONS.map((s, i) => station(s, i, scene))
  body += drawn.map(d => d.under).join('')
  // The route is where the work went last: a call left running long ago adds no leg to it.
  body += trail(board.entries.slice(-SHOWN).map(e => ({...e, startedAt:e.status==='run'?now:(e.endedAt??e.startedAt)})), now, c, isStill, shift)

  /** The two ends of an entry's spoke: where it starts (the core or the agents station) and its own station. */
  const ends = (e       )                 => {
    const p = place(indexOf(e.station), shift)
    const start = e.from === 'agents' ? agentsAt : core
    return [edge(start, p, e.from === 'agents' ? NODE : HUB), edge(p, start, NODE)]
  }
  /** Pulses that share a spoke and a moment fly in lanes, five apart. */
  const lane = (list         , e       )         => {
    const peers = list.filter(x => x.station === e.station && x.from === e.from)
    return (peers.indexOf(e) - (peers.length - 1) / 2) * 5
  }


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
  for (const e of beams) {
    const [a, b] = ends(e)
    body += beam(a, b, isBad(e) ? c.red : tone(e)[0], now - e.startedAt, e.from === 'inbound')
  }
  for (const e of flights) { body += `<g data-key="flight:${escapeXml(e.id)}">`;
    const [a, b] = aside(...ends(e), lane(flights, e))
    const age = now - e.startedAt
    const color = e.status === 'block' ? c.red : tone(e)[1]
    if (e.from === 'inbound') {
      body += pulse(b, a, color, age, 3.8, true) + ripple(core, HUB - 2, color, age)
    } else {
      body += pulse(a, b, color, age, 3.8) + ripple(place(indexOf(e.station), shift), NODE, color, age)
    }
    body += `</g>`;
  }
  for (const e of returns) { body += `<g data-key="return:${escapeXml(e.id)}">`;
    const [a, b] = aside(...ends(e), lane(returns, e))
    body += pulse(b, a, e.status === 'ok' ? c.ash : c.red, now - (e.endedAt          ), 2.6)
    body += `</g>`;
  }

  body += drawn.map(d => d.over).join('')

  // Each subagent still at work circles the agents station.
  const crew = (board.agents ?? []).slice(0, 6)
  crew.forEach((_, k) => {
    const lap = 7000
    const spin = `${n1(agentsAt.x)} ${n1(agentsAt.y)}`
    // Standing still, each keeps its own place on the circle.
    if (isStill) {
      body += `<g transform="rotate(${n1((360 * k) / crew.length)} ${spin})"><circle cx="${n1(agentsAt.x)}" cy="${n1(agentsAt.y - NODE - 6)}" r="3" fill="${c.hot}"/></g>`
      return
    }
    body +=
      `<g><animateTransform attributeName="transform" type="rotate" from="0 ${spin}" to="360 ${spin}" begin="${clock(-((now + (k * lap) / crew.length) % lap))}" dur="${clock(lap)}" repeatCount="indefinite"/>` +
      `<circle cx="${n1(agentsAt.x)}" cy="${n1(agentsAt.y - NODE - 6)}" r="3" fill="${c.hot}"/></g>`
  })

  // A name longer than three letters shrinks to stay inside the circle.
  const coreSize = Math.min(17, 62 / (0.75 * setup.core.length))

  // The core breathes at rest and quickens while something runs.
  const period = anyRunning ? 1600 : 4800
  const breath = `begin="${clock(-(now % period))}" dur="${clock(period)}" repeatCount="indefinite"`
  body +=
    (isStill
      ? `<circle cx="${CX}" cy="${CY}" r="${CORE + 8}" fill="${c.accent}" opacity="${anyRunning ? '.16' : '.08'}"/>`
      : `<circle cx="${CX}" cy="${CY}" r="${CORE + 6}" fill="${c.accent}" opacity=".08">` +
        `<animate attributeName="r" values="${CORE + 3};${CORE + 13};${CORE + 3}" ${breath}/>` +
        `<animate attributeName="opacity" values=".05;${anyRunning ? '.24' : '.12'};.05" ${breath}/></circle>`) +
    `<circle cx="${CX}" cy="${CY}" r="${CORE}" fill="${c.raised}" stroke="${anyRunning ? c.accent : c.line}" stroke-width="1.3"/>`

  // The context window as a ring around the core: it fills as the session goes and empties at a compaction.
  if (board.context !== undefined) {
    const full = Math.max(0, Math.min(100, Math.round(board.context)))
    const ring = `cx="${CX}" cy="${CY}" r="${CORE + 5}" fill="none" stroke-width="2.2"`
    body +=
      `<circle ${ring} stroke="${c.line}" opacity=".7"/>` +
      `<circle ${ring} stroke="${full >= 90 ? c.red : full >= 70 ? c.accent : c.ash}" pathLength="100" stroke-dasharray="${full} 100" transform="rotate(-90 ${CX} ${CY})"/>` +
      `<text x="${CX}" y="${CY - 19}" text-anchor="middle" ${FONT} font-size="8" fill="${c.dim}">${full}%</text>`
  }

  const switchAge = board.switchedAt === undefined ? Infinity : now - board.switchedAt
  const isSwitching = switchAge >= 0 && switchAge < SWITCH_MS
  body += `<text x="${CX}" y="${CY + (board.model === undefined ? 6 : 1)}" text-anchor="middle" ${FONT} font-size="${n1(coreSize)}" letter-spacing="${n1(coreSize * 0.147)}" fill="${c.bone}">${escapeXml(setup.core)}</text>`
  if (board.model !== undefined) {
    body += `<text x="${CX}" y="${CY + 17}" text-anchor="middle" ${FONT} font-size="9" fill="${isSwitching ? c.hot : c.ash}">${escapeXml(shortModel(board.model))}</text>`
  }

  // A changed model rings at the core and at its station for a few seconds.
  if (isSwitching && !isStill) {
    const model = place(indexOf('model'), shift)
    const laps = Math.ceil((SWITCH_MS - switchAge) / 1600)
    for (const [p, r] of [[core, CORE], [model, NODE]]         ) {
      const ringing = `begin="${clock(-(switchAge % 1600))}" dur="1.6s" repeatCount="${laps}" fill="freeze"`
      body +=
        `<circle cx="${n1(p.x)}" cy="${n1(p.y)}" r="${r}" fill="none" stroke="${c.bone}" stroke-width="1.4" opacity="0">` +
        `<animate attributeName="r" values="${r};${r + 26}" ${ringing}/>` +
        `<animate attributeName="opacity" values=".7;0" ${ringing}/></circle>`
    }
  }

  // The answer leaves the core as one wide ring.
  const done = recent.filter(e => e.mark === 'done').pop()
  if (done !== undefined && now - done.startedAt < DONE_MS && !isStill) {
    const leaving = `begin="${clock(done.startedAt - now)}" dur="${clock(DONE_MS)}" fill="freeze"`
    body +=
      `<circle cx="${CX}" cy="${CY}" r="${CORE}" fill="none" stroke="${c.bone}" stroke-width="1.6" opacity="0">` +
      `<animate attributeName="r" values="${CORE};${CORE + 38}" ${leaving}/>` +
      `<animate attributeName="opacity" values=".6;0" ${leaving}/></circle>`
  }

  // Twice the viewBox, so the picture fills whatever room the pane gives it.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}">${setup.theme === 'auto' ? lightRules(setup.colors) : ''}${body}</svg>`
}

function escapeXml(text        )         {
  return text.replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]          )
}

return {drawMap, routeOf, shownOf, STATIONS, MAP_ASPECT, PULSE_MS, GLOW_MS, ALARM_MS, SWITCH_MS, DONE_MS, TRAIL_HOLD_MS, TRAIL_FADE_MS};
}

  // DSH metadata -> lot-map Board. No raw session payloads reach the renderer.
function boardFrom(state, pressure) {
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
function presentationBoard(board, previous, now, visible) {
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
const LIST_ROWS = 16;
function foldRows(entries, max = LIST_ROWS, apart = false) {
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
function feedEntries(rows, currentModel, stepLabel='step', translate=value=>value) {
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
function foldedDetails(entries, row) {
  if(row.isHeld)return [row.entry]; // held overflow can span stations; do not invent members
  const index=entries.findIndex(entry=>entry.id===row.entry.id);
  if(index<0)return [row.entry];
  const result=[row.entry];
  for(let i=index-1;i>=0&&result.length<row.times;i--){const entry=entries[i];if(entry.status!=='ok'||entry.mark!==undefined||entry.station!==row.entry.station||entry.from!==row.entry.from)break;result.push(entry);}
  return result;
}
function shortFeedModel(name) {
  const clean=String(name).replace(/[\u0000-\u001f\u007f]/g,'');
  const match=/claude-([a-z]+)-(\d+)(?:-(\d+))?/.exec(clean);
  const text=match?`${match[1]} ${match[2]}${match[3]?'.'+match[3]:''}`:clean;
  return [...text].length>24?[...text].slice(0,23).join('')+'…':text;
}
function feedTime(row, runningLabel='running') {
  if(row.entry.noDuration)return '—';
  if(row.entry.status==='run')return runningLabel;
  if(row.entry.endedAt===undefined)return '—';
  return row.tookMs<1000?`${Math.round(row.tookMs)} ms`:`${(row.tookMs/1000).toFixed(1)} s`;
}
function nowLine(entries, model, context, stationName, idle, more) {
  const running=entries.filter(entry=>entry.status==='run');
  const top=running.at(-1);
  return {
    what:top?`${stationName(top.station)}: ${top.label}${running.length>1?more(running.length-1):''}`:idle,
    meter:[Number.isFinite(context)?`≈${Math.round(context)}%`:'',top?.station==='model'?'':model?shortFeedModel(model):''].filter(Boolean).join(' · '),
  };
}

  // Update a trusted SVG in place. Keep matching animation elements instead of replacing the map.
function patchSvg(container, markup) {
  const parsed = new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;
  if (parsed.localName !== 'svg') return;
  const current = container.firstElementChild;
  if (!current) { container.appendChild(document.importNode(parsed, true)); return; }
  const clock = current.getCurrentTime?.() ?? 0;
  // Upstream begin values are relative to a freshly drawn SVG. Move them to the existing timeline.
  for (const animation of parsed.querySelectorAll('animate,animateMotion,animateTransform')) {
    const begin=animation.getAttribute('begin');
    if(begin && /^-?\d+(?:\.\d+)?s$/.test(begin))animation.setAttribute('begin',`${(Number.parseFloat(begin)+clock).toFixed(3)}s`);
  }
  const identity = node => node.localName+'|'+['data-key','data-waiting','d','path','cx','cy','x','y','r','stroke-width','attributeName','type'].map(key=>node.getAttribute(key)??'').join('|')+'|'+[...node.children].filter(child=>child.localName.startsWith('animate')).map(child=>[child.localName,child.getAttribute('path'),child.getAttribute('attributeName'),child.getAttribute('values'),child.getAttribute('dur'),child.getAttribute('repeatCount')].join(':')).join(';');
  function sync(target, source) {
    for(const attr of [...target.attributes])if(!source.hasAttribute(attr.name))target.removeAttribute(attr.name);
    for(const attr of [...source.attributes]){
      const old=target.getAttribute(attr.name);
      if(attr.name==='begin' && old && target.getAttribute('repeatCount')==='indefinite')continue;
      if(attr.name==='begin' && old && Math.abs(Number.parseFloat(old)-Number.parseFloat(attr.value))<.12)continue;
      if(old!==attr.value)target.setAttribute(attr.name,attr.value);
    }
    if(!source.children.length){if(target.textContent!==source.textContent)target.textContent=source.textContent;return;}
    const available=[...target.children];
    let cursor=target.firstElementChild;
    for(const child of source.children){
      const match=available.find(node=>identity(node)===identity(child));
      const node=match??document.importNode(child,true);
      if(match)available.splice(available.indexOf(match),1);
      if(node!==cursor)target.insertBefore(node,cursor);
      if(match)sync(node,child);
      cursor=node.nextElementSibling;
    }
    for(const node of available)node.remove();
  }
  sync(current,parsed);
}

  function AsciiBackdrop({mapRef,visible}){
    const canvasRef=React.useRef(null);
    React.useEffect(()=>{
      const canvas=canvasRef.current,context=canvas?.getContext('2d');if(!context)return;
      const media=window.matchMedia('(prefers-reduced-motion: reduce)');
      const alphabet='01<>[]{}:;+=*/\\|#$%@!?';
      let frame=0,last=-Infinity,stopped=false;
      function paint(now){
        if(stopped)return;
        if(now-last>=50){last=now;
          const svg=mapRef.current?.querySelector('svg');
          const inverse=svg?.getScreenCTM()?.inverse();
          const points=[];
          if(inverse&&!media.matches){
            for(const motion of [...svg.querySelectorAll('animateMotion')].slice(0,80)){
              const target=motion.parentElement,matrix=target?.getScreenCTM?.();if(!matrix)continue;
              const x=Number(target.getAttribute('cx')??0),y=Number(target.getAttribute('cy')??0);
              const sx=matrix.a*x+matrix.c*y+matrix.e,sy=matrix.b*x+matrix.d*y+matrix.f;
              points.push({x:inverse.a*sx+inverse.c*sy+inverse.e,y:inverse.b*sx+inverse.d*sy+inverse.f});
            }
          }
          context.clearRect(0,0,460,430);context.font='9px ui-monospace,Consolas,monospace';
          const drift=media.matches?0:(now/1800)%12;
          for(let row=-1;row<37;row++)for(let col=0;col<52;col++){
            const x=col*9,y=row*12+drift;let light=0;
            for(const point of points){const distance=Math.hypot(x-point.x,y-point.y);light=Math.max(light,Math.max(0,1-distance/52));}
            context.fillStyle=`rgba(77,107,254,${light*light*.85})`;
            context.fillText(alphabet[((row+2)*97+col*31)%alphabet.length],x,y);
          }
        }
        if(visible&&!media.matches)frame=requestAnimationFrame(paint);
      }
      paint(performance.now());
      const change=()=>{cancelAnimationFrame(frame);paint(performance.now());};media.addEventListener('change',change);
      return()=>{stopped=true;cancelAnimationFrame(frame);media.removeEventListener('change',change);};
    },[mapRef,visible]);
    return h('canvas',{ref:canvasRef,width:460,height:430,className:'hm-ascii','aria-hidden':true});
  }
  function LiveSvg({markup,label,filter,onFilter,t,visible}){const ref=React.useRef(null);React.useLayoutEffect(()=>{if(ref.current)patchSvg(ref.current,markup);},[markup]);return h('div',{className:'hm-map-wrap','data-visible':visible},h(AsciiBackdrop,{mapRef:ref,visible}),h('div',{ref,className:'hm-map',role:'img','aria-label':label}),h('svg',{className:'hm-selection-svg',viewBox:'0 0 460 430','aria-hidden':true},lot.STATIONS.map((station,index)=>{const key=station.id==='web'?'network':station.id;if(filter!==key)return null;const angle=index*2*Math.PI/lot.STATIONS.length;const cx=230+176*Math.sin(angle),cy=212-164*Math.cos(angle);return h('g',{key},h('circle',{cx,cy,r:25,fill:'none',stroke:'#4d6bfe',strokeWidth:2,className:'hm-selection-ring'}),h('circle',{cx,cy,r:28,fill:'none',stroke:'#4d6bfe',strokeWidth:1,opacity:.25}));})),h('div',{className:'hm-station-controls',role:'group','aria-label':t('filter')},lot.STATIONS.map((station,index)=>{const key=station.id==='web'?'network':station.id;const angle=index*2*Math.PI/lot.STATIONS.length;return h('button',{key,type:'button',className:'hm-station-hit',style:{borderRadius:'50%',minWidth:0,minHeight:0,width:'10.5%',height:`${10.5*460/430}%`,left:`${(230+176*Math.sin(angle))/460*100}%`,top:`${(212-164*Math.cos(angle))/430*100}%`},'aria-label':`${t('filter')}: ${t(key)}`,'aria-pressed':filter===key,title:`${t('filter')}: ${t(key)}`,onClick:()=>onFilter(filter===key?'all':key)},h('span',{className:'hm-sr-only'},t(key)));})));}
      const dicts = {
      en: {
        andMore: 'and {count} more', open: 'Open Harness Map', title: 'Work map', intro: 'Follow the work, not the log.', motion: 'Motion', live: 'Follow live',  all: 'All',
        you: 'You', model: 'Model', memory: 'Memory', files: 'Files', shell: 'Shell', network: 'Network', browser: 'Browser', agents: 'Agents', skills: 'Skills', hooks: 'Context', other: 'Other',
        running: 'Running', success: 'Completed', error: 'Failed', cancelled: 'Cancelled', unknown: 'Unconfirmed', idle: 'No activity',
        context: 'context used', noContext: 'Context unavailable', request: 'Request', step: 'Step', turn: 'Turn', active: 'active',
        waiting: 'Ready for the next step', empty: 'Start a conversation. Real requests and calls will appear here.', unavailable: 'Waiting for session data',
        activity: 'Activity', recent: 'Recent transitions', inspection: 'Step inspection', details: 'Step details', filter: 'Filter station', close: 'Clear selection', previous: 'Previous event', next: 'Next event',
        inspect: 'Inspect this step', timeline: 'Workflow timeline', omitted: 'older activities omitted', elapsed: 'Elapsed', duration: 'Duration',
        legend: 'Status legend', progress: 'Context usage, not task completion', runningHint: 'Animation shows work in progress, not a completion percentage.',
        edgeHint: 'Arrows show recorded dispatch, result and event order; they do not infer hidden dependencies.',
        privacy: 'File basenames may be shown. Contents, full paths, raw commands and prompts stay out of this map.',
        retry: 'Retry / resend', noData: 'No observed activity for this station.', failure: 'The map could not render. Close and reopen this tab.', guide: 'See requests, tools and workflow transitions in this session.',
      },
      vi: {
        andMore: 'và {count} hoạt động khác', open: 'Mở Harness Map', title: 'Work map', intro: 'Nhìn luồng làm việc, không phải đọc log.', motion: 'Chuyển động', live: 'Theo dõi trực tiếp',  all: 'Tất cả',
        you: 'Bạn', model: 'Model', memory: 'Memory', files: 'Files', shell: 'Shell', network: 'Network', browser: 'Browser', agents: 'Agents', skills: 'Skills', hooks: 'Ngữ cảnh', other: 'Khác',
        running: 'Đang chạy', success: 'Hoàn tất', error: 'Thất bại', cancelled: 'Đã hủy', unknown: 'Chưa xác nhận', idle: 'Chưa hoạt động',
        context: 'context đã dùng', noContext: 'Chưa có context', request: 'Request', step: 'Bước', turn: 'Lượt', active: 'đang chạy',
        waiting: 'Sẵn sàng cho bước tiếp theo', empty: 'Bắt đầu trò chuyện để xem request và lượt gọi thực tế tại đây.', unavailable: 'Đang chờ dữ liệu phiên',
        activity: 'Hoạt động', recent: 'Các bước vừa đi qua', inspection: 'Xem bước đã ghi', details: 'Chi tiết bước', filter: 'Lọc theo trạm', close: 'Bỏ chọn', previous: 'Bước trước', next: 'Bước sau',
        inspect: 'Xem bước này', timeline: 'Dòng thời gian workflow', omitted: 'hoạt động cũ đã lược bớt', elapsed: 'Đã chạy', duration: 'Thời gian',
        legend: 'Chú giải trạng thái', progress: 'Mức dùng context, không phải % hoàn thành công việc', runningHint: 'Vòng chuyển động thể hiện đang xử lý, không phải phần trăm hoàn thành.',
        edgeHint: 'Mũi tên thể hiện dispatch, kết quả và thứ tự sự kiện đã ghi nhận; không suy đoán phụ thuộc ẩn.',
        privacy: 'Có thể hiện tên file; không đưa nội dung, đường dẫn đầy đủ, lệnh hay prompt vào bản đồ.',
        retry: 'Thử lại / gửi lại', noData: 'Chưa ghi nhận hoạt động ở trạm này.', failure: 'Không thể vẽ bản đồ. Hãy đóng tab rồi mở lại.', guide: 'Xem request, tool và đường đi workflow của phiên này.',
      },
    };
  const lot=createLotRenderer();
  const css=`
.hm-root{height:100%;overflow:auto;min-width:0;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit}.hm-root *{box-sizing:border-box}.hm-toolbar{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid var(--dsw-alias-border-l1);gap:10px}.hm-title{font-size:12px;letter-spacing:1.5px;text-transform:uppercase;margin:0}.hm-tools{display:flex;align-items:center;gap:9px}.hm-button{font:inherit;font-size:11px;border:1px solid var(--dsw-alias-border-l1);border-radius:6px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);padding:5px 8px;cursor:pointer}.hm-button[aria-pressed=true]{border-color:var(--dsw-alias-brand-primary)}.hm-button:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}.hm-live{font:10px ui-monospace,monospace;color:var(--dsw-alias-state-success-primary)}.hm-map{padding:8px 5px 0;line-height:0}.hm-map svg{display:block;width:100%;height:auto;max-height:620px}.hm-now{padding:11px 16px;border-top:1px solid var(--dsw-alias-border-l1);border-bottom:1px solid var(--dsw-alias-border-l1);font:12px ui-monospace,monospace;line-height:1.6;overflow-wrap:anywhere}.hm-sub{font-size:10px;color:var(--dsw-alias-label-secondary)}.hm-feed{padding:12px 16px}.hm-feed h3{font:500 11px ui-monospace,monospace;color:var(--dsw-alias-label-secondary);margin:0 0 9px}.hm-rows{padding:0;margin:0;list-style:none}.hm-row{display:grid;grid-template-columns:14px minmax(0,1fr) auto;align-items:start;gap:7px;padding:7px 0;border-bottom:1px solid var(--dsw-alias-border-l1);font:11px ui-monospace,monospace;line-height:1.5}.hm-row-text{overflow-wrap:anywhere}.hm-row-time{font-size:10px;color:var(--dsw-alias-label-secondary);white-space:nowrap}.hm-row{animation:hm-row-in .35s ease-out}.hm-map svg circle,.hm-map svg path,.hm-map svg line{transition:stroke .3s ease,fill .3s ease}.hm-row[data-running=true]{border-left:2px solid var(--dsw-alias-brand-primary);padding-left:8px;background:var(--dsw-alias-bg-layer-1)}.hm-footer{padding:10px 16px 16px;border-top:1px solid var(--dsw-alias-border-l1);font-size:10px;color:var(--dsw-alias-label-secondary);line-height:1.7}.hm-launcher{margin:4px 0}@keyframes hm-row-in{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}@media(prefers-reduced-motion:reduce){.hm-row{animation:none}.hm-map svg *{transition:none}}
`;
  const asciiCss=`.hm-map-wrap{isolation:isolate}.hm-ascii{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:-1;user-select:none}`;
  const selectionCss=`.hm-map-wrap .hm-selection-svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}.hm-selection-ring{filter:drop-shadow(0 0 4px #4d6bfe);animation:hm-ring-breathe 2.8s ease-in-out infinite}.hm-root .hm-station-hit,.hm-root .hm-station-hit:hover,.hm-root .hm-station-hit[aria-pressed=true]{border:0!important;background:transparent!important;box-shadow:none!important;filter:none!important;animation:none!important;outline:none}.hm-root .hm-station-hit::after{display:none!important}.hm-root .hm-station-hit:focus-visible{outline:1px dashed #4d6bfe;outline-offset:3px}@keyframes hm-ring-breathe{0%,100%{opacity:.75}50%{opacity:1}}@media(prefers-reduced-motion:reduce){.hm-selection-ring{animation:none}}`;
  const detailCss=`.hm-map-wrap{width:92%;max-width:480px;margin:6px auto 0}.hm-feed{padding:8px 14px 16px;min-height:280px}.hm-row{font-size:12px;line-height:24px;min-height:24px;gap:6px}.hm-now{font-size:12px;line-height:24px;padding:9px 14px}.hm-row-open{font:inherit;color:inherit;text-align:left;border:0;background:none;padding:0;cursor:pointer;display:block;width:100%}.hm-row-open:hover{text-decoration:underline;text-underline-offset:3px}.hm-row-open:focus-visible{outline:1px solid var(--dsw-alias-brand-primary);outline-offset:2px}.hm-log-detail{grid-column:2/-1;white-space:pre-wrap;overflow-wrap:anywhere;padding:8px 10px;margin:3px 0 7px;border-left:2px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:12px/1.6 ui-monospace,monospace}.hm-log-meta{font-size:10px;margin-top:6px;color:var(--dsw-alias-label-secondary)}`;
  const feedCss=`
.hm-now{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 16px;font:11px/20px ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--dsw-alias-brand-primary);overflow:hidden}.hm-now-what{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.hm-now-meter{flex:none;max-width:40%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:10px;color:var(--dsw-alias-label-secondary)}.hm-feed{padding:5px 16px 12px}.hm-row{display:grid;grid-template-columns:1ch var(--hm-station-width,8ch) minmax(0,1fr) minmax(6ch,max-content);align-items:center;gap:7px;padding:0;border:0;min-height:20px;font:11px/20px ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--dsw-alias-label-secondary);white-space:nowrap}.hm-row-glyph{font-size:12px;text-align:center}.hm-row-station{overflow:hidden;text-overflow:ellipsis}.hm-row-text{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.hm-row-time{text-align:right;font:inherit;white-space:nowrap;color:inherit}.hm-row[data-status=run]{color:var(--dsw-alias-brand-primary)}.hm-row[data-status=err]{color:var(--dsw-alias-state-error-primary)}.hm-row[data-status=cancelled]{color:var(--dsw-alias-state-warn-primary)}.hm-fold{opacity:.75}.hm-row[data-status=ok]{color:var(--dsw-alias-state-success-primary,#3ba978);opacity:1}.hm-row[data-status=unknown]{color:var(--dsw-alias-label-secondary,#8994a8)}.hm-row[data-status=run]{color:var(--dsw-alias-brand-primary,#438fff)}.hm-row[data-status=err]{color:var(--dsw-alias-state-error-primary,#ef654f)}.hm-row[data-status=cancelled]{color:var(--dsw-alias-state-warn-primary,#dca44c)}.hm-row-station{font-weight:600}.hm-feed-controls{display:flex;justify-content:space-between;align-items:center;margin:0 0 6px;gap:8px}.hm-filter-caption{font-size:10px;color:var(--dsw-alias-label-secondary)}.hm-map-wrap{position:relative;margin:8px 5px 0;line-height:0;aspect-ratio:460/430}.hm-map-wrap .hm-map{padding:0}.hm-map-wrap .hm-map svg{max-height:none}.hm-station-controls{position:absolute;inset:0;pointer-events:none}.hm-station-hit{position:absolute;transform:translate(-50%,-50%);width:10%;min-width:28px;aspect-ratio:1;border:1px solid transparent;border-radius:50%;background:transparent;cursor:pointer;pointer-events:auto;padding:0}.hm-station-hit:hover{background:transparent;border-color:var(--dsw-alias-brand-primary)}.hm-root .hm-station-hit{appearance:none;-webkit-appearance:none;border-radius:50%!important;color:var(--dsw-alias-brand-primary,#4d6bfe);transition:border-color .25s ease,background-color .25s ease,box-shadow .3s ease;overflow:visible}.hm-root .hm-station-hit[aria-pressed=true]{border:1.5px solid var(--dsw-alias-brand-primary,#4d6bfe);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 9%,transparent);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 12%,transparent),0 0 16px color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 36%,transparent);animation:hm-select-glow 2.8s ease-in-out infinite}.hm-station-hit::after{content:'';position:absolute;inset:-3px;border-radius:50%;border:1px solid transparent;pointer-events:none}.hm-station-hit[aria-pressed=true]::after{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#4d6bfe) 35%,transparent)}@keyframes hm-select-glow{0%,100%{filter:brightness(1)}50%{filter:brightness(1.2)}}@media(prefers-reduced-motion:reduce){.hm-root .hm-station-hit[aria-pressed=true]{animation:none}.hm-root .hm-station-hit{transition:none}}.hm-station-hit:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:4px}.hm-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
`;
  class Boundary extends React.Component{constructor(p){super(p);this.state={failed:false};}static getDerivedStateFromError(){return{failed:true};}render(){return this.state.failed?h('div',{role:'alert'},this.props.message):this.props.children;}}
  function useLanguage(ctx){const language=React.useSyncExternalStore(fn=>ctx.locale.subscribe(fn),()=>ctx.locale.getSnapshot());return React.useMemo(()=>ctx.locale.bind(NS),[ctx,language]);}
  const formatTime=ms=>ms<1000?`${Math.round(Math.max(0,ms))} ms`:`${(Math.max(0,ms)/1000).toFixed(1)} s`;
  const symbols={running:'◌',success:'✓',error:'×',cancelled:'■',unknown:'?'};
  const colors={running:'var(--dsw-alias-brand-primary)',success:'var(--dsw-alias-state-success-primary)',error:'var(--dsw-alias-state-error-primary)',cancelled:'var(--dsw-alias-state-warn-primary)',unknown:'var(--dsw-alias-label-secondary)'};
  function actionText(value,t){
    if(t('step')==='Step')return value;
    const words={'Read':'Đọc file','Read image':'Xem ảnh','Edit':'Sửa file','Write':'Ghi file','Find files':'Tìm file','Search files':'Tìm trong file','PowerShell':'Chạy PowerShell','Shell':'Chạy lệnh shell','Subagent':'Gọi agent phụ','Fetch web':'Đọc trang web','Search web':'Tìm trên web','Inspect runtime':'Kiểm tra runtime','Plugin Manager':'Quản lý plugin','Processing model step':'Xử lý bước model','Read file':'Đọc file','Replace text in file':'Thay nội dung trong file','Write file':'Ghi file','Find files in selected scope':'Tìm file trong phạm vi đã chọn','Search file contents':'Tìm trong nội dung file','Inspect runtime':'Kiểm tra runtime','List runtime inspectors':'Liệt kê bộ kiểm tra runtime','Change bundle activation':'Bật/tắt bundle plugin','Change plugin activation':'Bật/tắt plugin','Install plugin bundle':'Cài bundle plugin','Remove plugin bundle':'Gỡ bundle plugin','List plugins':'Liệt kê plugin','List bundles':'Liệt kê bundle','List version exemptions':'Liệt kê ngoại lệ phiên bản','Change version exemption':'Đổi ngoại lệ phiên bản','Manage plugins':'Quản lý plugin','Browse plugin market':'Xem chợ plugin','List plugin markets':'Liệt kê chợ plugin','Find marketplace plugins':'Tìm plugin trên chợ','List plugin versions':'Liệt kê phiên bản plugin','Apply file patch':'Áp dụng bản vá file'};
    if(words[value])return words[value];
    return value.replace(/^Read lines (\d+)[–-](\d+)$/, 'Đọc dòng $1–$2').replace(/^Read from line ?(\d+)$/, 'Đọc từ dòng $1').replace(/^Find files in (.+)$/, 'Tìm file trong $1').replace(/^Search file contents in (.+)$/, 'Tìm nội dung trong $1').replace(/selected scope$/, 'phạm vi đã chọn');
  }
  function LiveRows({entries,t}){
    const shown=foldRows(entries,LIST_ROWS);
    const [expanded,setExpanded]=React.useState(null);
    React.useEffect(()=>{if(expanded&&!shown.some(row=>row.entry.id===expanded))setExpanded(null);},[entries,expanded]);
    const glyph={run:'●',ok:'·',err:'✕',cancelled:'■',unknown:'?'};
    const statusKey={run:'running',ok:'success',err:'error',cancelled:'cancelled',unknown:'unknown'};
    const stationWidth=Math.max(8,...shown.map(row=>[...t(row.entry.station)].length));
    return h('ol',{className:'hm-rows',style:{'--hm-station-width':`${stationWidth}ch`}},shown.map(row=>{
      const entry=row.entry,extra=row.times>1?` +${row.times-1}`:'',label=entry.label+extra;
      return h('li',{key:entry.id,className:'hm-row','data-status':entry.status,title:`${t(entry.station)}: ${label} · ${t(statusKey[entry.status])}`},
        h('span',{className:'hm-row-glyph','aria-label':t(statusKey[entry.status])},glyph[entry.status]),
        h('span',{className:'hm-row-station'},t(entry.station)),
        h('button',{type:'button',className:'hm-row-text hm-row-open',title:label,'aria-expanded':expanded===entry.id,'aria-controls':`hm-detail-${entry.id}`,onClick:()=>setExpanded(expanded===entry.id?null:entry.id)},entry.label,row.times>1&&h('span',{className:'hm-fold'},extra)),
        h('span',{className:'hm-row-time'},feedTime(row,t('running'))),
        expanded===entry.id&&h('div',{className:'hm-log-detail',id:`hm-detail-${entry.id}`},h('div',null,label),row.times>1&&h('ul',{className:'hm-fold-details'},foldedDetails(entries,row).map(item=>h('li',{key:item.id},`${item.label} · ${feedTime({entry:item,tookMs:item.endedAt===undefined?0:item.endedAt-item.startedAt},t('running'))}`))),h('div',{className:'hm-log-meta'},`${entry.operation}${entry.detail?' · '+entry.detail:''} · ${t('turn')} ${entry.turn??'—'} · ${t('step')} ${entry.step??'—'} · ${t(statusKey[entry.status])}`)));
    }));
  }
  function MapPanel({useProjection,useTabInfo,sessionId,ctx}){
    const t=useLanguage(ctx),state=useProjection('harnessMap'),pressure=useProjection('contextPressure');
    const info=useTabInfo();
    const [filter,setFilter]=React.useState('all');
    React.useEffect(()=>setFilter('all'),[sessionId]);
    const [reduced,setReduced]=React.useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const [documentVisible,setDocumentVisible]=React.useState(()=>!document.hidden);
    React.useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');const change=()=>setReduced(media.matches);media.addEventListener('change',change);return()=>media.removeEventListener('change',change);},[]);
    React.useEffect(()=>{const change=()=>setDocumentVisible(!document.hidden);document.addEventListener('visibilitychange',change);return()=>document.removeEventListener('visibilitychange',change);},[]);
    const visible=documentVisible&&info.tab.visible;
    const baseline=React.useRef(null);
    const board=React.useMemo(()=>boardFrom(state,pressure),[state,pressure]);
    const drawing=React.useMemo(()=>{
      const now=Date.now();
      const prior=baseline.current?.sessionId===sessionId?baseline.current.value:null;
      const frame=presentationBoard(board,prior,now,visible);
      baseline.current={sessionId,value:frame.previous};
      const names=Object.fromEntries(lot.STATIONS.map(station=>[station.id,t(station.id==='web'?'network':station.id).replace(/[<>&"]/g,char=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[char]))]));
      return lot.drawMap(frame.display,now,{theme:'dark',background:'transparent',colors:{ground:'var(--dsw-alias-bg-base)',raised:'var(--dsw-alias-bg-layer-1)',line:'var(--dsw-alias-border-l2)',spoke:'var(--dsw-alias-border-l1)',bone:'var(--dsw-alias-label-primary)',ash:'var(--dsw-alias-label-secondary)',dim:'var(--dsw-alias-label-secondary)',accent:'#4d6bfe',hot:'#4d6bfe',red:'var(--dsw-alias-state-error-primary)',mem:'#4d6bfe',memHot:'#4d6bfe',trail:'var(--dsw-alias-label-secondary)'},layout:'you-top',core:'HARNESS',motion:!reduced&&visible?'full':'reduced',contextCost:false,t:{stations:names}});
    },[board,sessionId,visible,reduced,t]);
    const rows=state?.rows??[],running=rows.filter(row=>row.status==='running');
    const entries=feedEntries(rows,state?.model?.name,t('step'),value=>actionText(value,t));
    const now=nowLine(entries,state?.model?.name,board.context,key=>t(key),t(state?'waiting':'unavailable'),count=>' '+t('andMore').replace('{count}',String(count)));
    return h('section',{className:'hm-root','aria-label':t('title')},h('style',null,css+feedCss+detailCss+selectionCss+asciiCss),
      h('header',{className:'hm-toolbar'},h('h2',{className:'hm-title'},t('title')),h('div',{className:'hm-tools'},h('span',{className:'hm-live'},'● ',t('live')))),
      // Trusted, vendored pure renderer. Every dynamic text is escaped by upstream drawMap.
      h(LiveSvg,{visible,markup:drawing,filter,onFilter:setFilter,t,label:`${t('title')} · ${running.length} ${t('active')} · ${board.context===undefined?t('noContext'):'≈'+Math.round(board.context)+'% '+t('context')}`}),
      h('div',{className:'hm-now'},h('span',{className:'hm-now-what','aria-live':'polite',title:now.what},now.what),h('span',{className:'hm-now-meter',title:now.meter},now.meter)),
      h('section',{className:'hm-feed','aria-label':t('recent')},h('div',{className:'hm-feed-controls'},h('span',{className:'hm-filter-caption','aria-live':'polite'},filter==='all'?t('all'):`${t('filter')}: ${t(filter)}`),h('button',{type:'button',className:'hm-button','aria-pressed':filter==='all',onClick:()=>setFilter('all')},t('all'))),h(LiveRows,{key:sessionId,entries:filter==='all'?entries:entries.filter(entry=>entry.station===filter),t}),filter!=='all'&&!entries.some(entry=>entry.station===filter)&&h('p',{className:'hm-sub'},t('noData'))),
);
  }
  return{inject:['slots','locale','sidebarRightTabs','sidebarRight'],apply(ctx){
    ctx.effect(()=>ctx.locale.register(NS,dicts));const t=ctx.locale.bind(NS);
    ctx.effect(()=>ctx.sidebarRightTabs.register({id:ID,kind:KIND,priority:'extension',title:()=>t('title'),guide:[{id:'map',order:25,title:()=>t('title'),description:()=>t('guide')}]}));
    ctx.slots.inject('sidebar.right.pane.tab',()=>ctx.slots.register({name:'sidebar.right.pane.tab',key:ID},props=>h(Boundary,{key:props.sessionId,message:t('failure')},h(MapPanel,{...props,ctx}))));
    ctx.slots.inject('conversation.composer.dock',()=>ctx.slots.register({name:'conversation.composer.dock',id:'harness-map-launcher',order:25},function Launcher(){const t=useLanguage(ctx);return h('div',{className:'hm-launcher'},h('style',null,css+feedCss+detailCss+selectionCss+asciiCss),h('button',{type:'button',className:'hm-button',onClick:()=>ctx.sidebarRight.openTab(KIND)},'◎ ',t('open')));}));
  }};
}});
