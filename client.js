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

  // Plugin badges beside each station; geometry matches the station hit buttons (viewBox 460x430).
  // Only plugins used in this session are drawn: named badges with call counts, extra used plugins as "+N".
  function PluginBadges({badges,t,onPlugin}){
    const items=[];
    lot.STATIONS.forEach((station,index)=>{
      const key=station.id==='web'?'network':station.id,info=badges[key];
      if(!info||!info.total)return;
      const angle=index*2*Math.PI/lot.STATIONS.length,cx=230+176*Math.sin(angle),cy=212-164*Math.cos(angle);
      // Badges grow away from the map's vertical axis, beside the node and above its label.
      const side=Math.sin(angle)>0.05?1:Math.sin(angle)<-0.05?-1:1;
      let x=cx+side*27;const y=cy-12;
      const chips=[...info.chips.map(chip=>({...chip,kind:'plugin',text:`${chip.abbr} ${chip.calls>999?'999+':chip.calls}`})),...(info.more>0?[{kind:'more',key:key+':more',phase:'none',text:`+${info.more}`}]:[])];
      for(const chip of chips){
        const width=chip.text.length*5.2+10;
        const title=chip.kind==='more'?`${t('spTitle').replace('{station}',t(key))}: ${info.total} ${t('hvPlugins')}`:`${chip.moduleName} · ${chip.calls} ${t('hvCalls')}${chip.errors?` · ${chip.errors} ${t('hvErrors')}`:''} · ${t('ph_'+chip.phase)}`;
        items.push(h('button',{key:key+':'+chip.key,type:'button',className:'hm-plugin-badge','data-phase':chip.phase??'none','data-running':chip.running>0,'data-kind':chip.kind,style:{left:`${x/460*100}%`,top:`${y/430*100}%`,transform:side>0?'translate(0,-50%)':'translate(-100%,-50%)'},title,'aria-label':title,onClick:event=>{event.stopPropagation();onPlugin(key,chip.kind==='plugin'?chip.key:null);}},chip.text));
        x+=side*(width+3);
      }
    });
    return h('div',{className:'hm-plugin-badges',role:'group','aria-label':t('hvPlugins')},items);
  }
  function LiveSvg({markup,label,filter,onFilter,t,visible,badges,onPlugin}){const ref=React.useRef(null);React.useLayoutEffect(()=>{if(ref.current)patchSvg(ref.current,markup);},[markup]);return h('div',{className:'hm-map-wrap','data-visible':visible},h(AsciiBackdrop,{mapRef:ref,visible}),h('div',{ref,className:'hm-map',role:'img','aria-label':label}),h('svg',{className:'hm-selection-svg',viewBox:'0 0 460 430','aria-hidden':true},lot.STATIONS.map((station,index)=>{const key=station.id==='web'?'network':station.id;if(filter!==key)return null;const angle=index*2*Math.PI/lot.STATIONS.length;const cx=230+176*Math.sin(angle),cy=212-164*Math.cos(angle);return h('g',{key},h('circle',{cx,cy,r:25,fill:'none',stroke:'#4d6bfe',strokeWidth:2,className:'hm-selection-ring'}),h('circle',{cx,cy,r:28,fill:'none',stroke:'#4d6bfe',strokeWidth:1,opacity:.25}));})),h('div',{className:'hm-station-controls',role:'group','aria-label':t('filter')},lot.STATIONS.map((station,index)=>{const key=station.id==='web'?'network':station.id;const angle=index*2*Math.PI/lot.STATIONS.length;return h('button',{key,type:'button',className:'hm-station-hit',style:{borderRadius:'50%',minWidth:0,minHeight:0,width:'10.5%',height:`${10.5*460/430}%`,left:`${(230+176*Math.sin(angle))/460*100}%`,top:`${(212-164*Math.cos(angle))/430*100}%`},'aria-label':`${t('filter')}: ${t(key)}`,'aria-pressed':filter===key,title:`${t('filter')}: ${t(key)}`,onClick:()=>onFilter(filter===key?'all':key)},h('span',{className:'hm-sr-only'},t(key)));}),badges&&h(PluginBadges,{badges,t,onPlugin})));}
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
        viewMap: 'Work map', pmKindMore: '{n} more', pmKindLess: 'show fewer', pmKindMoreHint: 'Show the {n} other plugins of this kind', pmToolsMore: '+{n} tools · show all', pmToolsLess: 'Show fewer tools', pmCatFiles: 'File', pmCatShell: 'Shell', pmCatWeb: 'Web', pmCatSkills: 'Skill', pmCatYou: 'You', pmCatOther: 'Other', pmControlBand: 'Harness control · not task work', pmTierUser: 'User', pmTierHarness: 'Harness · model', pmPhaseModel: 'Calling the model · step {s}', pmPhaseTool: 'Running {tool} · {plugin}', pmPhaseTools: 'Running {n} tools in parallel', pmPhaseCompact: 'Compacting the context', pmPhaseRetry: 'Waiting to retry the model', pmPhaseContext: 'Loading context for the model', pmPhaseHandoff: 'Handing tool results to the model', pmPhaseIdle: 'Waiting for your next request', pmJobs: 'Harness jobs, no plugin', pmPlugins: 'Plugins called', pmJobOwn: 'Done by the harness itself, no plugin', pmTimes: 'times', pmJobNone: 'not yet', pmJobModel: 'Model call', pmJobContext: 'Context loading', pmJobMemory: 'Context compaction', pmJobRetry: 'Model retry', pmJobModelHint: 'Each step the harness sends the context to the model and reads back its answer or the tools it asks for.', pmJobContextHint: 'The harness adds system, rules, time and skill context to what the model reads.', pmJobMemoryHint: 'When the context grows too long the harness compacts it into a summary so the session can go on.', pmJobRetryHint: 'When a model request fails the harness waits and sends it again.', viewHarness: 'Harness', hvFrame: 'Harness frame', hvRefresh: 'Refresh', hvLoading: 'Reading harness inventory…', hvError: 'Could not read the plugin inventory from the Host.', hvRetry: 'Try again', hvUpdated: 'Snapshot', hvPlugins: 'plugins', hvLoader: 'Loader entries', hvPresets: 'Agent presets', hvDefault: 'default', hvBroken: 'broken', hvFailedList: 'Plugins needing attention', hvSearch: 'Filter plugins', hvEmpty: 'No plugin matches.', hvModule: 'Module', hvLayer: 'Layer', hvPhase: 'Phase', hvEntries: 'Loader entries', hvInPresets: 'Composed in presets', hvTools: 'Tools it registers', hvUsage: 'Activity in this session', hvCalls: 'calls', hvErrors: 'errors', hvLast: 'last', hvShared: 'Several loaded plugins can register this tool; the call is counted for each.', hvNoUsage: 'No tool call from this plugin observed in this session.', hvNoTools: 'No known model tool. It may provide services, UI or context instead.', hvDiagnostic: 'Startup diagnostic', hvConditional: 'conditional', hvEnabled: 'enabled', hvDisabledLabel: 'disabled', hvNotMounted: 'not in a live composition', hvSnapshotHint: 'Read-only snapshot of pluginInventory/list. It cannot enable, disable or install plugins.', hvRecent: 'Recent calls', viewStations: 'Stations', pmFilter: 'Plugin', pmToolsOf: 'Tools of {name}', pmOther: 'Other tools', pmHarness: 'Harness', pmThinking: 'model thinking…', pmIdle: 'waiting', pmAria: 'Plugin map: the harness and the plugins it used', pmMore: '+{n} more plugins (see Harness tab)', pmEmpty: 'No plugin called in this session yet', pmClose: 'Close', pmTools: 'Tools it called', pmWork: 'What it did', pmOpenDetail: 'Full plugin details →', pmYou: 'You', pmYouHint: 'Your request goes to the harness and its model', pmRequest: 'request sent…', pmModel: 'model', pmFileNow: 'working on it', pmKindTool: 'tool', pmKindFile: 'file', pmKindSkill: 'skill', pmKindTarget: 'target', pmKindAgent: 'subagent', pmKindPlugin: 'plugin', pmGroup: '+{n} plugins', pmControlHint: 'Control plugin: it changes the harness setup (turn plugins on or off, install or remove them) or inspects it. It does not call other plugins.', pmReconfig: 'reconfigured', pmNameManager: 'Plugin settings', pmNameMarket: 'Plugin market', pmNameInspect: 'Runtime inspector', pmGroupHint: '{n} more plugins used later in this session: open to see them', pmLogStatus: 'Status', pmLogAction: 'What it did', pmLogTarget: 'Target', pmLogStart: 'Started', pmLogEnd: 'Finished', pmLogDur: 'Duration', pmLogWhere: 'Where', pmLogOrder: 'call {n} of {m} in this step', pmLogModel: 'Model step', pmLogId: 'Call id', pmLogSame: 'Other calls in the same step', pmLogAlone: 'This was the only tool call in its step.', pmLogPrivacy: 'Arguments and results are not recorded: only the action summary and file name are kept.', pmPickTool: 'Click a tool to see its log', pmToolLog: 'Call log', pmLogPartial: 'Showing the {n} most recent of {m} calls in this session', pmNoLog: 'No call of this tool is still in the recent log.', pmNeedRestart: 'The running Harness Map backend is an older version that keeps no per-tool log. Restart DeepSeek Harness to load it; the session is then rebuilt with logs.', pmOfPlugin: 'tool of', pmAvg: 'Avg time', pmStOk: 'done', pmStError: 'error', pmStOther: 'unknown', hvBack: 'Back', hvSharedTag: 'shared tool', hvWhere: 'Where it is loaded', hvUsedGroup: 'Called', hvIdleGroup: 'Not called yet', hvShowIdle: 'Show {n} plugins not called yet', hvStatInHarness: 'in harness', hvStatUsed: 'called', hvTagOwn: 'yours', hvTagDsh: 'DSH optional', hvMore: 'More', hvMine: 'Your harness', hvMineHow: 'DSH + {own} bundle(s) of yours + {dsh} optional DSH bundle(s) · default agent preset: {preset}', hvUsedNow: 'Used in this session', hvUsedNone: 'No tool calls in this session yet.', hvParts: 'Harness parts', hvBase: 'DSH base (shipped, not your choice)', hvOtherPresets: 'Other agent presets', hvAllDsh: 'All DSH plugins ({n}) →', hvAll: 'All DSH plugins', hvAllNote: 'Everything the DSH Host loads, not only your harness.', hvNoBundles: 'Bundle list unavailable (plugin management is off); showing agent presets only.', hvUsedOf: 'used', hvNotUsed: 'not used yet', hvLive: 'running in a session', hvSource: 'Source', hvOverrides: 'Changes {n} built-in row(s)', k_own: 'Your bundle', k_dsh: 'Optional DSH bundle', k_base: 'DSH base', k_preset: 'Agent preset', hvTotalHow: '{total} = {modules} distinct modules from {entries} Loader entries (repeated modules counted once) + {presetOnly} modules that only appear inside agent presets. Active = loaded and alive, not necessarily doing work now.', hvTotalHint: 'Non-group entries of the Host Loader', spUsed: 'plugins used', spNoneUsed: 'No plugin at this station has been called in this session yet.', spShowIdle: 'Show {count} more plugins not used yet', spHideIdle: 'Show only used plugins', spTitle: 'Plugins at {station}', spObserved: 'events observed', spNoCalls: 'no calls', spNone: 'No loaded plugin is linked to this station.', spUnattributed: '{count} retained tool calls here could not be linked to a loaded plugin.', spHint: 'Click a plugin for its full detail. Counts cover retained rows of this session at this station; status comes from the Host inventory.',
        ph_active: 'Active', ph_pending: 'Pending', ph_loading: 'Loading', ph_failed: 'Failed', ph_unloading: 'Unloading', ph_none: 'Not mounted', ph_disabled: 'Disabled',
        ly_local: 'Outside DSH', ly_agent: 'Agent loop', ly_llm: 'Model providers', ly_tools: 'Tools & capabilities', ly_session: 'Session & logs', ly_ui: 'Client UI', ly_api: 'Host API', ly_host: 'Host runtime', ly_experimental: 'Experimental', ly_core: 'Core services',
        ly_local_d: '@local bundles and any module not shipped as @deepseek-ai', ly_agent_d: 'Agent, subagents, prompts, compaction, goals', ly_llm_d: 'LLM clients, retry, token meter', ly_tools_d: 'Tools the model can call, MCP, skills', ly_session_d: 'Session storage, projections, telemetry', ly_ui_d: 'Panels and widgets in this window', ly_api_d: 'Remote controllers for the client', ly_host_d: 'Host server, runners, inventory', ly_experimental_d: 'Opt-in experimental features', ly_core_d: 'Storage, sandbox, settings, utilities',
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
        viewMap: 'Bản đồ', pmKindMore: 'thêm {n}', pmKindLess: 'thu gọn', pmKindMoreHint: 'Hiện {n} plugin còn lại của loại này', pmToolsMore: '+{n} tool · xem hết', pmToolsLess: 'Thu gọn tool', pmCatFiles: 'File', pmCatShell: 'Shell', pmCatWeb: 'Web', pmCatSkills: 'Skill', pmCatYou: 'Bạn', pmCatOther: 'Khác', pmControlBand: 'Điều khiển harness · không làm task', pmTierUser: 'Người dùng', pmTierHarness: 'Harness · model', pmPhaseModel: 'Đang gọi model · bước {s}', pmPhaseTool: 'Đang chạy {tool} · {plugin}', pmPhaseTools: 'Đang chạy {n} tool song song', pmPhaseCompact: 'Đang nén ngữ cảnh', pmPhaseRetry: 'Chờ gọi lại model', pmPhaseContext: 'Đang nạp ngữ cảnh cho model', pmPhaseHandoff: 'Đang chuyển kết quả tool cho model', pmPhaseIdle: 'Chờ yêu cầu tiếp theo của bạn', pmJobs: 'Việc không dùng plugin', pmPlugins: 'Plugin đã gọi', pmJobOwn: 'Harness tự làm, không qua plugin', pmTimes: 'lần', pmJobNone: 'chưa có', pmJobModel: 'Gọi model', pmJobContext: 'Nạp ngữ cảnh', pmJobMemory: 'Nén ngữ cảnh', pmJobRetry: 'Gọi lại model', pmJobModelHint: 'Mỗi bước, harness gửi ngữ cảnh cho model rồi đọc lại câu trả lời hoặc các tool model yêu cầu.', pmJobContextHint: 'Harness chèn thêm ngữ cảnh hệ thống, quy tắc, thời gian và skill vào những gì model đọc.', pmJobMemoryHint: 'Khi ngữ cảnh quá dài, harness nén nó thành bản tóm tắt để phiên làm việc tiếp tục được.', pmJobRetryHint: 'Khi yêu cầu gửi model bị lỗi, harness chờ rồi gửi lại.', viewHarness: 'Harness', hvFrame: 'Khung harness', hvRefresh: 'Làm mới', hvLoading: 'Đang đọc danh sách plugin…', hvError: 'Không đọc được danh sách plugin từ Host.', hvRetry: 'Thử lại', hvUpdated: 'Ảnh chụp', hvPlugins: 'plugin', hvLoader: 'Mục Loader', hvPresets: 'Agent preset', hvDefault: 'mặc định', hvBroken: 'lỗi', hvFailedList: 'Plugin cần chú ý', hvSearch: 'Lọc plugin', hvEmpty: 'Không có plugin phù hợp.', hvModule: 'Module', hvLayer: 'Tầng', hvPhase: 'Trạng thái', hvEntries: 'Mục Loader', hvInPresets: 'Có trong preset', hvTools: 'Tool mà plugin đăng ký', hvUsage: 'Hoạt động trong phiên này', hvCalls: 'lượt gọi', hvErrors: 'lỗi', hvLast: 'gần nhất', hvShared: 'Có nhiều plugin đang nạp có thể đăng ký tool này; lượt gọi được tính cho từng plugin.', hvNoUsage: 'Chưa ghi nhận lượt gọi tool nào của plugin này trong phiên.', hvNoTools: 'Không có tool model đã biết. Plugin có thể cung cấp service, UI hoặc ngữ cảnh.', hvDiagnostic: 'Lỗi khởi động', hvConditional: 'có điều kiện', hvEnabled: 'bật', hvDisabledLabel: 'tắt', hvNotMounted: 'chưa nằm trong composition đang chạy', hvSnapshotHint: 'Ảnh chụp chỉ đọc từ pluginInventory/list. Không bật/tắt hay cài plugin.', hvRecent: 'Lượt gọi gần đây', viewStations: 'Trạm', pmFilter: 'Plugin', pmToolsOf: 'Tool của {name}', pmOther: 'Tool khác', pmHarness: 'Harness', pmThinking: 'model đang suy nghĩ…', pmIdle: 'đang chờ', pmAria: 'Bản đồ plugin: harness và các plugin nó đã dùng', pmMore: '+{n} plugin khác (xem tab Harness)', pmEmpty: 'Phiên này chưa gọi plugin nào', pmClose: 'Đóng', pmTools: 'Tool đã gọi', pmWork: 'Việc đã làm', pmOpenDetail: 'Xem đầy đủ thông tin plugin →', pmYou: 'Bạn', pmYouHint: 'Yêu cầu của bạn được gửi tới harness và model của nó', pmRequest: 'đang gửi yêu cầu…', pmModel: 'model', pmFileNow: 'đang xử lý', pmKindTool: 'tool', pmKindFile: 'file', pmKindSkill: 'skill', pmKindTarget: 'target', pmKindAgent: 'subagent', pmKindPlugin: 'plugin', pmGroup: '+{n} plugin', pmControlHint: 'Plugin điều khiển: thay đổi cấu hình harness (bật/tắt, cài/gỡ plugin) hoặc xem trạng thái runtime. Nó không gọi plugin khác.', pmReconfig: 'đã cấu hình lại', pmNameManager: 'Cấu hình plugin', pmNameMarket: 'Chợ plugin', pmNameInspect: 'Soi runtime', pmGroupHint: '{n} plugin khác được dùng sau trong phiên: bấm để xem', pmLogStatus: 'Trạng thái', pmLogAction: 'Việc đã làm', pmLogTarget: 'Đối tượng', pmLogStart: 'Bắt đầu', pmLogEnd: 'Kết thúc', pmLogDur: 'Thời gian chạy', pmLogWhere: 'Vị trí', pmLogOrder: 'lượt thứ {n}/{m} trong bước này', pmLogModel: 'Bước model', pmLogId: 'Mã lượt gọi', pmLogSame: 'Các lượt gọi khác cùng bước', pmLogAlone: 'Đây là lượt gọi tool duy nhất trong bước này.', pmLogPrivacy: 'Tham số và kết quả không được ghi lại: chỉ lưu tóm tắt việc làm và tên file.', pmPickTool: 'Bấm vào một tool để xem nhật ký của nó', pmToolLog: 'Nhật ký gọi', pmLogPartial: 'Hiện {n} lượt gần nhất trong {m} lượt gọi của phiên', pmNoLog: 'Không còn lượt gọi nào của tool này trong nhật ký gần đây.', pmNeedRestart: 'Phần chạy nền của Harness Map đang là bản cũ, chưa lưu nhật ký riêng cho từng tool. Hãy khởi động lại DeepSeek Harness để nạp bản mới; phiên sẽ được dựng lại kèm nhật ký.', pmOfPlugin: 'tool của', pmAvg: 'TB mỗi lượt', pmStOk: 'xong', pmStError: 'lỗi', pmStOther: 'không rõ', hvBack: 'Quay lại', hvSharedTag: 'tool dùng chung', hvWhere: 'Được nạp ở đâu', hvUsedGroup: 'Được gọi', hvIdleGroup: 'Chưa được gọi', hvShowIdle: 'Hiện {n} plugin chưa được gọi', hvStatInHarness: 'trong harness', hvStatUsed: 'được gọi', hvTagOwn: 'của bạn', hvTagDsh: 'DSH tùy chọn', hvMore: 'Khác', hvMine: 'Harness của bạn', hvMineHow: 'DSH + {own} bundle của bạn + {dsh} bundle DSH tùy chọn · agent preset mặc định: {preset}', hvUsedNow: 'Đang dùng trong phiên này', hvUsedNone: 'Phiên này chưa gọi tool nào.', hvParts: 'Thành phần harness', hvBase: 'Nền DSH (có sẵn, không phải bạn chọn)', hvOtherPresets: 'Agent preset khác', hvAllDsh: 'Xem tất cả plugin của DSH ({n}) →', hvAll: 'Tất cả plugin DSH', hvAllNote: 'Mọi thứ Host DSH nạp, không chỉ harness của bạn.', hvNoBundles: 'Không đọc được danh sách bundle (quản lý plugin đang tắt); chỉ hiện agent preset.', hvUsedOf: 'được gọi', hvNotUsed: 'chưa được gọi', hvLive: 'đang chạy trong phiên', hvSource: 'Nguồn', hvOverrides: 'Thay đổi {n} mục có sẵn', k_own: 'Bundle của bạn', k_dsh: 'Bundle DSH tùy chọn', k_base: 'Nền DSH', k_preset: 'Agent preset', hvTotalHow: '{total} = {modules} module khác nhau từ {entries} mục Loader (module lặp lại chỉ tính một lần) + {presetOnly} module chỉ có trong agent preset. Đã nạp = plugin đang active trong runtime, không có nghĩa là đang xử lý việc.', hvTotalHint: 'Các mục không phải nhóm trong Loader của Host', spUsed: 'plugin được dùng', spNoneUsed: 'Chưa có plugin nào ở trạm này được gọi trong phiên.', spShowIdle: 'Hiện thêm {count} plugin chưa được dùng', spHideIdle: 'Chỉ hiện plugin được dùng', spTitle: 'Plugin ở trạm {station}', spObserved: 'sự kiện đã ghi nhận', spNoCalls: 'chưa gọi', spNone: 'Không có plugin đang nạp nào gắn với trạm này.', spUnattributed: '{count} lượt gọi tool còn lưu ở trạm này không gắn được với plugin đang nạp.', spHint: 'Bấm vào plugin để xem đầy đủ chi tiết. Số lượt tính trên các dòng còn lưu của phiên tại trạm này; trạng thái lấy từ inventory của Host.',
        ph_active: 'Đã nạp', ph_pending: 'Đang chờ', ph_loading: 'Đang nạp', ph_failed: 'Lỗi', ph_unloading: 'Đang gỡ', ph_none: 'Chưa mount', ph_disabled: 'Đã tắt',
        ly_local: 'Ngoài bộ DSH', ly_agent: 'Vòng lặp agent', ly_llm: 'Nhà cung cấp model', ly_tools: 'Tool & năng lực', ly_session: 'Phiên & log', ly_ui: 'Giao diện client', ly_api: 'API của Host', ly_host: 'Runtime Host', ly_experimental: 'Thử nghiệm', ly_core: 'Dịch vụ lõi',
        ly_local_d: 'Bundle @local và mọi module không thuộc @deepseek-ai', ly_agent_d: 'Agent, subagent, prompt, compaction, goal', ly_llm_d: 'LLM client, retry, đếm token', ly_tools_d: 'Tool model gọi được, MCP, skill', ly_session_d: 'Lưu phiên, projection, telemetry', ly_ui_d: 'Panel và widget trong cửa sổ', ly_api_d: 'Controller Remote cho client', ly_host_d: 'Server Host, runner, inventory', ly_experimental_d: 'Tính năng thử nghiệm tùy chọn', ly_core_d: 'Lưu trữ, sandbox, settings, tiện ích',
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
  // Harness inventory view model: harness frame -> plugin layers -> one plugin.
// Input is DSH's read-only pluginInventory/list snapshot plus the reduced harnessMap rows.
// Nothing here mutates plugins; tool ownership comes from an explicit table verified against
// DSH 0.2.2-rc.5 package sources, never from command text or guesses.

const LAYERS = ['local', 'agent', 'llm', 'tools', 'session', 'ui', 'api', 'host', 'experimental', 'core'];

function layerOf(moduleName) {
  const name = typeof moduleName === 'string' ? moduleName : '';
  if (!name.startsWith('@deepseek-ai/')) return 'local';
  const short = name.slice('@deepseek-ai/'.length);
  if (/^dsh-experimental-/.test(short)) return 'experimental';
  if (/^dsh-client-/.test(short)) return 'ui';
  if (/^dsh-(?:tool-|tools$|mcp-|skill|web(?:-|$)|bash|pwsh|terminal|fs(?:-|$)|shell|subprocess|computer-use|cua|office-kit)/.test(short)) return 'tools';
  if (/^dsh-(?:llm|token-meter|deepseek-llm)/.test(short)) return 'llm';
  if (/^dsh-(?:agent|subagent|compaction|system-prompt|goal|plan-mode|workflow|persona|schedule|repeat-tool|time-context|tmux-context|harness-dev-context)/.test(short)) return 'agent';
  if (/^dsh-session/.test(short)) return 'session';
  if (/^dsh-api-/.test(short)) return 'api';
  if (/^dsh-host-|^dsh-cordis-|^dsh-desktop-|^dsh-hmr$/.test(short)) return 'host';
  return 'core';
}

function shortName(moduleName) {
  const name = typeof moduleName === 'string' ? moduleName : '';
  const unscoped = name.startsWith('@') && name.includes('/') ? name.slice(name.indexOf('/') + 1) : name;
  return unscoped.replace(/^cordis:/, '').replace(/^cordis-plugin-/, '').replace(/^dsh-(?:host-|client-)?/, '') || name;
}

// Tool name -> packages that register it (DSH 0.2.2-rc.5). Several candidates mean the profile picks one;
// the inventory then tells which candidate is actually loaded.
const D = name => `@deepseek-ai/${name}`;
const TOOL_OWNERS = {
  read: [D('dsh-tool-fs')], read_image: [D('dsh-tool-fs')], write: [D('dsh-tool-fs')], edit: [D('dsh-tool-fs')], apply_patch: [D('dsh-tool-fs')],
  glob: [D('dsh-tool-fs-search')], grep: [D('dsh-tool-fs-search')],
  bash: [D('dsh-tool-bash'), D('dsh-tool-bash-persistent')], pwsh: [D('dsh-tool-pwsh'), D('dsh-tool-pwsh-persistent')],
  terminal_open: [D('dsh-tool-terminal')], terminal_read: [D('dsh-tool-terminal')], terminal_signal: [D('dsh-tool-terminal')], terminal_close: [D('dsh-tool-terminal')], terminal_list: [D('dsh-tool-terminal')],
  web_fetch: [D('dsh-tool-web')], web_search: [D('dsh-tool-web')],
  subagent: [D('dsh-tool-subagent')], subagent_fork: [D('dsh-tool-subagent')], subagent_codex: [D('dsh-tool-subagent')], subagent_claude_code: [D('dsh-tool-subagent')], list_subagent_models: [D('dsh-tool-subagent')],
  list_agents: [D('dsh-tool-subagent-control')], send_message: [D('dsh-tool-subagent-control')], wait_agent: [D('dsh-tool-subagent-control')],
  workflow: [D('dsh-tool-workflow')], job_list: [D('dsh-tool-jobs')], job_output: [D('dsh-tool-jobs')], job_kill: [D('dsh-tool-jobs')],
  skill: [D('dsh-tool-skill')], ask_user_question: [D('dsh-tool-ask-user')], todo_write: [D('dsh-tool-todo')], present: [D('dsh-tool-present')],
  plugin_manager: [D('dsh-plugin-manager')], plugin_market: [D('dsh-plugin-market')],
  cordis_inspect_list: [D('dsh-tool-cordis')], cordis_inspect_query: [D('dsh-tool-cordis')],
  create_goal: [D('dsh-tool-goal')], get_goal: [D('dsh-tool-goal')], update_goal: [D('dsh-tool-goal')],
  schedule_create: [D('dsh-tool-schedule')], schedule_edit: [D('dsh-tool-schedule')], schedule_list: [D('dsh-tool-schedule')], schedule_view: [D('dsh-tool-schedule')],
  create_worktree: [D('dsh-experimental-tool-worktree')], working_directory: [D('dsh-tool-working-directory')],
  load_workspace_dependencies: [D('dsh-tool-workspace-dependencies')],
};
const MCP_OWNERS = [D('dsh-mcp-client'), D('dsh-mcp-manager')];

function toolOwners(tool) {
  if (typeof tool !== 'string') return [];
  if (Object.hasOwn(TOOL_OWNERS, tool)) return TOOL_OWNERS[tool];
  return tool === 'mcp__*' ? MCP_OWNERS : [];
}

const PHASES = ['active', 'pending', 'loading', 'failed', 'unloading', 'none'];
const phaseOf = entry => entry.enabled === false ? 'disabled' : entry.fiberPhase ?? 'none';

function emptyCounts() { return Object.fromEntries([...PHASES, 'disabled', 'total'].map(key => [key, 0])); }

// Plugin key: the module name; Loader rows and preset rows of one module merge into one plugin.
function harnessModel(snapshot, rows = [], toolTotals = null) {
  const entries = Array.isArray(snapshot?.entries) ? snapshot.entries : [];
  const presets = Array.isArray(snapshot?.agentPresets) ? snapshot.agentPresets : [];
  const plugins = new Map();
  const add = (row, source, preset) => {
    if (!row || typeof row.moduleName !== 'string') return;
    const key = row.moduleName;
    let plugin = plugins.get(key);
    if (!plugin) {
      plugin = { key, moduleName: row.moduleName, title: row.meta?.title, description: row.meta?.description, layer: layerOf(row.moduleName), loader: [], presets: [], tools: [], usage: null };
      plugins.set(key, plugin);
    }
    if (plugin.title === undefined && row.meta?.title !== undefined) plugin.title = row.meta.title;
    if (plugin.description === undefined && row.meta?.description !== undefined) plugin.description = row.meta.description;
    if (source === 'loader') plugin.loader.push({ entryId: row.entryId, enabled: row.enabled !== false, fiberPhase: row.fiberPhase ?? null, diagnostic: typeof row.diagnostic === 'string' ? row.diagnostic : null });
    else plugin.presets.push({ id: preset.id, name: preset.name ?? preset.id, isDefault: preset.isDefault === true, entryId: row.entryId ?? null, enabled: row.enabled, condition: row.condition ?? null, fiberPhase: row.fiberPhase ?? null });
  };
  for (const entry of entries) add(entry, 'loader');
  for (const preset of presets) for (const row of Array.isArray(preset?.rows) ? preset.rows : []) add(row, 'preset', preset);

  // Effective phase: worst live state across Loader rows and live preset rows.
  for (const plugin of plugins.values()) {
    const states = [...plugin.loader.map(item => item.enabled ? item.fiberPhase ?? 'none' : 'disabled'), ...plugin.presets.map(item => item.enabled === false ? 'disabled' : item.fiberPhase ?? 'none')];
    plugin.phase = ['failed', 'loading', 'pending', 'unloading', 'active', 'none', 'disabled'].find(state => states.includes(state)) ?? 'none';
    plugin.diagnostic = plugin.loader.find(item => item.diagnostic)?.diagnostic ?? null;
  }

  // Tool usage. Calls and errors come from the whole-session per-tool counters (`toolTotals`) when given;
  // running calls, last call and recent calls come from the retained rows. Without totals, rows are counted.
  const ownersOf = tool => {
    const candidates = toolOwners(tool).filter(name => plugins.has(name));
    const live = candidates.filter(name => ['active', 'loading', 'pending'].includes(plugins.get(name).phase));
    return live.length ? live : candidates;
  };
  const usage = new Map();
  const entry = name => usage.get(name) ?? usage.set(name, { calls: 0, running: 0, errors: 0, last: null, tools: new Set(), recent: [], shared: false }).get(name);
  const counted = toolTotals !== null && typeof toolTotals === 'object';
  if (counted) for (const [tool, total] of Object.entries(toolTotals)) {
    if (!total || !(total.calls > 0)) continue;
    const owners = ownersOf(tool);
    for (const name of owners) { const item = entry(name); item.calls += total.calls; item.errors += total.errors ?? 0; item.tools.add(tool); if (owners.length > 1) item.shared = true; }
  }
  for (const row of Array.isArray(rows) ? rows : []) {
    if (row?.kind !== 'tool' || typeof row.tool !== 'string') continue;
    const owners = ownersOf(row.tool);
    for (const name of owners) {
      const item = entry(name);
      if (!counted) { item.calls++; if (row.status === 'error') item.errors++; }
      if (row.status === 'running') item.running++;
      if (item.last === null || row.start > item.last) item.last = row.start;
      item.tools.add(row.tool); if (owners.length > 1) item.shared = true;
      item.recent.push(row);
    }
  }
  for (const [name, item] of usage) {
    const plugin = plugins.get(name);
    plugin.usage = { calls: Math.max(item.calls, item.recent.length), running: item.running, errors: item.errors, last: item.last, shared: item.shared, tools: [...item.tools].sort(), recent: item.recent.slice(-8).reverse() };
  }
  for (const plugin of plugins.values()) plugin.tools = Object.keys(TOOL_OWNERS).filter(tool => TOOL_OWNERS[tool].includes(plugin.moduleName));
  for (const name of MCP_OWNERS) if (plugins.has(name)) plugins.get(name).tools = ['mcp__*'];

  const list = [...plugins.values()];
  const layers = LAYERS.map(id => {
    const items = list.filter(plugin => plugin.layer === id);
    const counts = emptyCounts();
    for (const plugin of items) { counts.total++; counts[plugin.phase] = (counts[plugin.phase] ?? 0) + 1; }
    return { id, plugins: items, counts, running: items.reduce((sum, plugin) => sum + (plugin.usage?.running ?? 0), 0), calls: items.reduce((sum, plugin) => sum + (plugin.usage?.calls ?? 0), 0) };
  }).filter(layer => layer.plugins.length > 0);
  const totals = emptyCounts();
  for (const plugin of list) { totals.total++; totals[plugin.phase] = (totals[plugin.phase] ?? 0) + 1; }
  return {
    layers, plugins: list, totals,
    presets: presets.map(preset => ({ id: preset.id, name: preset.name ?? preset.id, isDefault: preset.isDefault === true, broken: preset.broken ?? null, size: Array.isArray(preset.rows) ? preset.rows.length : 0 })),
    managementAvailable: snapshot?.managementAvailable === true,
    loaderEntries: entries.length,
    // How the plugin total is built: unique Loader modules, plus modules that appear only in preset compositions.
    loaderModules: new Set(entries.map(entry => entry.moduleName)).size,
    presetOnly: list.filter(plugin => plugin.loader.length === 0).length,
  };
}

// Station -> packages that implement it, for plugins that serve a station without a model tool call
// (LLM clients, compaction, context providers). Matched on the unscoped package name; client UI is excluded.
const STATION_PACKAGES = {
  you: [/^dsh-tool-(?:ask-user|todo|goal|schedule|present)$/, /^dsh-(?:user-questions|goal(?:-|$)|schedule$)/],
  model: [/^dsh-llm(?:-|$)/, /^dsh-agent-loop$/, /^dsh-agent-default-model$/, /^dsh-token-meter$/, /^dsh-deepseek-llm/],
  memory: [/^dsh-compaction(?:-|$)/, /^dsh-session-checkpoint-policy$/, /^dsh-command-compact$/],
  files: [/^dsh-tool-(?:fs|fs-search|working-directory|str-replace-editor)$/, /^dsh-fs(?:-|$)/, /tool-worktree$/],
  shell: [/^dsh-tool-(?:bash|bash-persistent|pwsh|pwsh-persistent|terminal)$/, /^dsh-(?:bash|pwsh|terminal|shell|subprocess)(?:-|$)/],
  network: [/^dsh-tool-web$/, /^dsh-web-(?:fetch|search)/, /^dsh-mcp-/, /^dsh-plugin-market$/, /^dsh-http-proxy$/],
  browser: [/^dsh-(?:computer-use|cua)(?:-|$)/],
  agents: [/^dsh-tool-(?:subagent|subagent-control|workflow|jobs|agent-team)$/, /^dsh-(?:subagent|workflow|jobs|agent-team)(?:-|$)/],
  skills: [/^dsh-tool-skill$/, /^dsh-skill(?:-|$)/],
  hooks: [/^dsh-(?:agent-instructions|system-prompt|time-context|tmux-context|harness-dev-context|persona|repeat-tool-reminder|tool-cordis)$/, /^dsh-plugin-manager$/],
  other: [],
};

// Plugins behind one map station: owners of tool calls observed there, plus packages that implement the station.
// Usage is scoped to the station's retained rows.
function stationPlugins(snapshot, station, rows = [], totals = null) {
  const scoped = (Array.isArray(rows) ? rows : []).filter(row => row?.station === station);
  const scopedTotals = totals && typeof totals === 'object' ? Object.fromEntries(Object.entries(totals).filter(([, total]) => total?.station === station)) : null;
  const model = harnessModel(snapshot, scoped, scopedTotals);
  const patterns = STATION_PACKAGES[station] ?? [];
  const rank = { failed: 0, loading: 1, pending: 1, unloading: 1, active: 2, none: 3, disabled: 4 };
  const plugins = model.plugins
    .filter(plugin => plugin.usage || (plugin.layer !== 'ui' && patterns.some(pattern => pattern.test(shortPackage(plugin.moduleName)))))
    .sort((a, b) => (b.usage?.running ?? 0) - (a.usage?.running ?? 0) || (b.usage?.calls ?? 0) - (a.usage?.calls ?? 0) || rank[a.phase] - rank[b.phase] || a.moduleName.localeCompare(b.moduleName));
  const status = { running: 0, success: 0, error: 0, cancelled: 0, unknown: 0 };
  for (const row of scoped) if (Object.hasOwn(status, row.status)) status[row.status]++;
  // Tool calls no loaded plugin could be linked to (unknown tool names, or owner not in the inventory).
  const loaded = new Set(model.plugins.map(plugin => plugin.moduleName));
  const unattributed = scoped.filter(row => row.kind === 'tool' && !toolOwners(row.tool).some(name => loaded.has(name))).length;
  return { plugins, status, retained: scoped.length, unattributed };
}
function shortPackage(moduleName) { return moduleName.startsWith('@deepseek-ai/') ? moduleName.slice('@deepseek-ai/'.length) : moduleName; }

// Map badges per station: only plugins that served a tool call in this session are drawn.
// Up to `max` get a named badge with their call count; further used plugins fold into "+N".
function mapPlugins(snapshot, rows = [], max = 2, totals = null) {
  const out = {};
  for (const station of Object.keys(STATION_PACKAGES)) {
    const used = stationPlugins(snapshot, station, rows, totals).plugins.filter(plugin => plugin.usage?.calls > 0)
      .sort((a, b) => b.usage.running - a.usage.running || b.usage.calls - a.usage.calls);
    const chips = used.slice(0, max);
    const labels = badgeLabels(chips.map(plugin => plugin.moduleName));
    out[station] = {
      chips: chips.map((plugin, index) => ({ key: plugin.key, moduleName: plugin.moduleName, abbr: labels[index], phase: plugin.phase, calls: plugin.usage.calls, running: plugin.usage.running, errors: plugin.usage.errors })),
      more: used.length - chips.length,
      total: used.length,
    };
  }
  return out;
}
// Readable short names: drop the dsh-/tool-/experimental- prefixes, keep up to 8 characters,
// and fall back to more of the name when two badges of one station would read the same.
function badgeLabels(moduleNames) {
  const base = moduleNames.map(name => shortName(name).replace(/^(?:tool|experimental|client-ui)-/, ''));
  const short = base.map(name => name.split('-')[0].slice(0, 8));
  return short.map((label, index) => short.indexOf(label) !== short.lastIndexOf(label) ? base[index].slice(0, 10) : label);
}
function badgeText(moduleName) { return badgeLabels([moduleName])[0]; }

// ---- Personal harness: the user's profile composition, not every DSH plugin. ----
// A harness = DSH + its plugin set (as harness-bench defines it): the bundles the profile selects, in order,
// plus the agent presets that give sessions their model-facing plugins. `bundles` is pluginManager/listBundles.
const BASE_BUNDLES = new Set(['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app', '@deepseek-ai/dsh-headless']);
function bundleKind(bundle) {
  if (BASE_BUNDLES.has(bundle?.name)) return 'base';
  if (bundle?.official === true || /^@deepseek-ai\//.test(bundle?.name ?? '')) return 'dsh';
  return 'own';
}

function personalHarness(snapshot, bundles, rows = [], toolTotals = null) {
  const model = harnessModel(snapshot, rows, toolTotals);
  const byModule = new Map(model.plugins.map(plugin => [plugin.moduleName, plugin]));
  const byEntry = new Map();
  for (const plugin of model.plugins) for (const item of plugin.loader) byEntry.set(item.entryId, plugin);
  // `members` = [{plugin, phase}] where phase is the plugin's state inside this component (its Loader row or preset row).
  const summarize = (component, members) => {
    const phases = {};
    for (const member of members) if (member.plugin && !(member.plugin.key in phases)) phases[member.plugin.key] = member.phase ?? member.plugin.phase;
    const unique = [...new Map(members.filter(member => member.plugin).map(member => [member.plugin.key, member.plugin])).values()];
    const counts = emptyCounts();
    for (const plugin of unique) { counts.total++; counts[phases[plugin.key]] = (counts[phases[plugin.key]] ?? 0) + 1; }
    const used = unique.filter(plugin => plugin.usage?.calls > 0);
    return { ...component, plugins: unique, phases, counts, used: used.length, calls: used.reduce((sum, plugin) => sum + plugin.usage.calls, 0), running: unique.reduce((sum, plugin) => sum + (plugin.usage?.running ?? 0), 0), errors: used.reduce((sum, plugin) => sum + plugin.usage.errors, 0), failed: counts.failed };
  };
  const components = [];
  const selected = (Array.isArray(bundles) ? bundles : []).filter(bundle => bundle?.enabled === true);
  for (const bundle of selected) {
    const plugins = (Array.isArray(bundle.rows) ? bundle.rows : []).map(row => {
      const plugin = (row.entryId && byEntry.get(row.entryId)) ?? byModule.get(row.moduleName);
      const entry = plugin?.loader.find(item => item.entryId === row.entryId);
      return { plugin, phase: entry ? (entry.enabled ? entry.fiberPhase ?? 'none' : 'disabled') : row.entryId ? undefined : 'none' };
    });
    components.push(summarize({ id: 'bundle:' + bundle.name, kind: bundleKind(bundle), name: bundle.name, title: bundle.meta?.title, description: bundle.meta?.description ?? bundle.description, version: bundle.version ?? null, source: bundle.source ?? null, overrides: Array.isArray(bundle.overrides) ? bundle.overrides.length : 0, error: bundle.error?.message ?? null }, plugins));
  }
  for (const preset of Array.isArray(snapshot?.agentPresets) ? snapshot.agentPresets : []) {
    const presetRows = Array.isArray(preset.rows) ? preset.rows : [];
    const plugins = presetRows.map(row => ({ plugin: byModule.get(row.moduleName), phase: row.enabled === false ? 'disabled' : row.fiberPhase ?? 'none' }));
    // A preset is live when some session composed it: its rows then carry root-fiber phases.
    components.push(summarize({ id: 'preset:' + preset.id, kind: 'preset', name: preset.id, title: preset.name ?? preset.id, isDefault: preset.isDefault === true, live: presetRows.some(row => row.fiberPhase !== null && row.fiberPhase !== undefined), broken: preset.broken ?? null, overrides: 0 }, plugins));
  }
  const order = { own: 0, preset: 1, dsh: 2, base: 3 };
  components.sort((a, b) => order[a.kind] - order[b.kind] || (a.kind === 'preset' ? (b.isDefault - a.isDefault) || (b.live - a.live) : 0));
  const memberOf = new Map();
  for (const component of components) for (const plugin of component.plugins) memberOf.set(plugin.key, [...(memberOf.get(plugin.key) ?? []), component.id]);
  const used = model.plugins.filter(plugin => plugin.usage?.calls > 0).sort((a, b) => b.usage.running - a.usage.running || b.usage.calls - a.usage.calls);
  return {
    components, memberOf, used,
    plugins: model.plugins,
    bundlesKnown: Array.isArray(bundles),
    counts: Object.fromEntries(['own', 'preset', 'dsh', 'base'].map(kind => [kind, components.filter(component => component.kind === kind).length])),
    defaultPreset: components.find(component => component.kind === 'preset' && component.isDefault)?.name ?? null,
  };
}

// ---- Plugin map: the harness at the centre, the plugins this session used around it, their tools on demand. ----
// Works without the inventory too: tool owners then come from the static TOOL_OWNERS table.
const GROUP_KEY = '+more';
// Tools that configure or inspect the harness itself rather than do the task: they turn plugins on and off, install
// them, or read the runtime. Their plugins are drawn as control plugins, so they are not read as calling other plugins.
const CONTROL_TOOLS = new Set(['plugin_manager', 'plugin_market', 'cordis_inspect_list', 'cordis_inspect_query']);
// plugin_manager actions that change which plugins the harness runs.
// Role names for control plugins: their package names ("plugin manager") read as if they ran the other plugins.
const CONTROL_NAMES = { [D('dsh-plugin-manager')]: 'pmNameManager', [D('dsh-plugin-market')]: 'pmNameMarket', [D('dsh-tool-cordis')]: 'pmNameInspect' };
const RECONFIG_ACTIONS = new Set(['Change plugin activation', 'Change bundle activation', 'Install plugin bundle', 'Remove plugin bundle']);
function pluginGraph(snapshot, rows = [], toolTotals = null, max = 6) {
  const model = snapshot ? harnessModel(snapshot, [], null) : null;
  const known = model ? new Map(model.plugins.map(plugin => [plugin.moduleName, plugin])) : null;
  const ownerOf = tool => {
    if (tool === null || tool === undefined) return 'other';
    const candidates = toolOwners(tool);
    if (!candidates.length) return 'other';
    if (!known) return candidates[0];
    const present = candidates.filter(name => known.has(name));
    const live = present.filter(name => ['active', 'loading', 'pending'].includes(known.get(name).phase));
    return live[0] ?? present[0] ?? candidates[0];
  };
  const tools = new Map();
  const toolEntry = tool => tools.get(tool) ?? tools.set(tool, { tool, station: null, calls: 0, running: 0, errors: 0, last: null, first: Infinity, recent: [] }).get(tool);
  const counted = toolTotals !== null && typeof toolTotals === 'object';
  if (counted) for (const [tool, total] of Object.entries(toolTotals)) if (total?.calls > 0) { const item = toolEntry(tool); item.calls = total.calls; item.errors = total.errors ?? 0; item.station = total.station ?? null; if (Number.isFinite(total.first)) item.first = total.first; }
  for (const row of Array.isArray(rows) ? rows : []) {
    if (row?.kind !== 'tool') continue;
    const key = row.tool ?? null;
    const item = toolEntry(key);
    item.station ??= row.station ?? null;
    if (!counted || key === null) { item.calls++; if (row.status === 'error') item.errors++; }
    if (row.status === 'running') item.running++;
    if (item.last === null || row.start > item.last) item.last = row.start;
    item.recent.push(row);
    if (Number.isFinite(row.seq)) item.first = Math.min(item.first, row.seq);
  }
  const nodes = new Map();
  for (const item of tools.values()) {
    if (!(item.calls > 0) && !(item.running > 0)) continue;
    item.calls = Math.max(item.calls, item.recent.length);
    item.recent = item.recent.slice(-8).reverse();
    const owner = ownerOf(item.tool);
    // The map shows plugins only: calls whose plugin cannot be named are left to the feed.
    if (owner === 'other') continue;
    const plugin = known?.get(owner);
    const node = nodes.get(owner) ?? nodes.set(owner, { key: owner, moduleName: owner === 'other' ? null : owner, title: plugin?.title, phase: plugin?.phase ?? (owner === 'other' ? 'none' : 'active'), layer: owner === 'other' ? 'core' : layerOf(owner), calls: 0, running: 0, errors: 0, last: null, tools: [], recent: [] }).get(owner);
    node.calls += item.calls; node.running += item.running; node.errors += item.errors;
    if (item.last !== null && (node.last === null || item.last > node.last)) node.last = item.last;
    node.first = Math.min(node.first ?? Infinity, item.first);
    node.tools.push(item); node.recent.push(...item.recent);
  }
  const list = [...nodes.values()];
  const logs = counted ? toolTotals : {};
  for (const node of list) {
    for (const item of node.tools) {
      // What this tool worked on: files (basenames) and skills (allowlisted names), newest or running first, from its
      // session log and retained rows. Other tools record no target, so they show as the tool alone.
      const files = new Map();
      const seen = new Set();
      for (const call of [...(logs[item.tool]?.log ?? []), ...item.recent]) {
        if (!call?.detail || seen.has(call.id)) continue;
        seen.add(call.id);
        const file = files.get(call.detail) ?? files.set(call.detail, { name: call.detail, calls: 0, running: 0, errors: 0, last: 0 }).get(call.detail);
        file.calls++; if (call.status === 'running') file.running++; if (call.status === 'error') file.errors++;
        file.last = Math.max(file.last, call.start ?? 0);
      }
      item.files = [...files.values()].sort((a, b) => b.running - a.running || b.last - a.last);
      item.kind = item.station === 'agents' ? 'agent' : 'tool';
      item.targetKind = item.station === 'files' ? 'file' : item.station === 'skills' ? 'skill' : 'target';
    }
    const live = node.recent.find(row => row.status === 'running');
    node.now = live ? `${live.tool ?? ''}${live.detail && live.station !== 'files' ? ' · ' + live.detail : ''}` : null;
    node.tools.sort((a, b) => b.running - a.running || b.calls - a.calls);
    // The plugin wears the icon of the station its busiest tool belongs to.
    node.station = [...node.tools].sort((a, b) => b.calls - a.calls)[0]?.station ?? 'hooks';
    for (const item of node.tools) if (CONTROL_TOOLS.has(item.tool)) item.station = 'control';
    node.control = node.tools.length > 0 && node.tools.every(item => CONTROL_TOOLS.has(item.tool));
    if (node.control) node.station = 'control';
    node.recent.sort((a, b) => (b.seq ?? 0) - (a.seq ?? 0));
    node.recent = node.recent.slice(0, 8);
  }
  // Places are stable for the whole session: plugins keep the order they were first used in; a new one joins the end.
  list.sort((a, b) => a.first - b.first || String(a.key).localeCompare(String(b.key)));
  const labels = badgeLabels(list.map(node => node.moduleName ?? 'other'));
  list.forEach((node, index) => { node.label = node.key === 'other' ? null : labels[index]; });
  // Past `max` plugins, the last place becomes a group: the later plugins fold into it and fan out when it is opened.
  let shown = list;
  if (list.length > max) {
    const members = list.slice(max - 1);
    const sum = field => members.reduce((total, node) => total + node[field], 0);
    shown = [...list.slice(0, max - 1), { key: GROUP_KEY, group: true, members, moduleName: null, title: null, label: null, phase: 'active', layer: 'core',
      calls: sum('calls'), running: sum('running'), errors: sum('errors'), last: Math.max(0, ...members.map(node => node.last ?? 0)) || null,
      tools: [], recent: [], station: 'hooks', now: members.find(node => node.now)?.now ?? null, first: members[0].first }];
  }
  return { nodes: shown, all: list, more: list.length - Math.min(list.length, max - (list.length > max ? 1 : 0)), total: list.length, calls: list.reduce((sum, node) => sum + node.calls, 0), running: list.reduce((sum, node) => sum + node.running, 0) };
}

// Sizes for the items under a plugin (names are clipped to nameChars; at most maxItems branches, maxTools tools).
const GRAPH = { size: 480, cx: 240, cy: 204, ring: 140, node: 21, core: 44, user: { x: 240, y: 40, r: 18 },
  arc: 0.6, maxItems: 6, maxTools: 4, maxFiles: 2, pill: 22, gap: 4, toolR: 11, fileR: 9, nameChars: 14,
  view: { x: -82, y: 0, w: 644, h: 540 } };
function toolLabel(tool) { const name = tool.tool === null || tool.tool === undefined ? '?' : tool.tool === 'mcp__*' ? 'mcp' : tool.tool; return name.length > GRAPH.nameChars ? name.slice(0, GRAPH.nameChars - 1) + '…' : name; }
const clip = name => name.length > GRAPH.nameChars ? name.slice(0, GRAPH.nameChars - 1) + '…' : name;
function itemLabel(entry) { return entry.target ? clip(entry.file.name) : toolLabel(entry.tool); }
// Text width of an item's name (10px monospace) or count line (9px), whichever is wider.
function textWidth(entry) { const calls = entry.target ? entry.file.calls : entry.tool.calls; return Math.max(itemLabel(entry).length * 6, (String(calls ?? 0).length + 9) * 5.2); }
function toolTextWidth(tool) { return textWidth({ kind: 'tool', tool }); }
function itemRadius(entry) { return entry.target ? GRAPH.fileR : GRAPH.toolR; }
function pillWidth(tool) { return Math.round(GRAPH.toolR * 2 + 6 + toolTextWidth(tool)); }
// Which children the selected plugin shows: its busiest tools (subagents included), a skill tool followed by its skills.
// With `all`, every tool shows (the map's "+N tools" opened); otherwise the busiest few.
function branchItems(node, all = false) {
  if (node.group) {
    // The group's branches are its plugins, each drawn like a tool: icon, name, calls.
    const items = node.members.slice(0, GRAPH.maxItems).map(member => ({ kind: 'plugin', plugin: member, tool: { tool: member.label, station: member.station, calls: member.calls, running: member.running, errors: member.errors }, depth: 0 }));
    return { items, hidden: Math.max(0, node.members.length - items.length) };
  }
  const items = [];
  const cap = all ? Infinity : GRAPH.maxItems;
  const tools = all ? node.tools : node.tools.slice(0, GRAPH.maxTools);
  for (const tool of tools) {
    if (items.length >= cap) break;
    items.push({ kind: tool.kind ?? (tool.station === 'agents' ? 'agent' : 'tool'), tool, depth: 0 });
    // Files a tool touched stay in its log, not on the map; skills it ran branch off it.
    for (const file of tool.targetKind === 'skill' ? (tool.files ?? []).slice(0, GRAPH.maxFiles) : []) {
      if (items.length >= cap) break;
      items.push({ kind: tool.targetKind ?? 'file', tool, file, depth: 1, target: true });
    }
  }
  const toolsShown = new Set(items.map(item => item.tool)).size;
  return { items, hidden: Math.max(0, node.tools.length - toolsShown) };
}
// ---- Work tree: what the harness is doing, drawn as a tree that spreads out evenly, top-down. ----
// Four tiers, each in its own band: the user, the harness, the jobs it does without any plugin, and the plugins it called.
// The trunk runs straight down the middle; each tier fans its nodes out across the width. The opened plugin's tools
// spread under it. The width is fixed, so opening a branch only grows the tree downward and never rescales it.
const TREE = { w: 440, user: { r: 16 }, core: { r: 26 }, r1: 16, r2: 11, r3: 9, perRow: 6, slot: 70, side: 8,
  drop: 26, label: 28, band: 18, foot: 14, kindMax: 3, row2: 54, head: 22, inset: 4, gap: 10, top: 4, chars: 11 };
const TIERS = ['user', 'core', 'jobs', 'plugins'];
// The kinds of work a plugin does, by the station of its busiest tool; control plugins are a kind of their own.
const CATEGORY = { files: 'files', shell: 'shell', network: 'web', browser: 'web', skills: 'skills', agents: 'skills', you: 'you' };
const CATEGORIES = ['files', 'shell', 'web', 'skills', 'you', 'other'];
const categoryOf = node => node.control ? 'control' : CATEGORY[node.station] ?? 'other';
const JOBS = ['model', 'context', 'memory', 'retry'];
const JOB_STATION = { model: 'model', context: 'hooks', memory: 'memory', retry: 'model' };
const isCompaction = row => String(row.id ?? '').startsWith('compaction:');
function jobOf(row) {
  if (!row) return null;
  if (row.kind === 'model') return 'model';
  if (row.kind === 'retry') return 'retry';
  if (isCompaction(row) || (row.kind === 'context' && row.station === 'memory')) return 'memory';
  if (row.kind === 'context') return 'context';
  return null;
}
// Context is injected at once (it has no running time), so a fresh injection counts as live for a moment.
const FRESH = 2500;
// What the harness is doing now, and the jobs it does without any plugin. Only retained rows: counts are recent ones.
function harnessActivity(rows = [], now = Date.now()) {
  const list = (Array.isArray(rows) ? rows : []).filter(row => row && typeof row === 'object');
  const fresh = row => row.status === 'running' || (row.kind === 'context' && Number.isFinite(row.start) && now - row.start >= 0 && now - row.start < FRESH);
  const jobs = JOBS.map(key => {
    const own = list.filter(row => jobOf(row) === key);
    const live = own.filter(fresh);
    const last = own.at(-1) ?? null;
    return { key, station: JOB_STATION[key], calls: own.length, running: live.length, errors: own.filter(row => row.status === 'error').length, last, live: live.at(-1) ?? null };
  });
  const running = list.filter(row => row.status === 'running');
  const tools = running.filter(row => row.kind === 'tool');
  const model = running.findLast(row => row.kind === 'model') ?? null;
  const job = key => jobs.find(item => item.key === key);
  const lastRow = list.reduce((best, row) => !best || (row.endSeq ?? row.seq ?? 0) > (best.endSeq ?? best.seq ?? 0) ? row : best, null);
  let phase = 'idle';
  if (running.some(isCompaction)) phase = 'compact';
  else if (running.some(row => row.kind === 'retry')) phase = 'retry';
  else if (tools.length) phase = 'tool';
  else if (model) phase = 'model';
  else if (job('context')?.running) phase = 'context';
  // Between a tool's result and the next model step the harness is handing the results back.
  else if (lastRow?.kind === 'tool' && Number.isFinite(lastRow.end) && now - lastRow.end >= 0 && now - lastRow.end < FRESH) phase = 'handoff';
  const at = model ?? tools.at(-1) ?? lastRow;
  return { phase, jobs, tools, model, turn: at?.turn ?? null, step: at?.step ?? null };
}
// `expand.kinds`: the kinds opened to show all their plugins; `expand.tools`: the opened plugin shows all its tools.
function treeLayout(nodes, jobs = [], selected = null, expand = {}) {
  const T = TREE, f = value => value.toFixed(1), cx = T.w / 2;
  // A tree branch: leaves the parent's bottom, eases down and lands on the child's top.
  const curve = (px, py, x, y) => { const m = (py + y) / 2; return `C${f(px)},${f(m)} ${f(x)},${f(m)} ${f(x)},${f(y)}`; };
  const branch = (px, py, x, y) => `M${f(px)},${f(py)} ${curve(px, py, x, y)}`;
  // Even spread across the width; a row with an even count leaves the middle free for the trunk.
  const spread = count => { const slot = (T.w - 2 * T.side) / count; return Array.from({ length: count }, (_, i) => T.side + slot * (i + 0.5)); };
  const tiers = [], rows = [], wires = [];
  let y = T.top, hidden = 0, focus = null;
  const open = key => { tiers.push({ key, top: y }); y += T.head; };
  const close = () => { y += T.inset; tiers.at(-1).bottom = y; y += T.gap; };
  open('user'); const user = { x: cx, y: y + T.user.r, r: T.user.r }; y += 2 * T.user.r; close();
  open('core'); const core = { x: cx, y: y + T.core.r, r: T.core.r }; y += 2 * T.core.r; close();
  const from = { x: cx, y: core.y + core.r };
  if (jobs.length) {
    open('jobs');
    // The trunk drops below the tier's name before it fans out, so branches never cross the label.
    const join = y, cy = y + T.drop + T.r1;
    spread(jobs.length).forEach((x, i) => {
      const job = jobs[i];
      rows.push({ type: 'job', key: 'job:' + job.key, job, x, y: cy, r: T.r1 });
      wires.push({ key: 'job:' + job.key, d: `M${f(from.x)},${f(from.y)} L${f(cx)},${f(join)} ${curve(cx, join, x, cy - T.r1)}`, running: job.running > 0, kind: 'job', dim: selected !== null && selected !== 'job:' + job.key });
    });
    y += T.drop + 2 * T.r1 + T.label; close();
  }
  open('plugins');
  const groups = [], bands = [];
  if (!nodes.length) y += T.drop + 2 * T.r1 + T.label;
  // Work plugins come first, gathered by the kind of work they do (files, shell, web…); within a kind they keep the
  // order they were first used in. Control plugins (they configure or inspect the harness) get their own row below.
  const lines = [];
  let line = [];
  const used = () => line.reduce((sum, part) => sum + part.nodes.length, 0);
  const flush = () => { if (line.length) lines.push({ control: false, parts: line }); line = []; };
  const wide = new Set(expand.kinds ?? []);
  for (const cat of CATEGORIES) {
    let rest = nodes.filter(node => !node.control && categoryOf(node) === cat);
    // A kind with many plugins shows its first few (and any selected or running one) and a "+N" chip that opens it in
    // place; opened, the chip stays at the end to close it again.
    if (rest.length > T.kindMax) {
      const shown = wide.has(cat) ? rest : rest.filter((node, i) => i < T.kindMax || node.running > 0 || node.key === selected || (node.group && node.members.some(member => member.key === selected)));
      const tucked = rest.filter(node => !shown.includes(node));
      const sum = field => tucked.reduce((total, node) => total + (node[field] ?? 0), 0);
      rest = [...shown, { key: 'kind:' + cat, chip: true, category: cat, hidden: tucked.length, open: wide.has(cat), total: rest.length, calls: sum('calls'), running: sum('running'), errors: sum('errors') }];
    }
    while (rest.length) {
      if (used() >= T.perRow) flush();
      // A kind stays whole on one row when a fresh row can hold it.
      if (rest.length > T.perRow - used() && line.length && rest.length <= T.perRow) { flush(); continue; }
      const room = T.perRow - used();
      line.push({ cat, nodes: rest.slice(0, room) }); rest = rest.slice(room);
    }
  }
  flush();
  const control = nodes.filter(node => node.control);
  for (let i = 0; i < control.length; i += T.perRow) lines.push({ control: true, parts: [{ cat: 'control', nodes: control.slice(i, i + T.perRow) }] });
  // Where a row's nodes go. A row the trunk runs through keeps the middle free: an even number of slots, padded at the
  // ends, so that the middle falls between two kinds rather than inside one where it can.
  const arrange = (sizes, through) => {
    const n = sizes.reduce((sum, size) => sum + size, 0);
    if (!through) return { slots: n, pad: 0 };
    for (let slots = n; slots <= Math.max(n, T.perRow); slots++) {
      if (slots % 2) continue;
      let best = null, prefix = 0;
      for (let j = 0; j <= sizes.length; j++) {
        if (j) prefix += sizes[j - 1];
        const pad = slots / 2 - prefix, tail = slots - n - pad;
        if (pad >= 0 && tail >= 0 && (!best || Math.abs(pad - tail) < Math.abs(best.pad - best.tail))) best = { slots, pad, tail };
      }
      if (best) return best;
    }
    return { slots: n + (n % 2), pad: 0 };
  };
  // Items under the opened plugin sit on a fixed grid of even slots (the middle stays free), in the window nearest it.
  const grid = spread(T.perRow);
  const near = (k, x) => {
    let best = 0;
    for (let s = 0; s + k <= grid.length; s++) if (Math.abs((grid[s] + grid[s + k - 1]) / 2 - x) < Math.abs((grid[best] + grid[best + k - 1]) / 2 - x)) best = s;
    return grid.slice(best, best + k);
  };
  const openItems = () => {
    const all = !!expand.tools;
    const list = branchItems(focus.node, all);
    hidden = list.hidden;
    // All tools, when opened, wrap onto rows of six; the skills they ran follow on their own rows.
    const top = list.items.filter(entry => !entry.depth), low = list.items.filter(entry => entry.depth);
    const chunks = [];
    for (let i = 0; i < top.length; i += T.perRow) chunks.push([top.slice(i, i + T.perRow), T.r2]);
    for (let i = 0; i < low.length; i += T.perRow) chunks.push([low.slice(i, i + T.perRow), T.r3]);
    const placed = new Map();
    for (const [group, r] of chunks) {
      if (!group.length) continue;
      const cy = y + T.drop - 6 + r;
      const parents = group.map(entry => entry.depth ? placed.get(entry.tool) : focus);
      near(group.length, parents.reduce((sum, parent) => sum + parent.x, 0) / parents.length).forEach((x, i) => {
        const entry = group[i], parent = parents[i];
        const item = { type: 'item', key: entry.plugin ? 'm:' + entry.plugin.key : (entry.target ? 'f:' + entry.tool.tool + '/' + entry.file.name : 't:' + entry.tool.tool), ...entry, x, y: cy, r };
        const running = entry.target ? entry.file.running > 0 : entry.tool.running > 0;
        wires.push({ key: 'i:' + item.key, d: branch(parent.x, parent.y + parent.r + (parent === focus ? 28 + (focus.node.control ? 0 : T.foot) : 26), x, cy - r), running, kind: 'item', file: !!entry.depth, tool: item.key });
        rows.push(item);
        if (!entry.depth) placed.set(entry.tool, item);
      });
      y += T.drop - 6 + 2 * r + T.label;
    }
    const extra = focus.node.group ? 0 : focus.node.tools.length - GRAPH.maxTools;
    if (hidden || (all && extra > 0)) { rows.push({ type: 'more', key: 'more', x: T.w - T.side, y: y - 2, hidden, open: all && !hidden, group: !!focus.node.group }); y += 14; }
  };
  lines.forEach((row, index) => {
    if (row.control) { if (index) y += 10; bands.push({ key: 'control', top: y }); y += T.band; }
    const sizes = row.parts.map(part => part.nodes.length);
    const { slots, pad } = arrange(sizes, index < lines.length - 1);
    const xs = spread(slots).slice(pad);
    const join = y, cy = y + T.drop + T.r1;
    let at = 0, opened = false;
    for (const part of row.parts) {
      const first = xs[at];
      for (const node of part.nodes) {
        const x = xs[at++];
        if (node.chip) {
          rows.push({ type: 'chip', key: node.key, chip: node, x, y: cy, r: T.r1 - 3, category: part.cat });
          wires.push({ key: 'p:' + node.key, d: `M${f(from.x)},${f(from.y)} L${f(cx)},${f(join)} ${curve(cx, join, x, cy - T.r1 + 3)}`, running: node.running > 0 && !node.open, kind: 'chip', dim: selected !== null });
          continue;
        }
        const isSel = selected === node.key || (node.group && node.members.some(member => member.key === selected));
        const item = { type: 'plugin', key: node.key, node, x, y: cy, r: T.r1, selected: isSel, category: part.cat };
        rows.push(item);
        if (isSel) { focus = item; opened = true; }
        wires.push({ key: 'p:' + node.key, d: `M${f(from.x)},${f(from.y)} L${f(cx)},${f(join)} ${curve(cx, join, x, cy - T.r1)}`, running: node.running > 0, kind: 'plugin', control: !!node.control, dim: selected !== null && !isSel });
      }
      if (!row.control) {
        const last = xs[at - 1], mid = (first + last) / 2;
        // Under each kind: a thin rule spanning its plugins, with the kind's name on it.
        groups.push({ key: part.cat + ':' + index, category: part.cat, x0: first - T.slot / 2 + 8, x1: last + T.slot / 2 - 8, mid, y: cy + T.r1 + T.label + 2 });
      }
    }
    y += T.drop + 2 * T.r1 + T.label + (row.control ? 0 : T.foot);
    // The opened plugin's tools spread right under its own row, before the rows that follow.
    if (opened) openItems();
    if (row.control) { y += 2; bands.at(-1).bottom = y; }
  });
  close();
  return { user, core, rows, wires, tiers, groups, bands, focus, hidden, width: T.w, height: Math.ceil(y - T.gap + T.top) };
}

  // The work tree reads left to right: names and status lines start beside each node.
  const treeCss=`.pm-svg.pm-tree{max-width:520px}.pm-tree .pm-user text,.pm-tree .pm-core text,.pm-tree .pm-cap{text-anchor:start}.pm-tree .pm-node text,.pm-tree .pm-tool text{text-anchor:middle}.pm-svg.pm-tree{margin:0 auto}.pm-tree .pm-label{font-size:11.5px}.pm-tree .pm-count{font-size:9.5px}.pm-count[data-live=true],.pm-core-line[data-live=true]{fill:#7d93ff}.pm-cap{font:600 8.5px ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:1.6px;text-transform:uppercase;fill:var(--dsw-alias-label-secondary);opacity:.8}.pm-caret{font-size:9px;fill:var(--dsw-alias-label-secondary)}.pm-tier-band{fill:rgba(255,255,255,.018);stroke:var(--dsw-alias-border-l1);stroke-width:1}.pm-tier[data-tier=core] .pm-tier-band{fill:rgba(77,107,254,.05);stroke:rgba(77,107,254,.28)}.pm-tier[data-tier=jobs] .pm-tier-band{stroke-dasharray:4 4}.pm-band-rect{fill:none;stroke:var(--dsw-alias-border-l2);stroke-dasharray:3 4}.pm-band-cap{opacity:.9}.pm-kind-rule{fill:none;stroke:var(--dsw-alias-border-l2);stroke-width:1}.pm-kind-cap{font:600 7.5px ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:1.2px;text-transform:uppercase;fill:var(--dsw-alias-label-secondary)}.pm-chip-body{stroke-dasharray:3 3}.pm-chip-text{font:600 10.5px ui-monospace,SFMono-Regular,Menlo,monospace;fill:var(--dsw-alias-label-primary)}.pm-chip:hover .pm-chip-body,.pm-chip:focus-visible .pm-chip-body{stroke:var(--dsw-alias-label-secondary)}.pm-more{font-size:10px;fill:#7d93ff;cursor:pointer;outline:none;text-decoration:underline dotted}.pm-more:hover,.pm-more:focus-visible{fill:var(--dsw-alias-label-primary)}.pm-job-link{stroke-dasharray:1.5 3}.pm-job-link[data-running=true]{stroke-dasharray:5 6}.pm-job[data-empty=true]{opacity:.45}.pm-job[data-empty=true][data-selected=true]{opacity:.8}.pm-core-hub{fill:none;stroke:var(--dsw-alias-label-secondary);stroke-width:1.1;stroke-linecap:round}.pm-core[data-thinking=true] .pm-core-hub{stroke:#4d6bfe}.pm-core[data-thinking=true] .pm-core-body{stroke:#4d6bfe}.pm-tree .pm-core-name{font-size:12.5px}.pm-tree .pm-core-line{font-size:10px}`;
  const harnessCss=`.hm-views{display:inline-flex;border:1px solid var(--dsw-alias-border-l1);border-radius:7px;overflow:hidden}.hm-views button{font:inherit;font-size:11px;border:0;background:transparent;color:var(--dsw-alias-label-secondary);padding:4px 10px;cursor:pointer}.hm-views button[aria-pressed=true]{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary)}.hv{padding:10px 14px 18px;font-size:12px;line-height:1.45}.hv-crumbs{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:0 0 10px;font-size:11px;color:var(--dsw-alias-label-secondary)}.hv-crumbs button{font:inherit;border:0;background:none;color:var(--dsw-alias-brand-primary,#4d6bfe);padding:0;cursor:pointer}.hv-crumbs [aria-current]{color:var(--dsw-alias-label-primary)}.hv-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}.hv-stamp{font-size:10px;color:var(--dsw-alias-label-secondary)}.hv-frame{border:1px solid var(--dsw-alias-border-l1);border-radius:10px;padding:10px;background:var(--dsw-alias-bg-layer-1)}.hv-frame-head{display:flex;justify-content:space-between;gap:8px;margin-bottom:8px;font:11px/18px ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:1px;text-transform:uppercase}.hv-totals{display:flex;flex-wrap:wrap;gap:6px 12px;margin:0 0 10px;font-size:11px;color:var(--dsw-alias-label-secondary)}.hv-totals b{color:var(--dsw-alias-label-primary);font-weight:600}.hv-layers{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.hv-layer{font:inherit;text-align:left;color:inherit;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-base);padding:8px 9px;cursor:pointer;display:flex;flex-direction:column;gap:4px;min-width:0}.hv-layer:hover,.hv-layer:focus-visible{border-color:var(--dsw-alias-brand-primary,#4d6bfe);outline:none}.hv-layer[data-failed=true]{border-color:var(--dsw-alias-state-error-primary)}.hv-layer-name{display:flex;justify-content:space-between;gap:6px;font-weight:600}.hv-layer-desc{font-size:10.5px;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hv-meter{display:flex;height:4px;border-radius:2px;overflow:hidden;background:var(--dsw-alias-border-l1)}.hv-meter span{display:block;height:100%}.hv-live{color:var(--dsw-alias-brand-primary,#4d6bfe);font-size:10.5px}.hv-live::before{content:'● ';animation:hm-hv-blink 1.4s ease-in-out infinite}@keyframes hm-hv-blink{50%{opacity:.25}}@media (prefers-reduced-motion:reduce){.hv-live::before{animation:none}}.hv-section{margin-top:12px}.hv-section h3{font-size:11px;letter-spacing:1px;text-transform:uppercase;color:var(--dsw-alias-label-secondary);margin:0 0 6px;font-weight:500}.hv-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}.hv-item{font:inherit;color:inherit;width:100%;text-align:left;display:grid;grid-template-columns:10px minmax(0,1fr) auto;align-items:center;gap:8px;border:0;border-radius:6px;background:none;padding:5px 6px;cursor:pointer}.hv-item:hover,.hv-item:focus-visible{background:var(--dsw-alias-bg-layer-1);outline:none}.hv-dot{width:8px;height:8px;border-radius:50%;display:inline-block}.hv-dot[data-phase=active]{background:var(--dsw-alias-state-success-primary)}.hv-dot[data-phase=failed]{background:var(--dsw-alias-state-error-primary)}.hv-dot[data-phase=loading],.hv-dot[data-phase=pending],.hv-dot[data-phase=unloading]{background:var(--dsw-alias-brand-primary,#4d6bfe)}.hv-dot[data-phase=none]{border:1px solid var(--dsw-alias-label-secondary)}.hv-dot[data-phase=disabled]{background:var(--dsw-alias-border-l2)}.hv-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hv-name small{color:var(--dsw-alias-label-secondary);margin-left:6px;font:10.5px ui-monospace,SFMono-Regular,Menlo,monospace}.hv-tail{font-size:10.5px;color:var(--dsw-alias-label-secondary);white-space:nowrap}.hv-search{font:inherit;font-size:12px;width:100%;padding:6px 8px;border:1px solid var(--dsw-alias-border-l1);border-radius:6px;background:var(--dsw-alias-bg-base);color:inherit;margin-bottom:8px}.hv-kv{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:4px 12px;margin:0}.hv-kv dt{color:var(--dsw-alias-label-secondary)}.hv-kv dd{margin:0;overflow-wrap:anywhere}.hv-mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px}.hv-diag{white-space:pre-wrap;overflow-wrap:anywhere;border:1px solid var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary);border-radius:6px;padding:6px 8px;margin:0;font:11px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;max-height:180px;overflow:auto}.hv-chips{display:flex;flex-wrap:wrap;gap:4px}.hv-chip{font:10.5px ui-monospace,SFMono-Regular,Menlo,monospace;border:1px solid var(--dsw-alias-border-l1);border-radius:4px;padding:1px 5px}.hv-note{font-size:10.5px;color:var(--dsw-alias-label-secondary);margin:6px 0 0}.hv-calls li{display:grid;grid-template-columns:1.5ch minmax(0,1fr) auto;gap:6px;font:11px/20px ui-monospace,SFMono-Regular,Menlo,monospace}.hv-calls [data-status=error]{color:var(--dsw-alias-state-error-primary)}.hv-calls [data-status=running]{color:var(--dsw-alias-brand-primary,#4d6bfe)}.hv-station{border-top:1px solid var(--dsw-alias-border-l1);border-bottom:1px solid var(--dsw-alias-border-l1);margin:4px 0}.hv-station .hv-bar{margin-bottom:6px}.hv-station-title{font-size:11px;letter-spacing:1px;text-transform:uppercase;margin:0;font-weight:600}.hv-sp-item[data-open=true]{background:var(--dsw-alias-bg-layer-1);border-radius:8px}.hv-sp-item[data-open=true] .hv-sp-row{background:none}.hv-detail{padding:4px 10px 10px 24px}.hv-more{margin-top:6px}.hm-plugin-badges{position:absolute;inset:0;pointer-events:none}.hm-root .hm-plugin-badge{pointer-events:auto;position:absolute;height:15px;min-width:0;min-height:0;padding:0 5px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:600 8.5px/13px ui-monospace,SFMono-Regular,Menlo,monospace;white-space:nowrap;cursor:pointer;z-index:2;box-shadow:0 0 0 2px var(--dsw-alias-bg-base);transition:filter .15s,border-color .15s}.hm-root .hm-plugin-badge:hover,.hm-root .hm-plugin-badge:focus-visible{border-color:#4d6bfe;filter:brightness(1.25);outline:none;z-index:3}.hm-plugin-badge[data-kind=plugin][data-phase=active]{border-color:var(--dsw-alias-state-success-primary)}.hm-plugin-badge[data-phase=failed]{border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary)}.hm-plugin-badge[data-kind=more]{color:var(--dsw-alias-label-secondary);font-weight:500}.hm-plugin-badge[data-running=true]{border-color:#4d6bfe;animation:hm-badge-pulse 1.4s ease-in-out infinite}@keyframes hm-badge-pulse{50%{box-shadow:0 0 0 2px var(--dsw-alias-bg-base),0 0 0 5px rgba(77,107,254,.35)}}@media (prefers-reduced-motion:reduce){.hm-plugin-badge[data-running=true]{animation:none}}.hv{padding:12px 14px 20px;font-size:12.5px}.hv-bar-left{display:flex;align-items:center;gap:6px;min-width:0}.hv-bar .hv-crumbs{margin:0}.hv-back{font:16px/1 inherit;width:24px;height:24px;border-radius:6px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);color:inherit;cursor:pointer;flex:none}.hv-back:hover{border-color:var(--dsw-alias-brand-primary,#4d6bfe)}.hv-hero{display:flex;gap:12px;align-items:flex-start;margin:2px 0 12px}.hv-hero-card{padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:linear-gradient(135deg,rgba(77,107,254,.10),transparent 70%),var(--dsw-alias-bg-layer-1)}.hv-hero-main{min-width:0;flex:1}.hv-hero-title{font-size:15px;font-weight:650;line-height:1.3;overflow-wrap:anywhere}.hv-sub{font-size:11px;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hv-desc{font-size:12px;color:var(--dsw-alias-label-secondary);margin:0 0 12px}.hv-tags{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}.hv-tag{font-size:10.5px;padding:2px 7px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);white-space:nowrap}.hv-tag[data-kind=own]{color:hsl(280,70%,66%);border-color:hsla(280,70%,60%,.4)}.hv-tag[data-kind=preset]{color:#4d6bfe;border-color:rgba(77,107,254,.45)}.hv-pill{display:inline-flex;align-items:center;gap:5px;font-size:10.5px;padding:1px 7px;border-radius:999px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);white-space:nowrap}.hv-pill[data-phase=active]{color:var(--dsw-alias-state-success-primary)}.hv-pill[data-phase=failed]{color:var(--dsw-alias-state-error-primary);background:rgba(240,68,56,.1)}.hv-avatar{flex:none;display:inline-grid;place-items:center;width:28px;height:28px;border-radius:8px;border:1px solid;font:700 10.5px/1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.5px}.hv-avatar[data-size=l]{width:44px;height:44px;border-radius:12px;font-size:14px}.hv-glyph{flex:none;display:inline-grid;place-items:center;width:28px;height:28px;border-radius:8px;background:var(--dsw-alias-bg-base);font-size:13px;color:var(--dsw-alias-label-secondary)}.hv-glyph[data-size=l]{width:44px;height:44px;border-radius:12px;font-size:20px}.hv-glyph[data-kind=own]{color:hsl(280,70%,66%);background:hsla(280,70%,55%,.14)}.hv-glyph[data-kind=preset]{color:#4d6bfe;background:rgba(77,107,254,.14)}.hv-glyph[data-kind=dsh]{color:hsl(165,60%,55%);background:hsla(165,60%,50%,.13)}.hv-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:0 0 12px}.hv-stat{border:1px solid var(--dsw-alias-border-l1);border-radius:10px;padding:8px 9px;background:var(--dsw-alias-bg-base);min-width:0}.hv-stat b{display:block;font-size:18px;font-weight:650;line-height:1.15;font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hv-stat span{display:block;font-size:10.5px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hv-stat[data-tone=live] b{color:#4d6bfe}.hv-stat[data-tone=error] b{color:var(--dsw-alias-state-error-primary)}.hv-section{margin-top:16px}.hv-section h3{display:flex;align-items:center;gap:6px;font-size:10.5px;letter-spacing:.8px;margin:0 0 6px}.hv-n{font-size:10px;line-height:16px;font-weight:600;letter-spacing:0;min-width:16px;padding:0 5px;border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);text-align:center}.hv-alert{padding:8px;border-radius:10px;border:1px solid rgba(240,68,56,.4);background:rgba(240,68,56,.06)}.hv-list{gap:4px}.hv-prow,.hv-comp{grid-template-columns:auto minmax(0,1fr) auto 10px;gap:10px;padding:7px 8px;border:1px solid transparent;border-radius:10px;background:var(--dsw-alias-bg-layer-1)}.hv-prow:hover,.hv-prow:focus-visible,.hv-comp:hover,.hv-comp:focus-visible{border-color:var(--dsw-alias-brand-primary,#4d6bfe);background:var(--dsw-alias-bg-layer-1)}.hv-comp[data-failed=true]{border-color:rgba(240,68,56,.45)}.hv-prow-main{display:flex;flex-direction:column;gap:2px;min-width:0}.hv-prow-main .hv-name{font-weight:600}.hv-prow-main .hv-meter{margin-top:4px}.hv-spark{position:relative;display:block;height:4px;margin-top:4px;border-radius:2px;background:var(--dsw-alias-border-l1);overflow:hidden}.hv-spark span{position:absolute;left:0;top:0;bottom:0;border-radius:2px;background:var(--dsw-alias-state-success-primary)}.hv-spark span[data-running=true]{background:#4d6bfe}.hv-spark span[data-tone=error]{background:var(--dsw-alias-state-error-primary)}.hv-prow-side{display:flex;align-items:center;gap:8px}.hv-count{display:flex;flex-direction:column;align-items:flex-end;font-size:9.5px;line-height:1.1;color:var(--dsw-alias-label-secondary);white-space:nowrap}.hv-count b{font-size:14px;color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums}.hv-count[data-running=true] b{color:#4d6bfe}.hv-count[data-tone=error] b{color:var(--dsw-alias-state-error-primary)}.hv-chev{color:var(--dsw-alias-label-secondary);font-size:15px}.hv-empty{margin:4px 0;padding:14px;border:1px dashed var(--dsw-alias-border-l1);border-radius:10px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:11.5px}.hv-linkbtn{font:inherit;font-size:12px;border:0;background:none;padding:4px 0;color:var(--dsw-alias-brand-primary,#4d6bfe);cursor:pointer}.hv-linkbtn:hover{text-decoration:underline}.hv-chip-btn{cursor:pointer;background:var(--dsw-alias-bg-base);color:inherit;padding:3px 8px;border-radius:6px}.hv-chip-btn:hover{border-color:var(--dsw-alias-brand-primary,#4d6bfe)}.hv-where li{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:8px;padding:5px 8px;border-radius:8px;background:var(--dsw-alias-bg-layer-1)}.hv-station .hv-detail{padding:8px 10px 10px}.hv-station .hv-detail .hv-avatar[data-size=l]{width:34px;height:34px;font-size:12px}.hv-station .hv-stat b{font-size:15px}@media (max-width:360px){.hv-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}.pm-wrap{padding:4px 10px 0}.pm-svg{display:block;width:100%;max-width:560px;margin:0 auto;height:auto;overflow:visible;font-family:inherit}.pm-orbit{fill:none;stroke:var(--dsw-alias-border-l1);stroke-dasharray:2 5}.pm-link{fill:none;stroke:var(--dsw-alias-border-l1);stroke-width:1.2;transition:opacity .2s}.pm-link[data-running=true]{stroke:#4d6bfe;stroke-width:1.6;stroke-dasharray:5 6;animation:pm-flow .9s linear infinite}.pm-link[data-dim=true]{opacity:.35}.pm-tool-link{stroke:var(--dsw-alias-border-l2)}@keyframes pm-flow{to{stroke-dashoffset:-22}}.pm-dot{fill:#7d93ff}.pm-rim{paint-order:stroke;stroke:var(--dsw-alias-bg-base);stroke-width:3.5px;stroke-linejoin:round}.pm-core-halo{fill:rgba(77,107,254,.05);stroke:none}.pm-core[data-thinking=true] .pm-core-halo{fill:rgba(77,107,254,.14);animation:pm-breathe 1.6s ease-in-out infinite;transform-origin:0 0}@keyframes pm-breathe{50%{transform:scale(1.07);opacity:.55}}.pm-core-track{fill:none;stroke:var(--dsw-alias-border-l1);stroke-width:3.5}.pm-core-ctx{fill:none;stroke:#4d6bfe;stroke-width:3.5;stroke-linecap:round}.pm-core-body{fill:var(--dsw-alias-bg-layer-1);stroke:var(--dsw-alias-border-l2);stroke-width:1.2}.pm-core{cursor:pointer;outline:none}.pm-core text{text-anchor:middle}.pm-core-kicker{font:600 8.5px ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:2px;fill:var(--dsw-alias-label-secondary)}.pm-core-name{font-size:12px;font-weight:650;fill:var(--dsw-alias-label-primary)}.pm-core-line{font-size:9.5px;fill:var(--dsw-alias-label-secondary)}.pm-node,.pm-tool{cursor:pointer;outline:none;transition:opacity .2s}.pm-tool{cursor:pointer}.pm-tool[data-dim=true]{opacity:.5}.pm-tool:hover>.pm-body,.pm-tool:focus-visible>.pm-body{stroke:var(--dsw-alias-label-secondary)}.pm-tool-row{cursor:pointer}.pm-tool-row:hover,.pm-tool-row:focus-visible{outline:1px solid var(--dsw-alias-border-l2)}.pm-log{list-style:none;margin:0;padding:0;display:grid;gap:6px}.pm-log-hit{cursor:pointer;outline:none;border-radius:6px}.pm-log-hit:focus-visible{outline:2px solid #4d6bfe;outline-offset:2px}.pm-log li:hover{background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-layer-1))}.pm-log li[data-open=true]{border:1px solid var(--dsw-alias-border-l2);border-left-width:2px}.pm-log-caret{font-size:10px;color:var(--dsw-alias-label-secondary);width:10px;text-align:center}.pm-log-more{margin-top:8px;padding-top:8px;border-top:1px dashed var(--dsw-alias-border-l1)}.pm-log-kv{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:4px 12px;margin:0;font-size:11.5px}.pm-log-kv dt{color:var(--dsw-alias-label-secondary)}.pm-log-kv dd{margin:0;min-width:0;overflow-wrap:anywhere;color:var(--dsw-alias-label-primary)}.pm-log-status[data-status=error]{color:var(--dsw-alias-state-error-primary)}.pm-log-status[data-status=running]{color:#4d6bfe}.pm-log-sub{margin:10px 0 4px;font-size:10.5px;font-weight:650;letter-spacing:.6px;text-transform:uppercase;color:var(--dsw-alias-label-secondary);display:flex;gap:6px;align-items:center}.pm-log-same{list-style:none;margin:0;padding:0;display:grid;gap:3px}.pm-log-same li{display:grid;grid-template-columns:12px max-content minmax(0,1fr) auto;gap:7px;align-items:baseline;font-size:11px;padding:3px 6px;border-radius:6px;background:var(--dsw-alias-bg-base)}.pm-log-same li:hover{background:var(--dsw-alias-bg-base)}.pm-log-same-tool{font-weight:600}.pm-log-same-what{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-secondary)}.pm-log-none,.pm-log-note{margin:4px 0 0;font-size:10.5px;color:var(--dsw-alias-label-secondary)}.pm-log-note{margin-top:8px;opacity:.75}.pm-log li{padding:7px 9px;border-radius:8px;background:var(--dsw-alias-bg-layer-1);border-left:2px solid var(--dsw-alias-border-l2);min-width:0}.pm-log li[data-status=running]{border-left-color:#4d6bfe}.pm-log li[data-status=error]{border-left-color:var(--dsw-alias-state-error-primary)}.pm-log li[data-status=success]{border-left-color:#3fb37f}.pm-log-head{display:flex;gap:7px;align-items:baseline;font-size:12px}.pm-log-what{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-primary)}.pm-log-time{font-size:11px;color:var(--dsw-alias-label-secondary)}.pm-log-detail,.pm-log-preview{margin-top:3px;font-size:11px;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pm-log-preview{white-space:pre-wrap;max-height:4.2em;word-break:break-all}.pm-log-meta{margin-top:3px;font-size:10.5px;color:var(--dsw-alias-label-secondary);opacity:.8}.pm-node[data-dim=true]{opacity:.45}.pm-node text,.pm-tool text{text-anchor:middle}.pm-body{fill:var(--dsw-alias-bg-layer-1);stroke:var(--dsw-alias-border-l2);stroke-width:1.2}.pm-glyph{fill:none;stroke:var(--dsw-alias-label-secondary);stroke-width:1.25;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}[data-tone=run]>.pm-body{stroke:#4d6bfe}[data-tone=run]>.pm-glyph{stroke:#4d6bfe}[data-tone=err]>.pm-body{stroke:var(--dsw-alias-state-error-primary)}[data-tone=err]>.pm-glyph{stroke:var(--dsw-alias-state-error-primary)}[data-tone=sel]>.pm-glyph,.pm-node:hover>.pm-glyph,.pm-node:focus-visible>.pm-glyph{stroke:var(--dsw-alias-label-primary)}.pm-node:hover>.pm-body,.pm-node:focus-visible>.pm-body{stroke:var(--dsw-alias-label-secondary)}.pm-select{fill:none;stroke:var(--dsw-alias-label-primary);stroke-width:1.2}.pm-wave{fill:none;stroke:#4d6bfe;stroke-width:1.3;animation:pm-wave 1.6s ease-out infinite;transform-origin:0 0}@keyframes pm-wave{from{transform:scale(1);opacity:.9}to{transform:scale(1.6);opacity:0}}.pm-label{font-size:11px;fill:var(--dsw-alias-label-secondary)}[data-tone=run]>.pm-label,[data-tone=sel]>.pm-label,.pm-node:hover>.pm-label{fill:var(--dsw-alias-label-primary)}.pm-count{font-size:9px;fill:var(--dsw-alias-label-secondary);text-anchor:middle}.pm-tool-name{font:10.5px ui-monospace,SFMono-Regular,Menlo,monospace;fill:var(--dsw-alias-label-primary)}.pm-err{fill:var(--dsw-alias-state-error-primary);stroke:var(--dsw-alias-bg-base);stroke-width:2}.pm-err-text{font:700 8.5px ui-monospace,SFMono-Regular,Menlo,monospace;fill:#fff}.pm-tray-cap{font:600 9px ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:1.5px;text-transform:uppercase;fill:var(--dsw-alias-label-secondary);text-anchor:middle}.pm-user{outline:none}.pm-user .pm-label{fill:var(--dsw-alias-label-primary)}.pm-request{stroke-dasharray:none}.pm-wire-file{stroke-dasharray:2 3}.pm-wire-file[data-running=true]{stroke-dasharray:5 6}.pm-agent-ring{fill:none;stroke:var(--dsw-alias-border-l2);stroke-dasharray:2 2.5}[data-tone=run]>.pm-agent-ring{stroke:#4d6bfe}.pm-count[data-live=true]{fill:#7d93ff}.pm-group-glyph{stroke-width:3.2}.pm-control{stroke-dasharray:3 4}.pm-control[data-running=true]{stroke-dasharray:5 6}.pm-reconfig{fill:none;stroke:#e6a23c;stroke-width:2;opacity:0;animation:pm-reconfig 1.4s ease-out 2;transform-origin:0 0}@keyframes pm-reconfig{0%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(1.35)}}.pm-reconfig-text{font-size:9.5px;fill:#e6a23c;text-anchor:middle;animation:pm-fade 8s ease-in forwards}@keyframes pm-fade{0%,70%{opacity:1}100%{opacity:0}}.pm-wire{stroke:var(--dsw-alias-border-l2);stroke-width:1.2;stroke-linecap:round}.pm-pill{fill:var(--dsw-alias-bg-layer-1);stroke:var(--dsw-alias-border-l2);stroke-width:1.1}[data-tone=run]>.pm-pill{stroke:#4d6bfe;animation:pm-blink 1.2s ease-in-out infinite}[data-tone=err]>.pm-pill{stroke:var(--dsw-alias-state-error-primary)}@keyframes pm-blink{50%{stroke-opacity:.3}}.pm-tool .pm-tool-name{font-size:10px}.pm-pill-count{font-size:9.5px;fill:var(--dsw-alias-label-secondary);text-anchor:end}[data-tone=err]>.pm-pill-count{fill:var(--dsw-alias-state-error-primary)}.pm-rail,.pm-bus{fill:none;stroke:var(--dsw-alias-label-secondary);stroke-width:1.2;stroke-linejoin:round}.pm-bus{stroke-dasharray:3 4}.pm-empty{font-size:11px;fill:var(--dsw-alias-label-secondary);text-anchor:middle}.pm-focus{margin:6px 12px 0;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-base);padding:12px}.pm-focus .hv-hero{align-items:center}.pm-station{flex:none;display:inline-grid;place-items:center;width:34px;height:34px;border-radius:50%;border:1.2px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1)}.pm-station path{fill:none;stroke:var(--dsw-alias-label-primary);stroke-width:1.25;stroke-linecap:round;stroke-linejoin:round}.pm-tools li{display:grid;grid-template-columns:minmax(56px,auto) minmax(40px,1fr) auto;align-items:center;gap:10px;padding:5px 8px;border-radius:8px;background:var(--dsw-alias-bg-layer-1)}.pm-tools li .hv-spark{margin-top:0}.pm-tool-name-cell{font-weight:600}@media (prefers-reduced-motion:reduce){.pm-link[data-running=true],.pm-core[data-thinking=true] .pm-core-halo,.pm-wave{animation:none}}`;
  const PHASE_COLOR={active:'var(--dsw-alias-state-success-primary)',failed:'var(--dsw-alias-state-error-primary)',loading:'var(--dsw-alias-brand-primary,#4d6bfe)',pending:'var(--dsw-alias-brand-primary,#4d6bfe)',unloading:'var(--dsw-alias-brand-primary,#4d6bfe)',none:'var(--dsw-alias-label-secondary)',disabled:'var(--dsw-alias-border-l2)'};
  const METER_ORDER=['active','loading','pending','unloading','failed','none','disabled'];
  let lastView='map',inventoryRemote=null,bundleRemote=null;
  function useInventory(ctx,visible){
    const [state,setState]=React.useState({status:'loading',snapshot:null,at:null});
    const alive=React.useRef(true);
    const load=React.useCallback(async()=>{
      setState(prior=>prior.snapshot?prior:{status:'loading',snapshot:null,at:null});
      try{
        // Bound by ctx.inject in apply(): Cordis rejects reading remote.pluginInventory without a declared inject.
        if(!inventoryRemote)throw new Error('pluginInventory remote unavailable');
        const result=await inventoryRemote.list();
        if(result&&result.ok===false)throw new Error(result.error?.message??'list failed');
        const snapshot=result&&'ok' in result?result.value:result;
        // Your harness = the bundles your profile selects; pluginManager answers only while management is available.
        let bundles=null;
        if(bundleRemote&&snapshot?.managementAvailable===true){try{const listed=await bundleRemote.listBundles();bundles=listed&&'ok' in listed?(listed.ok?listed.value:null):listed;}catch{bundles=null;}}
        if(alive.current)setState({status:'ready',snapshot,bundles:Array.isArray(bundles)?bundles:null,at:Date.now()});
      }catch(error){if(alive.current)setState(prior=>prior.snapshot?{...prior,stale:true}:{status:'error',snapshot:null,at:null,message:String(error?.message??error)});}
    },[ctx]);
    React.useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
    // Point-in-time snapshot: read on open, on demand, and every 15 s only while the tab is visible.
    React.useEffect(()=>{if(!visible)return;load();const timer=setInterval(load,15000);return()=>clearInterval(timer);},[visible,load]);
    return [state,load];
  }
  function textOf(ctx,value,fallback){if(value===undefined||value===null||value==='')return fallback;if(typeof value==='string')return value;try{return ctx.locale.resolveText?.(value)||fallback;}catch{return fallback;}}
  function PhaseMeter({counts}){const total=Math.max(1,counts.total);return h('div',{className:'hv-meter','aria-hidden':true},METER_ORDER.filter(key=>counts[key]>0).map(key=>h('span',{key,style:{width:`${counts[key]/total*100}%`,background:PHASE_COLOR[key]}})));}
  const LAYER_HUE={local:280,agent:215,llm:165,tools:35,session:190,ui:250,api:320,host:0,experimental:300,core:120};
  function initials(moduleName){const parts=shortName(moduleName).replace(/^(?:tool|experimental|client-ui|client|ui|llm|agent|host|api)-/,'').split(/[-_/.]/).filter(Boolean);return((parts[0]?.[0]??'?')+(parts[1]?.[0]??parts[0]?.[1]??'')).toUpperCase();}
  function Avatar({plugin,size}){const hue=LAYER_HUE[plugin.layer]??210;return h('span',{className:'hv-avatar','data-size':size,'aria-hidden':true,style:{background:`hsla(${hue},70%,55%,.16)`,color:`hsl(${hue},70%,62%)`,borderColor:`hsla(${hue},70%,60%,.35)`}},initials(plugin.moduleName));}
  function Pill({t,phase}){return h('span',{className:'hv-pill','data-phase':phase},h('span',{className:'hv-dot','data-phase':phase}),t('ph_'+phase));}
  function Stats({items}){return h('div',{className:'hv-stats'},items.filter(Boolean).map(item=>h('div',{key:item.label,className:'hv-stat','data-tone':item.tone},h('b',null,item.value),h('span',null,item.label))));}
  // Inline bar chart: the bar under a called plugin is its calls relative to the busiest plugin in the same list.
  function maxCalls(plugins){return plugins.reduce((top,item)=>Math.max(top,item.usage?.calls??0),0);}
  function PluginRow({ctx,t,plugin,onOpen,max}){
    const title=textOf(ctx,plugin.title,shortName(plugin.moduleName)),usage=plugin.usage;
    const calls=usage?.calls??0,share=max>0&&calls>0?Math.max(4,Math.round(calls/max*100)):0;
    const errorShare=calls>0&&usage?.errors?Math.round(usage.errors/calls*share):0;
    return h('li',{key:plugin.key},h('button',{type:'button',className:'hv-item hv-prow',onClick:()=>onOpen(plugin.key),title:plugin.moduleName},
      h(Avatar,{plugin}),
      h('span',{className:'hv-prow-main'},h('span',{className:'hv-name'},title),h('span',{className:'hv-sub'},shortName(plugin.moduleName),' · ',t('ly_'+plugin.layer)),
        share>0&&h('span',{className:'hv-spark','aria-hidden':true},h('span',{'data-running':usage.running>0,style:{width:share+'%'}}),errorShare>0&&h('span',{'data-tone':'error',style:{width:errorShare+'%'}}))),
      h('span',{className:'hv-prow-side'},
        calls>0?h('span',{className:'hv-count','data-running':usage.running>0},h('b',null,calls),usage.running>0?t('active'):t('hvCalls')):null,
        usage?.errors>0?h('span',{className:'hv-count','data-tone':'error'},h('b',null,usage.errors),t('hvErrors')):null,
        h(Pill,{t,phase:plugin.phase})),
      h('span',{className:'hv-chev','aria-hidden':true},'›')));
  }
  function PluginDetail({ctx,t,plugin}){
      const usage=plugin.usage,title=textOf(ctx,plugin.title,shortName(plugin.moduleName));
      return h('div',{className:'hv-detail'},
        h('div',{className:'hv-hero'},h(Avatar,{plugin,size:'l'}),
          h('div',{className:'hv-hero-main'},h('div',{className:'hv-hero-title'},title),h('div',{className:'hv-sub hv-mono'},plugin.moduleName),
            h('div',{className:'hv-tags'},h(Pill,{t,phase:plugin.phase}),h('span',{className:'hv-tag'},t('ly_'+plugin.layer)),usage?.shared&&h('span',{className:'hv-tag',title:t('hvShared')},t('hvSharedTag'))))),
        plugin.description!==undefined&&h('p',{className:'hv-desc'},textOf(ctx,plugin.description,'')),
        h(Stats,{items:[{label:t('hvCalls'),value:usage?.calls??0},{label:t('active'),value:usage?.running??0,tone:usage?.running?'live':undefined},{label:t('hvErrors'),value:usage?.errors??0,tone:usage?.errors?'error':undefined},{label:t('hvLast'),value:usage?.last?new Date(usage.last).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'—'}]}),
        plugin.diagnostic&&h('section',{className:'hv-section'},h('h3',null,t('hvDiagnostic')),h('pre',{className:'hv-diag'},plugin.diagnostic)),
        h('section',{className:'hv-section'},h('h3',null,t('hvRecent')),
          usage&&usage.recent.length?h('ul',{className:'hv-list hv-calls'},usage.recent.map(row=>h('li',{key:row.id,'data-status':row.status},h('span',null,symbols[row.status]??'?'),h('span',{className:'hv-name'},actionText(row.action??row.label,t),row.detail?` · ${row.detail}`:''),h('span',{className:'hv-tail'},row.end!==null&&row.end!==undefined?formatTime(row.end-row.start):t('running')))))
          :h('p',{className:'hv-empty'},t('hvNoUsage')),
          usage?.shared&&h('p',{className:'hv-note'},t('hvShared'))),
        h('section',{className:'hv-section'},h('h3',null,t('hvTools')),plugin.tools.length?h('div',{className:'hv-chips'},plugin.tools.map(tool=>h('span',{key:tool,className:'hv-chip'},tool))):h('p',{className:'hv-note'},t('hvNoTools'))),
        (plugin.loader.length>0||plugin.presets.length>0)&&h('section',{className:'hv-section'},h('h3',null,t('hvWhere')),h('ul',{className:'hv-list hv-where'},
          plugin.loader.map(item=>h('li',{key:'l:'+item.entryId},h('span',{className:'hv-tag'},'Loader'),h('span',{className:'hv-name hv-mono'},item.entryId),h('span',{className:'hv-tail'},item.enabled?t('ph_'+(item.fiberPhase??'none')):t('hvDisabledLabel')))),
          plugin.presets.map((item,index)=>h('li',{key:'p:'+item.id+':'+index,title:item.condition??undefined},h('span',{className:'hv-tag'},'Preset'),h('span',{className:'hv-name'},item.name,item.isDefault?` · ${t('hvDefault')}`:''),h('span',{className:'hv-tail'},item.enabled==='conditional'?t('hvConditional'):item.enabled===false?t('hvDisabledLabel'):item.fiberPhase?t('ph_'+item.fiberPhase):t('hvNotMounted')))))),
        h('dl',{className:'hv-kv hv-section'},h('dt',null,t('hvModule')),h('dd',{className:'hv-mono'},plugin.moduleName),h('dt',null,t('hvLayer')),h('dd',null,t('ly_'+plugin.layer))));
  }
  function StationPlugins({ctx,t,station,rows,totals,total,inventory,reload,focus}){
    // The open row follows a badge click (focus) until the user picks another row for the same station/focus.
    const [choice,setChoice]=React.useState(null);
    const [showAll,setShowAll]=React.useState(false);
    const open=choice&&choice.station===station&&choice.focus===focus?choice.key:focus??null;
    const setOpen=key=>setChoice({station,focus,key});
    const rootRef=React.useRef(null);
    React.useEffect(()=>{if(focus)rootRef.current?.scrollIntoView?.({block:'nearest',behavior:'smooth'});},[station,focus]);
    const info=React.useMemo(()=>inventory.snapshot?stationPlugins(inventory.snapshot,station,rows,totals):null,[inventory.snapshot,station,rows,totals]);
    const head=h('div',{className:'hv-bar'},h('h3',{className:'hv-station-title'},t('spTitle').replace('{station}',t(station))),h('div',{className:'hm-tools'},inventory.at&&h('span',{className:'hv-stamp',title:t('hvSnapshotHint')},`${t('hvUpdated')} ${new Date(inventory.at).toLocaleTimeString()}`),h('button',{type:'button',className:'hm-button',onClick:reload,'aria-label':t('hvRefresh')},'↻')));
    if(inventory.status==='loading')return h('section',{className:'hv hv-station'},head,h('p',{className:'hv-note'},t('hvLoading')));
    if(inventory.status==='error')return h('section',{className:'hv hv-station'},head,h('p',{role:'alert'},t('hvError')),h('p',{className:'hv-note hv-mono'},inventory.message));
    const st=info.status;
    const used=info.plugins.filter(plugin=>plugin.usage?.calls>0),idle=info.plugins.length-used.length;
    const listed=showAll?info.plugins:used;
    return h('section',{ref:rootRef,className:'hv hv-station','aria-label':t('spTitle').replace('{station}',t(station))},head,
      h('div',{className:'hv-totals'},h('span',null,h('b',null,total),' ',t('spObserved')),
        st.running>0&&h('span',{className:'hv-live'},`${st.running} ${t('active')}`),
        h('span',null,h('b',null,st.success),' ',t('success').toLocaleLowerCase()),
        st.error>0&&h('span',{style:{color:PHASE_COLOR.failed}},h('b',null,st.error),' ',t('error').toLocaleLowerCase()),
        st.cancelled>0&&h('span',null,h('b',null,st.cancelled),' ',t('cancelled').toLocaleLowerCase()),
        h('span',null,`${used.length} ${t('spUsed')}`)),
      listed.length?h('ul',{className:'hv-list'},listed.map(plugin=>{
        const usage=plugin.usage,title=textOf(ctx,plugin.title,shortName(plugin.moduleName)),isOpen=open===plugin.key;
        return h('li',{key:plugin.key,className:'hv-sp-item','data-open':isOpen},
          h('button',{type:'button',className:'hv-item hv-sp-row','aria-expanded':isOpen,onClick:()=>setOpen(isOpen?null:plugin.key),title:plugin.moduleName},
            h('span',{className:'hv-dot','data-phase':plugin.phase,'aria-label':t('ph_'+plugin.phase)}),
            h('span',{className:'hv-name'},title,title!==shortName(plugin.moduleName)&&h('small',null,shortName(plugin.moduleName))),
            h('span',{className:'hv-tail'},
              usage?.running?h('span',{className:'hv-live'},`${usage.running} ${t('active')} · `):null,
              usage?`${usage.calls} ${t('hvCalls')}`:t('spNoCalls'),
              usage?.errors?h('span',{style:{color:PHASE_COLOR.failed}},` · ${usage.errors} ${t('hvErrors')}`):null,
              ` · ${t('ph_'+plugin.phase)}`, isOpen?' ▴':' ▾')),
          isOpen&&h(PluginDetail,{ctx,t,plugin}));
      })):h('p',{className:'hv-note'},t(info.plugins.length?'spNoneUsed':'spNone')),
      idle>0&&h('button',{type:'button',className:'hm-button hv-more',onClick:()=>setShowAll(!showAll)},showAll?t('spHideIdle'):t('spShowIdle').replace('{count}',String(idle))),
      info.unattributed>0&&h('p',{className:'hv-note'},t('spUnattributed').replace('{count}',String(info.unattributed))),
      h('p',{className:'hv-note'},t('spHint')));
  }
  const KIND_GLYPH={own:'◆',preset:'▣',dsh:'◇',base:'▢'};
  function ComponentCard({t,item,onOpen}){
    const label=item.kind==='preset'?item.name:shortName(item.name);
    return h('li',null,h('button',{type:'button',className:'hv-item hv-comp','data-kind':item.kind,'data-failed':item.counts.failed>0,onClick:()=>onOpen(item.id)},
      h('span',{className:'hv-glyph','data-kind':item.kind,'aria-hidden':true},KIND_GLYPH[item.kind]),
      h('span',{className:'hv-prow-main'},
        h('span',{className:'hv-name'},label,h('span',{className:'hv-tail'},` · ${item.counts.total} ${t('hvPlugins')}`)),
        h('span',{className:'hv-sub'},t('k_'+item.kind),item.kind==='preset'&&item.isDefault?` · ${t('hvDefault')}`:'',item.kind==='preset'&&item.live?` · ${t('hvLive')}`:'',item.version?` · ${item.version}`:''),
        h(PhaseMeter,{counts:item.counts})),
      h('span',{className:'hv-prow-side'},
        item.running>0?h('span',{className:'hv-count','data-running':true},h('b',null,item.running),t('active')):item.used>0?h('span',{className:'hv-count'},h('b',null,`${item.used}/${item.counts.total}`),t('hvUsedOf')):h('span',{className:'hv-tail'},t('hvNotUsed')),
        item.counts.failed>0&&h('span',{className:'hv-count','data-tone':'error'},h('b',null,item.counts.failed),t('ph_failed'))),
      h('span',{className:'hv-chev','aria-hidden':true},'›')));
  }
  function PluginGroups({ctx,t,plugins,onOpen,query,setQuery}){
    const [showIdle,setShowIdle]=React.useState(false);
    const needle=query.trim().toLocaleLowerCase();
    const rank={failed:0,loading:1,pending:1,unloading:1,active:2,none:3,disabled:4};
    const items=plugins.filter(item=>!needle||[item.moduleName,textOf(ctx,item.title,''),textOf(ctx,item.description,'')].some(text=>text.toLocaleLowerCase().includes(needle)));
    items.sort((a,b)=>(b.usage?.running??0)-(a.usage?.running??0)||(b.usage?.calls??0)-(a.usage?.calls??0)||rank[a.phase]-rank[b.phase]||a.moduleName.localeCompare(b.moduleName));
    const used=items.filter(item=>item.usage?.calls>0),idle=items.filter(item=>!(item.usage?.calls>0));
    const openIdle=showIdle||needle!==''||used.length===0;
    const list=(group,max)=>h('ul',{className:'hv-list'},group.map(item=>h(PluginRow,{key:item.key,ctx,t,plugin:item,onOpen,max})));
    return h('div',null,
      h('input',{className:'hv-search',type:'search',value:query,placeholder:t('hvSearch'),'aria-label':t('hvSearch'),onChange:event=>setQuery(event.target.value)}),
      !items.length&&h('p',{className:'hv-empty'},t('hvEmpty')),
      used.length>0&&h('section',{className:'hv-section',style:{marginTop:4}},h('h3',null,t('hvUsedGroup'),h('span',{className:'hv-n'},used.length)),list(used,maxCalls(used))),
      idle.length>0&&h('section',{className:'hv-section'},h('h3',null,t('hvIdleGroup'),h('span',{className:'hv-n'},idle.length)),
        openIdle?list(idle,0):h('button',{type:'button',className:'hv-linkbtn',onClick:()=>setShowIdle(true)},t('hvShowIdle').replace('{n}',String(idle.length)))));
  }
  function HarnessPanel({ctx,t,rows,totals,visible,focus}){
    const [inventory,reload]=useInventory(ctx,visible);
    // scope: null = your harness, 'c:<component id>', 'all' = every DSH plugin by layer, 'layer:<id>'.
    const [nav,setNav]=React.useState({scope:null,plugin:focus??null});
    const [query,setQuery]=React.useState('');
    const model=React.useMemo(()=>inventory.snapshot?harnessModel(inventory.snapshot,rows,totals):null,[inventory.snapshot,rows,totals]);
    const mine=React.useMemo(()=>inventory.snapshot?personalHarness(inventory.snapshot,inventory.bundles,rows,totals):null,[inventory.snapshot,inventory.bundles,rows,totals]);
    const component=mine&&nav.scope?.startsWith('c:')?mine.components.find(item=>item.id===nav.scope.slice(2)):null;
    const layerId=nav.scope?.startsWith('layer:')?nav.scope.slice(6):null;
    const layer=model&&layerId?model.layers.find(item=>item.id===layerId):null;
    const plugin=model&&nav.plugin?model.plugins.find(item=>item.key===nav.plugin):null;
    const go=(scope,key=null)=>{setQuery('');setNav({scope,plugin:key});};
    const crumbs=[h('button',{key:'root',type:'button',onClick:()=>go(null),'aria-current':!nav.scope&&!nav.plugin?'page':undefined},t('hvMine'))];
    const sep=k=>h('span',{key:k,'aria-hidden':true},'›');
    if(component)crumbs.push(sep('s1'),h('button',{key:'c',type:'button',onClick:()=>go(nav.scope),'aria-current':!nav.plugin?'page':undefined},component.kind==='preset'?component.name:shortName(component.name)));
    if(nav.scope==='all'||layer)crumbs.push(sep('s1'),h('button',{key:'all',type:'button',onClick:()=>go('all'),'aria-current':nav.scope==='all'&&!nav.plugin?'page':undefined},t('hvAll')));
    if(layer)crumbs.push(sep('s2'),h('button',{key:'layer',type:'button',onClick:()=>go(nav.scope),'aria-current':!nav.plugin?'page':undefined},t('ly_'+layer.id)));
    if(plugin)crumbs.push(sep('s3'),h('span',{key:'plugin','aria-current':'page'},textOf(ctx,plugin.title,shortName(plugin.moduleName))));
    const openPlugin=key=>setNav({scope:nav.scope,plugin:key});
    const back=nav.plugin||nav.scope?h('button',{type:'button',className:'hv-back','aria-label':t('hvBack'),onClick:()=>nav.plugin?setNav({scope:nav.scope,plugin:null}):go(layer?'all':null)},'‹'):null;
    const bar=h('div',{className:'hv-bar'},h('div',{className:'hv-bar-left'},back,h('nav',{className:'hv-crumbs','aria-label':t('hvMine')},crumbs)),h('div',{className:'hm-tools'},inventory.at&&h('span',{className:'hv-stamp',title:t('hvSnapshotHint')},new Date(inventory.at).toLocaleTimeString()),h('button',{type:'button',className:'hm-button',onClick:reload,title:t('hvRefresh')},'↻ ',t('hvRefresh'))));
    if(inventory.status==='loading')return h('div',{className:'hv'},bar,h('p',{className:'hv-empty'},t('hvLoading')));
    if(inventory.status==='error')return h('div',{className:'hv'},bar,h('p',{role:'alert'},t('hvError')),h('p',{className:'hv-note hv-mono'},inventory.message),h('button',{type:'button',className:'hm-button',onClick:reload},t('hvRetry')));
    const sum=(list,field)=>list.reduce((total,item)=>total+(item.usage?.[field]??0),0);
    let body;
    if(plugin){
      body=h(PluginDetail,{ctx,t,plugin});
    }else if(component){
      const plugins=component.plugins.map(item=>({...item,phase:component.phases[item.key]??item.phase}));
      body=h('div',null,
        h('div',{className:'hv-hero'},h('span',{className:'hv-glyph','data-kind':component.kind,'data-size':'l','aria-hidden':true},KIND_GLYPH[component.kind]),
          h('div',{className:'hv-hero-main'},h('div',{className:'hv-hero-title'},component.kind==='preset'?component.name:shortName(component.name)),
            h('div',{className:'hv-sub'},t('k_'+component.kind),component.version?` · ${component.version}`:'',component.kind==='preset'&&component.isDefault?` · ${t('hvDefault')}`:'',component.kind==='preset'&&component.live?` · ${t('hvLive')}`:''),
            component.kind!=='preset'&&h('div',{className:'hv-sub hv-mono'},component.name))),
        component.description&&h('p',{className:'hv-desc'},textOf(ctx,component.description,'')),
        (component.error||component.broken)&&h('p',{role:'alert',className:'hv-diag'},component.error??component.broken),
        h(Stats,{items:[{label:t('hvPlugins'),value:component.counts.total},{label:t('hvUsedOf'),value:component.used,tone:component.used?'live':undefined},{label:t('hvCalls'),value:component.calls},{label:t('hvErrors'),value:component.errors,tone:component.errors?'error':undefined}]}),
        h(PhaseMeter,{counts:component.counts}),
        (component.source||component.overrides>0)&&h('dl',{className:'hv-kv',style:{marginTop:8}},component.source&&[h('dt',{key:'s'},t('hvSource')),h('dd',{key:'sv',className:'hv-mono'},component.source)],component.overrides>0&&[h('dt',{key:'o'},'Patch'),h('dd',{key:'ov'},t('hvOverrides').replace('{n}',String(component.overrides)))]),
        h('div',{style:{height:10}}),
        h(PluginGroups,{key:nav.scope,ctx,t,plugins,onOpen:openPlugin,query,setQuery}));
    }else if(layer){
      body=h('div',null,h('p',{className:'hv-desc',style:{marginTop:0}},t('ly_'+layer.id+'_d')),h(PhaseMeter,{counts:layer.counts}),h('div',{style:{height:10}}),h(PluginGroups,{key:nav.scope,ctx,t,plugins:layer.plugins,onOpen:openPlugin,query,setQuery}));
    }else if(nav.scope==='all'){
      const totals=model.totals;
      body=h('div',null,
        h('p',{className:'hv-desc',style:{marginTop:0}},t('hvAllNote')),
        h(Stats,{items:[{label:t('hvPlugins'),value:totals.total},{label:t('ph_active'),value:totals.active},{label:t('ph_disabled'),value:totals.disabled},{label:t('ph_failed'),value:totals.failed,tone:totals.failed?'error':undefined}]}),
        h('p',{className:'hv-note',style:{margin:'0 0 10px'}},t('hvTotalHow').replace('{total}',String(totals.total)).replace('{entries}',String(model.loaderEntries)).replace('{modules}',String(model.loaderModules)).replace('{presetOnly}',String(model.presetOnly))),
        h('div',{className:'hv-layers'},model.layers.map(item=>h('button',{key:item.id,type:'button',className:'hv-layer','data-failed':item.counts.failed>0,onClick:()=>go('layer:'+item.id)},
          h('span',{className:'hv-layer-name'},h('span',null,t('ly_'+item.id)),h('span',{className:'hv-tail'},item.counts.total)),
          h('span',{className:'hv-layer-desc'},t('ly_'+item.id+'_d')),
          h(PhaseMeter,{counts:item.counts})))));
    }else{
      const parts=mine.components.filter(item=>item.kind==='own'||item.kind==='dsh'||(item.kind==='preset'&&(item.isDefault||item.live)));
      const otherPresets=mine.components.filter(item=>item.kind==='preset'&&!item.isDefault&&!item.live);
      const base=mine.components.filter(item=>item.kind==='base');
      const failed=[...new Map(parts.flatMap(item=>item.plugins.filter(p=>item.phases[p.key]==='failed')).map(p=>[p.key,{...p,phase:'failed'}])).values()];
      const inHarness=new Set(parts.flatMap(item=>item.plugins.map(p=>p.key))).size;
      const used=mine.used,errors=sum(used,'errors')+failed.length;
      body=h('div',null,
        h('div',{className:'hv-hero hv-hero-card'},
          h('div',{className:'hv-hero-main'},h('div',{className:'hv-hero-title'},t('hvMine')),
            h('div',{className:'hv-tags'},
              h('span',{className:'hv-tag','data-kind':'own'},`${KIND_GLYPH.own} ${mine.counts.own} ${t('hvTagOwn')}`),
              h('span',{className:'hv-tag','data-kind':'dsh'},`${KIND_GLYPH.dsh} ${mine.counts.dsh} ${t('hvTagDsh')}`),
              mine.defaultPreset&&h('span',{className:'hv-tag','data-kind':'preset'},`${KIND_GLYPH.preset} ${mine.defaultPreset}`)),
            h('p',{className:'hv-note',style:{margin:'6px 0 0'}},t('hvMineHow').replace('{own}',String(mine.counts.own)).replace('{dsh}',String(mine.counts.dsh)).replace('{preset}',mine.defaultPreset??'—')))),
        h(Stats,{items:[{label:t('hvStatInHarness'),value:inHarness},{label:t('hvStatUsed'),value:used.length,tone:used.length?'live':undefined},{label:t('hvCalls'),value:sum(used,'calls')},{label:t('hvErrors'),value:errors,tone:errors?'error':undefined}]}),
        !mine.bundlesKnown&&h('p',{className:'hv-note'},t('hvNoBundles')),
        failed.length>0&&h('section',{className:'hv-section hv-alert'},h('h3',null,t('hvFailedList'),h('span',{className:'hv-n'},failed.length)),h('ul',{className:'hv-list'},failed.map(item=>h(PluginRow,{key:item.key,ctx,t,plugin:item,onOpen:openPlugin,max:0})))),
        h('section',{className:'hv-section'},h('h3',null,t('hvUsedNow'),h('span',{className:'hv-n'},used.length)),
          used.length?h('ul',{className:'hv-list'},used.map(item=>h(PluginRow,{key:item.key,ctx,t,plugin:item,onOpen:openPlugin,max:maxCalls(used)}))):h('p',{className:'hv-empty'},t('hvUsedNone'))),
        h('section',{className:'hv-section'},h('h3',null,t('hvParts'),h('span',{className:'hv-n'},parts.length)),
          h('ul',{className:'hv-list'},parts.map(item=>h(ComponentCard,{key:item.id,t,item,onOpen:id=>go('c:'+id)})))),
        (otherPresets.length>0||base.length>0)&&h('section',{className:'hv-section'},h('h3',null,t('hvMore')),
          h('div',{className:'hv-chips'},
            base.map(item=>h('button',{key:item.id,type:'button',className:'hv-chip hv-chip-btn',title:t('hvBase'),onClick:()=>go('c:'+item.id)},`${KIND_GLYPH.base} ${shortName(item.name)} · ${item.counts.total}`)),
            otherPresets.map(item=>h('button',{key:item.id,type:'button',className:'hv-chip hv-chip-btn',title:t('hvOtherPresets'),onClick:()=>go('c:'+item.id)},`${KIND_GLYPH.preset} ${item.name} · ${item.counts.total}`))),
          h('p',{className:'hv-note'},t('hvBase'))),
        h('button',{type:'button',className:'hv-linkbtn',style:{marginTop:12},onClick:()=>go('all')},t('hvAllDsh').replace('{n}',String(model.totals.total))));
    }
    return h('div',{className:'hv'},bar,body);
  }
  // ---- Work tree: the user's request, the harness and what it is doing, its own jobs and the plugins it called. ----
  // Control plugins go by what they do for the harness, not by their package names.
  function pmTitle(ctx,t,node){return node.key==='other'?t('pmOther'):node.control&&CONTROL_NAMES[node.key]?t(CONTROL_NAMES[node.key]):textOf(ctx,node.title,shortName(node.moduleName));}
  function pmToolLabel(tool){return tool.tool===null?'?':tool.tool==='mcp__*'?'mcp':tool.tool;}
  // Station glyphs from the vendored lot-map renderer, so plugins and tools look like the stations they work at.
  // A gear for control plugins and tools (they configure the harness), drawn in the same stroke style as the stations.
  const GEAR='M4.6,0a4.6,4.6 0 1,1 -9.2,0a4.6,4.6 0 1,1 9.2,0M1.8,0a1.8,1.8 0 1,1 -3.6,0a1.8,1.8 0 1,1 3.6,0M0,-8v3.4M0,8v-3.4M-8,0h3.4M8,0h-3.4M-5.66,-5.66l2.4,2.4M5.66,5.66l-2.4,-2.4M-5.66,5.66l2.4,-2.4M5.66,-5.66l-2.4,2.4';
  function stationIcon(station){if(station==='control')return GEAR;const id=station==='network'?'web':station;return(lot.STATIONS.find(item=>item.id===id)??lot.STATIONS.find(item=>item.id==='hooks')).icon;}
  // What the harness is doing now, as one line beside it.
  function phaseText(t,activity,graph){
    const p=activity.phase;
    if(p==='model')return t('pmPhaseModel').replace('{s}',String(activity.step??'—'));
    if(p==='tool'){
      if(activity.tools.length>1)return t('pmPhaseTools').replace('{n}',String(activity.tools.length));
      const row=activity.tools[0],owner=graph.all?.find(node=>node.tools.some(tool=>(tool.tool??null)===(row.tool??null)));
      return t('pmPhaseTool').replace('{tool}',row.tool==='mcp__*'?'mcp':row.tool??t('pmOther')).replace('{plugin}',owner?(owner.control&&CONTROL_NAMES[owner.key]?t(CONTROL_NAMES[owner.key]):owner.label):'—');
    }
    return t(p==='compact'?'pmPhaseCompact':p==='retry'?'pmPhaseRetry':p==='context'?'pmPhaseContext':p==='handoff'?'pmPhaseHandoff':'pmPhaseIdle');
  }
  const JOB_NAME={model:'pmJobModel',context:'pmJobContext',memory:'pmJobMemory',retry:'pmJobRetry'};
  const JOB_HINT={model:'pmJobModelHint',context:'pmJobContextHint',memory:'pmJobMemoryHint',retry:'pmJobRetryHint'};
  const HUB='M0,0 L0,-7.5 M0,0 L6.5,3.8 M0,0 L-6.5,3.8 M2.6,0a2.6,2.6 0 1,1 -5.2,0a2.6,2.6 0 1,1 5.2,0';
  function PluginMap({ctx,t,graph,activity,selected,onSelect,selectedTool,onSelectTool,center,reduced,openKinds=[],onKind=()=>{},openTools=false,onTools=()=>{}}){
    const L=treeLayout(graph.nodes,activity.jobs,selected,{kinds:openKinds,tools:openTools}),T=TREE;
    const dot=(path,key,running)=>running&&!reduced?h('circle',{key:key+':dot',r:2.6,className:'pm-dot'},h('animateMotion',{dur:'1.1s',repeatCount:'indefinite',path})):null;
    const keyed=fn=>event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();fn();}};
    const clip=(text,n)=>text.length>n?text.slice(0,n-1)+'…':text;
    const links=[],flows=[],nodes=[];
    const U=L.user,C=L.core;
    // The request: the user on top, wired down into the harness. It flows while the model works on a fresh request.
    const requestPath=`M${U.x},${U.y+U.r} L${C.x},${C.y-C.r}`;
    links.push(h('path',{key:'l:user',className:'pm-link pm-request',d:requestPath,'data-running':!!center.request}));
    flows.push(dot(requestPath,'f:user',!!center.request));
    nodes.push(h('g',{key:'n:user',className:'pm-user',transform:`translate(${U.x},${U.y})`,'data-tone':center.request?'run':'idle',role:'img','aria-label':`${t('pmYou')} · ${center.turn===null||center.turn===undefined?t('pmIdle'):`${t('turn')} ${center.turn}`}`},
      h('title',null,t('pmYouHint')),
      center.request&&!reduced&&h('circle',{className:'pm-wave',r:U.r}),
      h('circle',{className:'pm-body',r:U.r}),
      h('path',{className:'pm-glyph',d:stationIcon('you'),transform:'scale(.8)'}),
      h('text',{className:'pm-label pm-rim',x:U.r+9,y:-1},t('pmYou')),
      h('text',{className:'pm-count pm-rim',x:U.r+9,y:11},center.request?t('pmRequest'):center.turn===null||center.turn===undefined?t('pmIdle'):`${t('turn')} ${center.turn}`)));
    // Running branches are drawn last, so their colour sits on top of the shared trunk.
    for(const wire of [...L.wires].sort((a,b)=>Number(a.running)-Number(b.running))){
      const cls=`pm-link${wire.kind==='job'?' pm-job-link':''}${wire.control?' pm-control':''}${wire.kind==='item'?' pm-wire':''}${wire.file?' pm-wire-file':''}`;
      links.push(h('path',{key:'w:'+wire.key,className:cls,d:wire.d,'data-running':wire.running,'data-dim':!!wire.dim&&!wire.running}));
      flows.push(dot(wire.d,'d:'+wire.key,wire.running));
    }
    // Each tier is named and numbered top-down, so the layers read apart at a glance.
    const TIER_NAME={user:'pmTierUser',core:'pmTierHarness',jobs:'pmJobs',plugins:'pmPlugins'};
    const caps=L.tiers.map((tier,index)=>h('g',{key:'t:'+tier.key,className:'pm-tier','data-tier':tier.key},
      h('text',{className:'pm-cap',x:14,y:tier.top+14},`${index+1} · ${t(TIER_NAME[tier.key])}${tier.key==='plugins'?` · ${graph.total}`:''}`)));
    // Inside the plugin tier: a caption per kind of work, and a dashed band for the plugins that only control the harness.
    const CAT_NAME={files:'pmCatFiles',shell:'pmCatShell',web:'pmCatWeb',skills:'pmCatSkills',you:'pmCatYou',other:'pmCatOther'};
    const kinds=[...L.bands.map(band=>h('g',{key:'b:'+band.key,className:'pm-band'},
        h('rect',{className:'pm-band-rect',x:12,y:band.top,width:L.width-24,height:band.bottom-band.top,rx:8}),
        h('text',{className:'pm-cap pm-band-cap',x:20,y:band.top+12},t('pmControlBand')))),
      ...L.groups.map(group=>h('g',{key:'g:'+group.key,className:'pm-kind','data-kind':group.category},
        h('path',{className:'pm-kind-rule',d:`M${group.x0.toFixed(1)},${group.y-3} L${group.x0.toFixed(1)},${group.y} L${group.x1.toFixed(1)},${group.y} L${group.x1.toFixed(1)},${group.y-3}`}),
        h('text',{className:'pm-kind-cap pm-rim',x:group.mid,y:group.y+3,style:{textAnchor:'middle'}},t(CAT_NAME[group.category]))))];    for(const row of L.rows){
      const r=row.r;
      if(row.type==='job'){
        const job=row.job,isSel=selected===row.key,live=job.running>0,lastRow=job.live??job.last;
        const line=live?`▶ ${job.key==='model'?`${t('step')} ${lastRow?.step??'—'}`:t(job.key==='memory'?'pmPhaseCompact':job.key==='retry'?'pmPhaseRetry':'pmPhaseContext')}`:job.calls?`${job.calls} ${t('pmTimes')}${job.errors?` · ${job.errors} ✕`:''}${lastRow?.end&&lastRow.start&&job.key!=='context'?` · ${formatTime(lastRow.end-lastRow.start)}`:''}`:t('pmJobNone');
        const pick=()=>onSelect(isSel?null:row.key);
        nodes.push(h('g',{key:'n:'+row.key,className:'pm-node pm-job',transform:`translate(${row.x},${row.y.toFixed(1)})`,role:'button',tabIndex:0,'aria-pressed':isSel,'aria-label':`${t(JOB_NAME[job.key])} · ${line}`,'data-tone':live?'run':job.errors?'err':isSel?'sel':'idle','data-dim':!!selected&&!isSel&&!live,'data-selected':isSel,'data-empty':!job.calls,onClick:event=>{event.stopPropagation();pick();},onKeyDown:keyed(pick)},
          h('title',null,`${t(JOB_NAME[job.key])}\n${t(JOB_HINT[job.key])}`),
          live&&!reduced&&h('circle',{className:'pm-wave',r}),
          isSel&&h('circle',{className:'pm-select',r:r+4}),
          h('circle',{className:'pm-body',r}),
          h('path',{className:'pm-glyph',d:stationIcon(job.station),transform:'scale(.78)'}),
          h('text',{className:'pm-label pm-rim',y:r+13},t(JOB_NAME[job.key])),
          h('text',{className:'pm-count pm-rim','data-live':live,y:r+24},clip(line,22))));
        continue;
      }
      if(row.type==='plugin'){
        const node=row.node,isSel=row.selected,dim=!!selected&&!isSel&&!(node.running>0);
        const tone=node.running>0?'run':node.errors>0?'err':isSel?'sel':'idle';
        const name=node.group?t('pmGroup').replace('{n}',String(node.members.length)):node.control&&CONTROL_NAMES[node.key]?t(CONTROL_NAMES[node.key]):node.label;
        const title=node.group?t('pmGroupHint').replace('{n}',String(node.members.length)):`${pmTitle(ctx,t,node)}${node.control?`\n${t('pmControlHint')}`:''}`;
        const line=node.now?`▶ ${node.now}`:`${node.calls} ${t('hvCalls')}`;
        const pick=()=>onSelect(isSel?null:node.key);
        nodes.push(h('g',{key:'n:'+node.key,className:'pm-node',transform:`translate(${row.x},${row.y.toFixed(1)})`,role:'button',tabIndex:0,'aria-pressed':isSel,'aria-expanded':isSel,'aria-label':`${title} · ${node.calls} ${t('hvCalls')}${node.running?` · ${node.running} ${t('active')}`:''}`,'data-tone':tone,'data-dim':dim,'data-selected':isSel,'data-group':!!node.group,onClick:event=>{event.stopPropagation();pick();},onKeyDown:keyed(pick)},
          h('title',null,`${title}${node.moduleName?`\n${node.moduleName}`:''}${node.now?`\n▶ ${node.now}`:''}`),
          node.running>0&&!reduced&&h('circle',{className:'pm-wave',r}),
          isSel&&h('circle',{className:'pm-select',r:r+4}),
          h('circle',{className:'pm-body',r}),
          node.group?h('path',{className:'pm-glyph pm-group-glyph',d:'M-5.5,0h.01M0,0h.01M5.5,0h.01'}):h('path',{className:'pm-glyph',d:stationIcon(node.station),transform:'scale(.78)'}),
          h('text',{className:'pm-label pm-rim',y:r+13},clip(name??'',T.chars),h('tspan',{className:'pm-caret',dx:3},isSel?'▾':'▸')),
          h('text',{className:'pm-count pm-rim','data-live':!!node.now,y:r+24},clip(line,14)),
          node.errors>0&&h('g',{transform:`translate(${r-4},${-r+4})`},h('circle',{className:'pm-err',r:6.5}),h('text',{className:'pm-err-text',y:3},node.errors>9?'9+':node.errors))));
        continue;
      }
      // "+N tools" under the opened plugin: shows all its tools on the map, and back.
      if(row.type==='more'){
        const text=row.group?`+${row.hidden} ${t('pmKindPlugin')}`:row.open?t('pmToolsLess'):t('pmToolsMore').replace('{n}',String(row.hidden));
        const toggle=()=>onTools(!row.open);
        nodes.push(row.group?h('text',{key:'more',className:'pm-count pm-rim',x:row.x,y:row.y,style:{textAnchor:'end'}},text):h('text',{key:'more',className:'pm-more pm-rim',x:row.x,y:row.y,style:{textAnchor:'end'},role:'button',tabIndex:0,'aria-expanded':!!row.open,onClick:event=>{event.stopPropagation();toggle();},onKeyDown:keyed(toggle)},text));
        continue;
      }
      // "+N" inside a kind with many plugins: opens the kind in place to show all of them, and closes it again.
      if(row.type==='chip'){
        const chip=row.chip,toggle=()=>onKind(chip.category);
        const label=chip.open?t('pmKindLess'):t('pmKindMore').replace('{n}',String(chip.hidden));
        nodes.push(h('g',{key:'n:'+row.key,className:'pm-node pm-chip',transform:`translate(${row.x.toFixed(1)},${row.y.toFixed(1)})`,role:'button',tabIndex:0,'aria-expanded':!!chip.open,'aria-label':`${label} · ${chip.total} ${t('hvPlugins')}`,'data-tone':chip.running>0&&!chip.open?'run':'idle','data-dim':!!selected,onClick:event=>{event.stopPropagation();toggle();},onKeyDown:keyed(toggle)},
          h('title',null,chip.open?t('pmKindLess'):t('pmKindMoreHint').replace('{n}',String(chip.hidden))),
          h('circle',{className:'pm-body pm-chip-body',r}),
          h('text',{className:'pm-chip-text',y:4},chip.open?'−':`+${chip.hidden}`),
          h('text',{className:'pm-count pm-rim',y:r+16},label),
          !chip.open&&h('text',{className:'pm-count pm-rim',y:r+27},`${chip.calls} ${t('hvCalls')}`)));
        continue;
      }
      // An item under the selected plugin: a tool (circle), a subagent (ringed), a skill it ran (square), or a member plugin.
      const f=L.focus,tool=row.tool,file=row.target?row.file:null,stat=file??tool;
      const kindKey=row.kind==='plugin'?'pmKindPlugin':row.kind==='file'?'pmKindFile':row.kind==='skill'?'pmKindSkill':row.kind==='target'?'pmKindTarget':row.kind==='agent'?'pmKindAgent':'pmKindTool';
      const tone=stat.running>0?'run':stat.errors>0?'err':'idle';
      const member=row.kind==='plugin'?row.plugin:null;
      const picked=member?selected===member.key:selectedTool!==undefined&&selectedTool===(tool.tool??null)&&!file;
      const pick=member?()=>onSelect(picked?f.node.key:member.key):()=>onSelectTool(picked?undefined:(tool.tool??null));
      const name=member?(member.control&&CONTROL_NAMES[member.key]?t(CONTROL_NAMES[member.key]):member.label):file?file.name:pmToolLabel(tool);
      const line=file?(file.running?t('pmFileNow'):`${file.calls} ${t('hvCalls')}`):tool.errors?`${tool.calls} ${t('hvCalls')} · ${tool.errors} ✕`:`${tool.calls} ${t('hvCalls')}`;
      nodes.push(h('g',{key:row.key,className:'pm-tool','data-kind':row.kind,transform:`translate(${row.x},${row.y.toFixed(1)})`,'data-tone':picked&&tone==='idle'?'sel':tone,'data-selected':picked,'data-dim':member?selected!==f.node.key&&!picked:selectedTool!==undefined&&selectedTool!==(tool.tool??null),role:'button',tabIndex:0,'aria-pressed':picked,'aria-label':`${t(kindKey)} ${name} · ${line}`,onClick:event=>{event.stopPropagation();pick();},onKeyDown:keyed(pick)},
        h('title',null,`${t(kindKey)}: ${name}${file?` · ${tool.tool}`:''} · ${line}`),
        stat.running>0&&!reduced&&(file?h('rect',{className:'pm-wave',x:-r,y:-r,width:2*r,height:2*r,rx:4}):h('circle',{className:'pm-wave',r})),
        picked&&h('circle',{className:'pm-select',r:r+4}),
        file?h('rect',{className:'pm-body',x:-r,y:-r,width:2*r,height:2*r,rx:4}):h('circle',{className:'pm-body',r}),
        row.kind==='agent'&&h('circle',{className:'pm-agent-ring',r:r+2.5}),
        h('path',{className:'pm-glyph',d:stationIcon(member?member.station:tool.station??f.node.station),transform:file?'scale(.52)':'scale(.62)'}),
        h('text',{className:'pm-tool-name pm-rim',y:r+12},clip(name??'?',T.chars)),
        h('text',{className:'pm-count pm-rim',y:r+22},clip(line,14))));
    }
    const phase=phaseText(t,activity,graph),busy=activity.phase!=='idle';
    const coreLine=`${phase}${activity.turn!==null&&activity.turn!==undefined&&busy?` · ${t('turn')} ${activity.turn}`:''}`;
    return h('div',{className:'pm-wrap'},h('svg',{className:'pm-svg pm-tree',viewBox:`0 0 ${L.width} ${L.height}`,role:'group','aria-label':t('pmAria'),onClick:()=>onSelect(null)},
      caps,kinds,links,flows,
      h('g',{className:'pm-core','data-thinking':busy,'data-phase':activity.phase,'data-reconfig':!!center.reconfig,transform:`translate(${C.x},${C.y})`,role:'button',tabIndex:0,'aria-label':`${t('pmHarness')} · ${center.name??'DSH'} · ${coreLine}`,onClick:event=>{event.stopPropagation();onSelect(null);},onKeyDown:keyed(()=>onSelect(null))},
        h('title',null,`${t('pmHarness')} · ${center.name??'DSH'}\n${coreLine}`),
        h('circle',{className:'pm-core-halo',r:C.r+6}),
        center.reconfig&&!reduced&&h('circle',{key:'rc:'+center.reconfig.id,className:'pm-reconfig',r:C.r+3}),
        h('circle',{className:'pm-core-body',r:C.r}),
        h('path',{className:'pm-core-hub',d:HUB,transform:'scale(1.35)'}),
        h('text',{className:'pm-core-kicker',x:C.r+11,y:-11},t('pmHarness').toUpperCase()),
        h('text',{className:'pm-core-name',x:C.r+11,y:4},clip(center.name??'DSH',22)),
        h('text',{className:'pm-core-line','data-live':busy,x:C.r+11,y:18,'aria-live':'polite'},`${busy?'▶ ':''}${clip(coreLine,32)}`),
        center.reconfig&&h('text',{key:'rt:'+center.reconfig.id,className:'pm-reconfig-text pm-rim',x:C.r+11,y:31},`⟳ ${t('pmReconfig')}`)),
      nodes,
      graph.total===0&&h('text',{className:'pm-empty',x:L.width/2,y:L.tiers.at(-1).top+T.head+T.drop+T.r1,style:{textAnchor:'middle'}},t('pmEmpty'))));
  }
  function PluginFocus({ctx,t,node,onClose,onOpenHarness,onTool}){
    const max=node.tools.reduce((top,tool)=>Math.max(top,tool.calls),0);
    return h('section',{className:'hv pm-focus','aria-label':pmTitle(ctx,t,node)},
      h('div',{className:'hv-hero',style:{marginBottom:10}},h('span',{className:'pm-station','aria-hidden':true},h('svg',{viewBox:'-12 -12 24 24',width:22,height:22},h('path',{d:stationIcon(node.station)}))),
        h('div',{className:'hv-hero-main'},h('div',{className:'hv-hero-title',style:{fontSize:13.5}},pmTitle(ctx,t,node)),node.moduleName&&h('div',{className:'hv-sub hv-mono'},node.moduleName)),
        node.moduleName&&h(Pill,{t,phase:node.phase}),
        h('button',{type:'button',className:'hv-back','aria-label':t('pmClose'),onClick:onClose},'×')),
      h(Stats,{items:[{label:t('hvCalls'),value:node.calls},{label:t('active'),value:node.running,tone:node.running?'live':undefined},{label:t('hvErrors'),value:node.errors,tone:node.errors?'error':undefined},{label:t('hvLast'),value:node.last?new Date(node.last).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'—'}]}),
      node.control&&h('p',{className:'hv-note',style:{margin:'2px 0 6px'}},t('pmControlHint')),
      h('section',{className:'hv-section',style:{marginTop:4}},h('h3',null,t('pmTools'),h('span',{className:'hv-n'},node.tools.length)),
        h('ul',{className:'hv-list pm-tools'},node.tools.map(tool=>h('li',{key:String(tool.tool),'data-running':tool.running>0,className:'pm-tool-row',role:'button',tabIndex:0,title:t('pmPickTool'),onClick:()=>onTool(tool.tool??null),onKeyDown:event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();onTool(tool.tool??null);}}},
          h('span',{className:'hv-mono pm-tool-name-cell'},tool.tool??t('pmOther')),
          h('span',{className:'hv-spark','aria-hidden':true},h('span',{'data-running':tool.running>0,style:{width:Math.max(4,Math.round(tool.calls/Math.max(1,max)*100))+'%'}}),tool.errors>0&&h('span',{'data-tone':'error',style:{width:Math.round(tool.errors/Math.max(1,max)*100)+'%'}})),
          h('span',{className:'hv-tail'},tool.running?h('span',{className:'hv-live'},`${tool.running} ${t('active')} · `):null,`${tool.calls} ${t('hvCalls')}`,tool.errors?h('span',{style:{color:PHASE_COLOR.failed}},` · ${tool.errors} ${t('hvErrors')}`):null))))),
      h('p',{className:'hv-note',style:{marginTop:2}},t('pmPickTool')),
      node.moduleName&&h('button',{type:'button',className:'hv-linkbtn',style:{marginTop:8},onClick:()=>onOpenHarness(node.key)},t('pmOpenDetail')));
  }
  // One tool's log: every retained call of that tool, newest first, with what it did, its result and timing.
  function ToolFocus({ctx,t,node,tool,rows,log,allTools,onBack,onClose}){
    const [openId,setOpenId]=React.useState(null);
    // The tool's own session log (latest calls, kept even after the rows roll off) merged with any newer retained rows.
    const byId=new Map();
    for(const item of log??[])byId.set(item.id,item);
    for(const row of rows)if(row.kind==='tool'&&(row.tool??null)===(tool.tool??null))byId.set(row.id,row);
    const calls=[...byId.values()].sort((a,b)=>b.start-a.start);
    const done=calls.filter(row=>row.end!==null&&row.end!==undefined);
    const avg=done.length?done.reduce((sum,row)=>sum+(row.end-row.start),0)/done.length:null;
    const clock=value=>value===null||value===undefined?'—':new Date(value).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
    const shown=calls.slice(0,40);
    const statusText=status=>t(status==='running'?'running':status==='error'?'pmStError':status==='success'?'pmStOk':'pmStOther');
    return h('section',{className:'hv pm-focus','aria-label':tool.tool??t('pmOther')},
      h('div',{className:'hv-hero',style:{marginBottom:10}},
        h('button',{type:'button',className:'hv-back','aria-label':t('hvBack'),title:t('hvBack'),onClick:onBack},'‹'),
        h('span',{className:'pm-station','aria-hidden':true},h('svg',{viewBox:'-12 -12 24 24',width:22,height:22},h('path',{d:stationIcon(tool.station??node.station)}))),
        h('div',{className:'hv-hero-main'},h('div',{className:'hv-hero-title hv-mono',style:{fontSize:13.5}},tool.tool??t('pmOther')),h('div',{className:'hv-sub'},`${t('pmOfPlugin')} ${pmTitle(ctx,t,node)}`)),
        h('button',{type:'button',className:'hv-back','aria-label':t('pmClose'),onClick:onClose},'×')),
      h(Stats,{items:[{label:t('hvCalls'),value:tool.calls},{label:t('active'),value:tool.running,tone:tool.running?'live':undefined},{label:t('hvErrors'),value:tool.errors,tone:tool.errors?'error':undefined},{label:t('pmAvg'),value:avg===null?'—':formatTime(avg)}]}),
      h('section',{className:'hv-section',style:{marginTop:4}},h('h3',null,t('pmToolLog'),h('span',{className:'hv-n'},calls.length)),
        calls.length<tool.calls&&h('p',{className:'hv-note'},t('pmLogPartial').replace('{n}',String(calls.length)).replace('{m}',String(tool.calls))),
        shown.length?h('ol',{className:'pm-log'},shown.map(row=>{
          const open=openId===row.id,toggle=()=>setOpenId(open?null:row.id);
          return h('li',{key:row.id,'data-status':row.status,'data-open':open},
            h('div',{className:'pm-log-hit',role:'button',tabIndex:0,'aria-expanded':open,onClick:toggle,onKeyDown:event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();toggle();}}},
              h('div',{className:'pm-log-head'},
                h('span',{className:'pm-log-mark','aria-hidden':true},symbols[row.status]??'?'),
                h('span',{className:'pm-log-what'},actionText(row.action??row.label,t)),
                h('span',{className:'pm-log-time'},row.end!==null&&row.end!==undefined?formatTime(row.end-row.start):t('running')),
                h('span',{className:'pm-log-caret','aria-hidden':true},open?'▾':'▸')),
              !open&&row.detail&&h('div',{className:'pm-log-detail hv-mono',title:row.detail},row.detail),
              !open&&h('div',{className:'pm-log-meta'},`${clock(row.start)} · ${t('turn')} ${row.turn??'—'} · ${t('step')} ${row.step??'—'} · ${statusText(row.status)}`)),
            open&&h(LogDetail,{t,row,tool,rows,allTools,clock,statusText}));
        })):h('p',{className:'hv-empty'},t(log===undefined?'pmNeedRestart':'pmNoLog'))));
  }
  // One call, expanded: timing, where it ran (turn, step, the model step that dispatched it), the other calls made in
  // that same step, and its id. Only what the session projection recorded: arguments and results are never stored.
  function LogDetail({t,row,tool,rows,allTools,clock,statusText}){
    const exact=value=>value===null||value===undefined?'—':`${clock(value)}.${String(Math.floor(value%1000)).padStart(3,'0')}`;
    const sameStep=[];
    const seen=new Set([row.id]);
    const add=(item,name)=>{if(seen.has(item.id)||item.turn!==row.turn||item.step!==row.step||row.turn===null)return;seen.add(item.id);sameStep.push({...item,toolName:name});};
    for(const item of rows)if(item.kind==='tool')add(item,item.tool);
    for(const [name,entry] of Object.entries(allTools??{}))for(const item of entry?.log??[])add(item,name);
    sameStep.sort((a,b)=>a.start-b.start);
    const model=rows.findLast(item=>item.kind==='model'&&item.turn===row.turn&&item.step===row.step);
    const order=sameStep.filter(item=>item.start<row.start).length+1;
    const kv=(label,value,mono)=>[h('dt',{key:label+':k'},label),h('dd',{key:label+':v',className:mono?'hv-mono':undefined},value)];
    return h('div',{className:'pm-log-more'},
      h('dl',{className:'pm-log-kv'},
        kv(t('pmLogStatus'),h('span',{'data-status':row.status,className:'pm-log-status'},`${symbols[row.status]??'?'} ${statusText(row.status)}`)),
        kv(t('pmLogAction'),actionText(row.action??row.label,t)),
        row.detail&&kv(t('pmLogTarget'),row.detail,true),
        kv(t('pmLogStart'),exact(row.start),true),
        kv(t('pmLogEnd'),row.end===null||row.end===undefined?t('running'):exact(row.end),true),
        kv(t('pmLogDur'),row.end===null||row.end===undefined?`${formatTime(Date.now()-row.start)} · ${t('running')}`:formatTime(row.end-row.start),true),
        kv(t('pmLogWhere'),`${t('turn')} ${row.turn??'—'} · ${t('step')} ${row.step??'—'}${sameStep.length?` · ${t('pmLogOrder').replace('{n}',String(order)).replace('{m}',String(sameStep.length+1))}`:''}`),
        model&&kv(t('pmLogModel'),`${statusText(model.status)}${model.end!==null&&model.end!==undefined?' · '+formatTime(model.end-model.start):''}`),
        kv(t('pmLogId'),row.id,true)),
      h('div',{className:'pm-log-sub'},t('pmLogSame'),h('span',{className:'hv-n'},sameStep.length)),
      sameStep.length?h('ul',{className:'pm-log-same'},sameStep.map(item=>h('li',{key:item.id,'data-status':item.status},
        h('span',{'aria-hidden':true},symbols[item.status]??'?'),
        h('span',{className:'hv-mono pm-log-same-tool'},item.toolName??t('pmOther')),
        h('span',{className:'pm-log-same-what'},`${actionText(item.action??item.label,t)}${item.detail?' · '+item.detail:''}`),
        h('span',{className:'pm-log-time'},item.end!==null&&item.end!==undefined?formatTime(item.end-item.start):t('running'))))):h('p',{className:'pm-log-none'},t('pmLogAlone')),
      h('p',{className:'pm-log-note'},t('pmLogPrivacy')));
  }
  function MapPanel({useProjection,useTabInfo,sessionId,ctx}){
    const t=useLanguage(ctx),state=useProjection('harnessMap'),pressure=useProjection('contextPressure');
    const info=useTabInfo();
    const [filter,setFilter]=React.useState('all');
    const [focusPlugin,setFocusPlugin]=React.useState(null);
    const [view,setViewState]=React.useState(lastView);const setView=value=>{lastView=value;setViewState(value);};
    const [selected,setSelected]=React.useState(null);
    const [harnessFocus,setHarnessFocus]=React.useState(null);
    const [selectedTool,setSelectedTool]=React.useState(undefined);
    const [openKinds,setOpenKinds]=React.useState([]);
    const [openTools,setOpenTools]=React.useState(false);
    const choosePlugin=key=>{setSelected(key);setSelectedTool(undefined);setOpenTools(false);};
    const toggleKind=kind=>setOpenKinds(list=>list.includes(kind)?list.filter(item=>item!==kind):[...list,kind]);
    React.useEffect(()=>{setFilter('all');setSelected(null);setSelectedTool(undefined);},[sessionId]);
    const [reduced,setReduced]=React.useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const [documentVisible,setDocumentVisible]=React.useState(()=>!document.hidden);
    React.useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');const change=()=>setReduced(media.matches);media.addEventListener('change',change);return()=>media.removeEventListener('change',change);},[]);
    React.useEffect(()=>{const change=()=>setDocumentVisible(!document.hidden);document.addEventListener('visibilitychange',change);return()=>document.removeEventListener('visibilitychange',change);},[]);
    const visible=documentVisible&&info.tab.visible;
    const baseline=React.useRef(null);
    const board=React.useMemo(()=>boardFrom(state,pressure),[state,pressure]);
    const drawing=React.useMemo(()=>{
      if(view!=='stations')return null;
      const now=Date.now();
      const prior=baseline.current?.sessionId===sessionId?baseline.current.value:null;
      const frame=presentationBoard(board,prior,now,visible);
      baseline.current={sessionId,value:frame.previous};
      const names=Object.fromEntries(lot.STATIONS.map(station=>[station.id,t(station.id==='web'?'network':station.id).replace(/[<>&"]/g,char=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[char]))]));
      return lot.drawMap(frame.display,now,{theme:'dark',background:'transparent',colors:{ground:'var(--dsw-alias-bg-base)',raised:'var(--dsw-alias-bg-layer-1)',line:'var(--dsw-alias-border-l2)',spoke:'var(--dsw-alias-border-l1)',bone:'var(--dsw-alias-label-primary)',ash:'var(--dsw-alias-label-secondary)',dim:'var(--dsw-alias-label-secondary)',accent:'#4d6bfe',hot:'#4d6bfe',red:'var(--dsw-alias-state-error-primary)',mem:'#4d6bfe',memHot:'#4d6bfe',trail:'var(--dsw-alias-label-secondary)'},layout:'you-top',core:'HARNESS',motion:!reduced&&visible?'full':'reduced',contextCost:false,t:{stations:names}});
    },[board,sessionId,visible,reduced,t,view]);
    const rows=state?.rows??[],running=rows.filter(row=>row.status==='running');
    const [inventory,reloadInventory]=useInventory(ctx,visible&&view!=='harness');
    const graph=React.useMemo(()=>pluginGraph(inventory.snapshot,rows,state?.tools??null,Infinity),[inventory.snapshot,rows,state?.tools]);
    // A short-lived phase (fresh context, results handed back) fades on its own: redraw once it has passed.
    const [,setTick]=React.useState(0);
    const activity=harnessActivity(rows,Date.now());
    React.useEffect(()=>{if(view!=='map'||!['context','handoff'].includes(activity.phase))return;const id=setTimeout(()=>setTick(value=>value+1),2600);return()=>clearTimeout(id);},[view,activity.phase,rows]);
    const badges=React.useMemo(()=>inventory.snapshot?mapPlugins(inventory.snapshot,rows,2,state?.tools??null):null,[inventory.snapshot,rows,state?.tools]);
    const openPlugin=(station,key)=>{setFilter(station);setFocusPlugin(key);};
    const entries=feedEntries(rows,state?.model?.name,t('step'),value=>actionText(value,t));
    const now=nowLine(entries,state?.model?.name,board.context,key=>t(key),t(state?'waiting':'unavailable'),count=>' '+t('andMore').replace('{count}',String(count)));
    const views=['map','stations','harness'];
    const nowBar=h('div',{className:'hm-now'},h('span',{className:'hm-now-what','aria-live':'polite',title:now.what},now.what),h('span',{className:'hm-now-meter',title:now.meter},now.meter));
    let content;
    if(view==='harness'){
      content=h(HarnessPanel,{key:harnessFocus??'root',ctx,t,rows,totals:state?.tools??null,visible,focus:harnessFocus});
    }else if(view==='stations'){
      content=h(React.Fragment,null,
        // Trusted, vendored pure renderer. Every dynamic text is escaped by upstream drawMap.
        h(LiveSvg,{visible,markup:drawing,filter,onFilter:value=>{setFilter(value);setFocusPlugin(null);},badges,onPlugin:openPlugin,t,label:`${t('title')} · ${running.length} ${t('active')} · ${board.context===undefined?t('noContext'):'≈'+Math.round(board.context)+'% '+t('context')}`}),
        nowBar,
        filter!=='all'&&h(StationPlugins,{key:filter,ctx,t,station:filter,rows,totals:state?.tools??null,total:state?.counts?.[filter]??0,inventory,reload:reloadInventory,focus:focusPlugin}),
        h('section',{className:'hm-feed','aria-label':t('recent')},h('div',{className:'hm-feed-controls'},h('span',{className:'hm-filter-caption','aria-live':'polite'},filter==='all'?t('all'):`${t('filter')}: ${t(filter)}`),h('button',{type:'button',className:'hm-button','aria-pressed':filter==='all',onClick:()=>setFilter('all')},t('all'))),h(LiveRows,{key:sessionId,entries:filter==='all'?entries:entries.filter(entry=>entry.station===filter),t}),filter!=='all'&&!entries.some(entry=>entry.station===filter)&&h('p',{className:'hm-sub'},t('noData'))));
    }else{
      const focusJob=typeof selected==='string'&&selected.startsWith('job:')?activity.jobs.find(job=>'job:'+job.key===selected)??null:null;
      const focusNode=selected&&!focusJob?(graph.all??graph.nodes).find(node=>node.key===selected)??graph.nodes.find(node=>node.key===selected)??null:null;
      const focusTool=focusNode&&selectedTool!==undefined?focusNode.tools.find(tool=>(tool.tool??null)===selectedTool)??null:null;
      const names=focusTool?new Set([focusTool.tool]):focusNode?new Set((focusNode.group?focusNode.members.flatMap(member=>member.tools):focusNode.tools).map(tool=>tool.tool)):null;
      const mapEntries=focusJob?feedEntries(rows.filter(row=>jobOf(row)===focusJob.key),state?.model?.name,t('step'),value=>actionText(value,t)):focusNode?feedEntries(rows.filter(row=>row.kind==='tool'&&names.has(row.tool??null)),state?.model?.name,t('step'),value=>actionText(value,t)):entries;
      const liveModel=rows.findLast(row=>row.kind==='model'&&row.status==='running');
      // A request is in flight from the user while the model works on the first step of its turn.
      const request=!!liveModel&&!rows.some(row=>row.kind==='model'&&row.turn===liveModel.turn&&row.start<liveModel.start);
      // The last plugin_manager call that changed which plugins run: the core pulses once for it, then the note fades.
      const reconfigRow=[...rows,...(state?.tools?.plugin_manager?.log??[])].filter(row=>row.status==='success'&&RECONFIG_ACTIONS.has(row.action)&&row.end!==null&&row.end!==undefined).sort((a,b)=>b.end-a.end)[0];
      const reconfig=reconfigRow&&Date.now()-reconfigRow.end<15000?reconfigRow:null;
      const center={name:state?.model?.name??null,context:board.context,thinking:!!liveModel,request,turn:state?.cursor?.turn??null,reconfig};
      content=h(React.Fragment,null,
        h(PluginMap,{ctx,t,graph,activity,selected:focusJob?selected:focusNode?.key??null,onSelect:choosePlugin,selectedTool:focusTool?(focusTool.tool??null):undefined,onSelectTool:setSelectedTool,center,reduced,openKinds,onKind:toggleKind,openTools,onTools:setOpenTools}),
        nowBar,
        focusTool?h(ToolFocus,{key:focusNode.key+':'+focusTool.tool,ctx,t,node:focusNode,tool:focusTool,rows,allTools:state?.tools??null,log:focusTool.tool?state?.tools?.[focusTool.tool]?.log:null,onBack:()=>setSelectedTool(undefined),onClose:()=>choosePlugin(null)})
        :focusJob?h('section',{className:'hv pm-focus','aria-label':t(JOB_NAME[focusJob.key])},h('div',{className:'hv-hero',style:{marginBottom:6}},h('span',{className:'pm-station','aria-hidden':true},h('svg',{viewBox:'-12 -12 24 24',width:22,height:22},h('path',{d:stationIcon(focusJob.station)}))),h('div',{className:'hv-hero-main'},h('div',{className:'hv-hero-title',style:{fontSize:13.5}},t(JOB_NAME[focusJob.key])),h('div',{className:'hv-sub'},t('pmJobOwn'))),h('button',{type:'button',className:'hv-back','aria-label':t('pmClose'),onClick:()=>choosePlugin(null)},'×')),h('p',{className:'hv-note',style:{margin:0}},t(JOB_HINT[focusJob.key]))):focusNode&&!focusNode.group&&h(PluginFocus,{key:focusNode.key,ctx,t,node:focusNode,onClose:()=>choosePlugin(null),onTool:setSelectedTool,onOpenHarness:key=>{setHarnessFocus(key);setView('harness');}}),
        h('section',{className:'hm-feed','aria-label':t('recent')},h('div',{className:'hm-feed-controls'},h('span',{className:'hm-filter-caption','aria-live':'polite'},focusJob?`${t('pmFilter')}: ${t(JOB_NAME[focusJob.key])}`:focusTool?`${t('pmFilter')}: ${focusTool.tool??t('pmOther')}`:focusNode?`${t('pmFilter')}: ${focusNode.group?t('pmGroup').replace('{n}',String(focusNode.members.length)):pmTitle(ctx,t,focusNode)}`:t('all')),(focusNode||focusJob)&&h('button',{type:'button',className:'hm-button',onClick:()=>choosePlugin(null)},t('all'))),h(LiveRows,{key:sessionId+':'+(focusJob?selected:focusNode?.key??'all')+':'+(focusTool?.tool??''),entries:mapEntries,t})));
    }
    return h('section',{className:'hm-root','aria-label':t('title')},h('style',null,css+feedCss+detailCss+selectionCss+asciiCss+harnessCss+treeCss),
      h('header',{className:'hm-toolbar'},h('h2',{className:'hm-title'},t('title')),h('div',{className:'hm-tools'},h('div',{className:'hm-views',role:'group'},views.map(key=>h('button',{key,type:'button','aria-pressed':view===key,onClick:()=>{setHarnessFocus(null);setView(key);}},t(key==='map'?'viewMap':key==='stations'?'viewStations':'viewHarness')))),view!=='harness'&&h('span',{className:'hm-live'},'● ',t('live')))),
      content);
  }
  const dockCss=`.hm-launcher{display:inline-flex;margin:0}.hm-dock{display:inline-flex;align-items:center;gap:8px;white-space:nowrap;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);border-radius:999px;padding:4px 10px;font:inherit;font-size:12px;font-weight:600;line-height:18px;cursor:pointer;transition:border-color .15s,background .15s}.hm-dock:hover{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-layer-1))}.hm-dock:focus-visible{outline:2px solid #4d6bfe;outline-offset:1px}.hm-dock-icon{flex:none;fill:currentColor;stroke:currentColor;stroke-width:1.1;stroke-linecap:round}.hm-dock-icon path{fill:none;opacity:.6}.hm-dock-core{fill:none;stroke-width:1.4}.hm-dock[data-tone=run] .hm-dock-icon,.hm-dock[data-tone=think] .hm-dock-core{color:#4d6bfe;stroke:#4d6bfe}.hm-dock-chip{display:inline-flex;align-items:center;gap:5px;font-weight:500;font-size:11px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}.hm-dock-dot{width:7px;height:7px;border-radius:50%;background:#4d6bfe;animation:hm-dock-pulse 1.2s ease-in-out infinite}@keyframes hm-dock-pulse{50%{opacity:.35}}@media (prefers-reduced-motion:reduce){.hm-dock-dot{animation:none}}`;
  return{inject:['slots','locale','sidebarRightTabs','sidebarRight'],apply(ctx){
    ctx.effect(()=>ctx.locale.register(NS,dicts));const t=ctx.locale.bind(NS);
    // Optional dependency: this sub-fiber runs only while remote.pluginInventory exists, so the map still loads without it.
    ctx.inject(['remote','remote.pluginInventory'],sub=>{const api=sub.remote.pluginInventory;inventoryRemote={list:()=>api.list()};sub.effect(()=>()=>{inventoryRemote=null;});});
    ctx.inject(['remote','remote.pluginManager'],sub=>{const api=sub.remote.pluginManager;bundleRemote={listBundles:()=>api.listBundles()};sub.effect(()=>()=>{bundleRemote=null;});});
    ctx.effect(()=>ctx.sidebarRightTabs.register({id:ID,kind:KIND,priority:'extension',title:()=>t('title'),guide:[{id:'map',order:25,title:()=>t('title'),description:()=>t('guide')}]}));
    ctx.slots.inject('sidebar.right.pane.tab',()=>ctx.slots.register({name:'sidebar.right.pane.tab',key:ID},props=>h(Boundary,{key:props.sessionId,message:t('failure')},h(MapPanel,{...props,ctx}))));
    ctx.slots.inject('conversation.composer.dock',()=>ctx.slots.register({name:'conversation.composer.dock',id:'harness-map-launcher',order:25},function Launcher(props){
      // Dock pill in the style of the other composer chips: map glyph, name, and a live status chip.
      const t=useLanguage(ctx);
      const state=typeof props?.useProjection==='function'?props.useProjection('harnessMap'):null;
      const rows=Array.isArray(state?.rows)?state.rows:[];
      const running=rows.filter(row=>row.kind==='tool'&&row.status==='running').length;
      const calls=state?.tools?Object.values(state.tools).reduce((sum,item)=>sum+(item?.calls??0),0):0;
      const thinking=rows.some(row=>row.kind==='model'&&row.status==='running');
      const tone=running>0?'run':thinking?'think':'idle';
      return h('div',{className:'hm-launcher'},h('style',null,dockCss),
        h('button',{type:'button',className:'hm-dock','data-tone':tone,title:t('open'),'aria-label':t('open'),onClick:()=>ctx.sidebarRight.openTab(KIND)},
          h('svg',{className:'hm-dock-icon',viewBox:'0 0 16 16',width:15,height:15,'aria-hidden':true},
            h('path',{d:'M8 8 L8 2.6 M8 8 L13 10.6 M8 8 L3 10.6'}),
            h('circle',{cx:8,cy:8,r:2.4,className:'hm-dock-core'}),
            h('circle',{cx:8,cy:2.2,r:1.5}),h('circle',{cx:13.4,cy:10.9,r:1.5}),h('circle',{cx:2.6,cy:10.9,r:1.5})),
          h('span',{className:'hm-dock-name'},'Harness Map'),
          running>0?h('span',{className:'hm-dock-chip'},h('span',{className:'hm-dock-dot'}),`${running} ${t('active')}`)
          :calls>0?h('span',{className:'hm-dock-chip'},`${calls} ${t('hvCalls')}`):null));
    }));
  }};
}});
