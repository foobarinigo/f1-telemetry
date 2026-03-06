import Plot from 'react-plotly.js'

const COLORS = { A: '#ef4444', B: '#3b82f6' }

function linearInterp(xs, ys, x) {
  if (x <= xs[0]) return ys[0]
  if (x >= xs[xs.length - 1]) return ys[ys.length - 1]
  let lo = 0,
    hi = xs.length - 1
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

export default function TelemetryCharts({ telA, telB }) {
  const traces = []

  if (telA) {
    traces.push(
      {
        name: `A: ${telA.lap_info.driver} L${telA.lap_info.lap_number} ${telA.lap_info.year}`,
        x: telA.distance,
        y: telA.speed,
        type: 'scatter',
        mode: 'lines',
        line: { color: COLORS.A, width: 1.5 },
        yaxis: 'y',
        legendgroup: 'A',
      },
      {
        name: 'A Throttle',
        x: telA.distance,
        y: telA.throttle,
        type: 'scatter',
        mode: 'lines',
        line: { color: COLORS.A, width: 1.5 },
        yaxis: 'y2',
        legendgroup: 'A',
        showlegend: false,
      },
      {
        name: 'A Brake',
        x: telA.distance,
        y: telA.brake.map((b) => b * 100),
        type: 'scatter',
        mode: 'lines',
        fill: 'tozeroy',
        fillcolor: 'rgba(239,68,68,0.35)',
        line: { color: COLORS.A, width: 0.5 },
        yaxis: 'y3',
        legendgroup: 'A',
        showlegend: false,
      }
    )
  }

  if (telB) {
    traces.push(
      {
        name: `B: ${telB.lap_info.driver} L${telB.lap_info.lap_number} ${telB.lap_info.year}`,
        x: telB.distance,
        y: telB.speed,
        type: 'scatter',
        mode: 'lines',
        line: { color: COLORS.B, width: 1.5 },
        yaxis: 'y',
        legendgroup: 'B',
      },
      {
        name: 'B Throttle',
        x: telB.distance,
        y: telB.throttle,
        type: 'scatter',
        mode: 'lines',
        line: { color: COLORS.B, width: 1.5 },
        yaxis: 'y2',
        legendgroup: 'B',
        showlegend: false,
      },
      {
        name: 'B Brake',
        x: telB.distance,
        y: telB.brake.map((b) => b * 100),
        type: 'scatter',
        mode: 'lines',
        fill: 'tozeroy',
        fillcolor: 'rgba(59,130,246,0.35)',
        line: { color: COLORS.B, width: 0.5 },
        yaxis: 'y3',
        legendgroup: 'B',
        showlegend: false,
      }
    )
  }

  if (telA && telB) {
    const delta = computeDelta(telA, telB)
    traces.push({
      name: 'Δ (B−A)',
      x: delta.distance,
      y: delta.delta.map((v) => parseFloat(v.toFixed(3))),
      type: 'scatter',
      mode: 'lines',
      line: { color: '#a855f7', width: 1.5 },
      yaxis: 'y4',
    })
  }

  const BG = '#030712'
  const GRID = '#1a2033'

  const layout = {
    paper_bgcolor: BG,
    plot_bgcolor: BG,
    font: { color: '#9ca3af', size: 10, family: 'monospace' },
    margin: { l: 60, r: 16, t: 8, b: 40 },
    hovermode: 'x unified',
    hoverlabel: {
      bgcolor: '#1f2937',
      bordercolor: '#374151',
      font: { color: '#f3f4f6', size: 11 },
    },
    legend: {
      x: 0.01,
      y: 1.01,
      orientation: 'h',
      bgcolor: 'transparent',
      font: { size: 11 },
    },
    xaxis: {
      title: { text: 'Distance (m)', font: { size: 10 } },
      gridcolor: GRID,
      zerolinecolor: GRID,
      tickfont: { size: 9 },
    },
    // Speed — top 27%
    yaxis: {
      title: { text: 'Speed (km/h)', font: { size: 10 }, standoff: 4 },
      domain: [0.76, 1],
      gridcolor: GRID,
      tickfont: { size: 9 },
    },
    // Throttle
    yaxis2: {
      title: { text: 'Throttle (%)', font: { size: 10 }, standoff: 4 },
      domain: [0.51, 0.74],
      range: [0, 105],
      gridcolor: GRID,
      tickfont: { size: 9 },
    },
    // Brake
    yaxis3: {
      title: { text: 'Brake (%)', font: { size: 10 }, standoff: 4 },
      domain: [0.26, 0.49],
      range: [0, 110],
      gridcolor: GRID,
      tickfont: { size: 9 },
    },
    // Delta
    yaxis4: {
      title: { text: 'Δ Time (s)', font: { size: 10 }, standoff: 4 },
      domain: [0, 0.23],
      gridcolor: GRID,
      zeroline: true,
      zerolinecolor: '#4b5563',
      zerolinewidth: 1,
      tickfont: { size: 9 },
    },
    shapes: [
      // Dividers between panels
      ...[0.25, 0.5, 0.75].map((y) => ({
        type: 'line',
        xref: 'paper',
        yref: 'paper',
        x0: 0,
        x1: 1,
        y0: y,
        y1: y,
        line: { color: '#1f2937', width: 1 },
      })),
      // Zero line label for delta
      ...(telA && telB
        ? [
            {
              type: 'line',
              xref: 'paper',
              yref: 'y4',
              x0: 0,
              x1: 1,
              y0: 0,
              y1: 0,
              line: { color: '#4b5563', width: 1, dash: 'dot' },
            },
          ]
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
