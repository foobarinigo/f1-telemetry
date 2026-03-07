import Plot from 'react-plotly.js'

const THEMES = {
  dark:     { bg: '#030712', grid: '#1a2033', font: '#9ca3af', divider: '#1f2937', zeroline: '#4b5563' },
  midnight: { bg: '#0a0014', grid: '#1e0a3c', font: '#a78bfa', divider: '#2d1b69', zeroline: '#5b21b6' },
  slate:    { bg: '#0f172a', grid: '#1e293b', font: '#94a3b8', divider: '#334155', zeroline: '#475569' },
  carbon:   { bg: '#111111', grid: '#222222', font: '#9ca3af', divider: '#2a2a2a', zeroline: '#444444' },
}

// Panel order bottom-to-top; yaxis keys are fixed per panel
const PANEL_ORDER  = ['delta', 'brake', 'gear', 'throttle', 'speed']
const PANEL_YAXIS  = { speed: 'y', throttle: 'y2', brake: 'y3', gear: 'y4', delta: 'y5' }
const PANEL_YAXIS_KEY = { speed: 'yaxis', throttle: 'yaxis2', brake: 'yaxis3', gear: 'yaxis4', delta: 'yaxis5' }

function hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

function linearInterp(xs, ys, x) {
  if (x <= xs[0]) return ys[0]
  if (x >= xs[xs.length - 1]) return ys[ys.length - 1]
  let lo = 0, hi = xs.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (xs[mid] <= x) lo = mid
    else hi = mid
  }
  const t = (x - xs[lo]) / (xs[hi] - xs[lo])
  return ys[lo] + t * (ys[hi] - ys[lo])
}

function computeDelta(telA, telB) {
  const dist = telA.distance.filter((d) => d <= telB.distance[telB.distance.length - 1])
  const delta = dist.map((d, i) => {
    const tB = linearInterp(telB.distance, telB.time, d)
    return tB - telA.time[i]
  })
  return { distance: dist, delta }
}

export default function TelemetryCharts({ telA, telB, settings }) {
  const theme = THEMES[settings?.theme] ?? THEMES.dark
  const colorA = settings?.colors?.A ?? '#ef4444'
  const colorB = settings?.colors?.B ?? '#3b82f6'
  const tr = settings?.traces ?? { speed: true, throttle: true, brake: true, gear: false, delta: true }

  // Determine which panels are visible (bottom-to-top order)
  const visiblePanels = PANEL_ORDER.filter((p) => {
    if (p === 'delta') return tr.delta && telA && telB
    return tr[p]
  })

  // Distribute domain space evenly across visible panels
  const GAP = 0.025
  const N = visiblePanels.length
  const h = N > 0 ? (1 - GAP * (N - 1)) / N : 1
  const domains = {}
  visiblePanels.forEach((name, i) => {
    const lo = i * (h + GAP)
    domains[name] = [+lo.toFixed(3), +(lo + h).toFixed(3)]
  })

  // Build traces
  const traces = []
  if (telA) {
    const nameA = `A: ${telA.lap_info.driver} L${telA.lap_info.lap_number} ${telA.lap_info.year}`
    if (tr.speed && domains.speed)
      traces.push({ name: nameA, x: telA.distance, y: telA.speed, type: 'scatter', mode: 'lines', line: { color: colorA, width: 1.5 }, yaxis: PANEL_YAXIS.speed, legendgroup: 'A' })
    if (tr.throttle && domains.throttle)
      traces.push({ name: 'A Throttle', x: telA.distance, y: telA.throttle, type: 'scatter', mode: 'lines', line: { color: colorA, width: 1.5 }, yaxis: PANEL_YAXIS.throttle, legendgroup: 'A', showlegend: false })
    if (tr.brake && domains.brake)
      traces.push({ name: 'A Brake', x: telA.distance, y: telA.brake.map((b) => b * 100), type: 'scatter', mode: 'lines', fill: 'tozeroy', fillcolor: hexToRgba(colorA, 0.35), line: { color: colorA, width: 0.5 }, yaxis: PANEL_YAXIS.brake, legendgroup: 'A', showlegend: false })
    if (tr.gear && domains.gear && telA.gear?.length)
      traces.push({ name: 'A Gear', x: telA.distance, y: telA.gear, type: 'scatter', mode: 'lines', line: { color: colorA, width: 1.5, shape: 'hv' }, yaxis: PANEL_YAXIS.gear, legendgroup: 'A', showlegend: false })
  }
  if (telB) {
    const nameB = `B: ${telB.lap_info.driver} L${telB.lap_info.lap_number} ${telB.lap_info.year}`
    if (tr.speed && domains.speed)
      traces.push({ name: nameB, x: telB.distance, y: telB.speed, type: 'scatter', mode: 'lines', line: { color: colorB, width: 1.5 }, yaxis: PANEL_YAXIS.speed, legendgroup: 'B' })
    if (tr.throttle && domains.throttle)
      traces.push({ name: 'B Throttle', x: telB.distance, y: telB.throttle, type: 'scatter', mode: 'lines', line: { color: colorB, width: 1.5 }, yaxis: PANEL_YAXIS.throttle, legendgroup: 'B', showlegend: false })
    if (tr.brake && domains.brake)
      traces.push({ name: 'B Brake', x: telB.distance, y: telB.brake.map((b) => b * 100), type: 'scatter', mode: 'lines', fill: 'tozeroy', fillcolor: hexToRgba(colorB, 0.35), line: { color: colorB, width: 0.5 }, yaxis: PANEL_YAXIS.brake, legendgroup: 'B', showlegend: false })
    if (tr.gear && domains.gear && telB.gear?.length)
      traces.push({ name: 'B Gear', x: telB.distance, y: telB.gear, type: 'scatter', mode: 'lines', line: { color: colorB, width: 1.5, shape: 'hv' }, yaxis: PANEL_YAXIS.gear, legendgroup: 'B', showlegend: false })
  }
  if (telA && telB && tr.delta && domains.delta) {
    const delta = computeDelta(telA, telB)
    traces.push({ name: 'Δ (B−A)', x: delta.distance, y: delta.delta.map((v) => +v.toFixed(3)), type: 'scatter', mode: 'lines', line: { color: '#a855f7', width: 1.5 }, yaxis: PANEL_YAXIS.delta })
  }

  // Build yaxis layout entries; hidden panels get visible:false
  const axisBase = { gridcolor: theme.grid, tickfont: { size: 9, color: theme.font } }
  const makeYaxis = (name, title, extra = {}) => {
    if (!domains[name]) return { visible: false, domain: [0, 0] }
    return {
      title: { text: title, font: { size: 10, color: theme.font }, standoff: 4 },
      domain: domains[name],
      ...axisBase,
      ...extra,
    }
  }

  // Divider lines between panels
  const dividerShapes = visiblePanels.slice(1).map((name) => ({
    type: 'line', xref: 'paper', yref: 'paper',
    x0: 0, x1: 1,
    y0: +(domains[name][0] - GAP / 2).toFixed(3),
    y1: +(domains[name][0] - GAP / 2).toFixed(3),
    line: { color: theme.divider, width: 1 },
  }))

  const layout = {
    paper_bgcolor: theme.bg,
    plot_bgcolor: theme.bg,
    font: { color: theme.font, size: 10, family: 'monospace' },
    margin: { l: 60, r: 16, t: 8, b: 40 },
    hovermode: 'x unified',
    hoverlabel: { bgcolor: '#1f2937', bordercolor: '#374151', font: { color: '#f3f4f6', size: 11 } },
    legend: { x: 0.01, y: 1.01, orientation: 'h', bgcolor: 'transparent', font: { size: 11 } },
    xaxis: { title: { text: 'Distance (m)', font: { size: 10 } }, gridcolor: theme.grid, zerolinecolor: theme.grid, tickfont: { size: 9 } },
    yaxis:  makeYaxis('speed',    'Speed (km/h)'),
    yaxis2: makeYaxis('throttle', 'Throttle (%)', { range: [0, 105] }),
    yaxis3: makeYaxis('brake',    'Brake (%)',    { range: [0, 110] }),
    yaxis4: makeYaxis('gear',     'Gear',         { dtick: 1, range: [0, 9] }),
    yaxis5: makeYaxis('delta',    'Δ Time (s)',   { zeroline: true, zerolinecolor: theme.zeroline, zerolinewidth: 1 }),
    shapes: [
      ...dividerShapes,
      ...(domains.delta
        ? [{ type: 'line', xref: 'paper', yref: 'y5', x0: 0, x1: 1, y0: 0, y1: 0, line: { color: theme.zeroline, width: 1, dash: 'dot' } }]
        : []),
    ],
  }

  return (
    <Plot
      data={traces}
      layout={layout}
      config={{ displayModeBar: false, responsive: true }}
      useResizeHandler
      style={{ width: '100%', height: '100%' }}
    />
  )
}
