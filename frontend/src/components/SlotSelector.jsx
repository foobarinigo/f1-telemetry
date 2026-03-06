export default function SlotSelector({ label, color, slot }) {
  const { sel, update, options, telemetry, loading, error } = slot

  const accent = color === 'red' ? 'text-red-400' : 'text-blue-400'
  const border = color === 'red' ? 'border-red-500/25' : 'border-blue-500/25'
  const lapActive =
    color === 'red'
      ? 'bg-red-500/20 border-red-500 text-red-300'
      : 'bg-blue-500/20 border-blue-500 text-blue-300'

  const years = Array.from({ length: 2026 - 2018 + 1 }, (_, i) => 2026 - i)

  return (
    <div className={`flex-1 border ${border} rounded-lg p-2.5 min-w-0`}>
      <div className={`text-xs font-bold tracking-widest mb-2 ${accent}`}>{label}</div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-1.5 mb-2">
        {/* Year */}
        <Sel
          value={sel.year || ''}
          onChange={(v) => update({ year: parseInt(v) })}
          options={years.map((y) => ({ value: y, label: String(y) }))}
          placeholder="Year"
        />

        {/* Grand Prix */}
        <Sel
          value={sel.event || ''}
          onChange={(v) => update({ event: v })}
          options={options.events.map((e) => ({ value: e.name, label: e.name }))}
          placeholder={loading.events ? 'Loading…' : 'Grand Prix'}
          disabled={!sel.year || loading.events}
        />

        {/* Session */}
        <Sel
          value={sel.session || ''}
          onChange={(v) => update({ session: v })}
          options={options.sessions.map((s) => ({ value: s.key, label: s.name }))}
          placeholder={loading.sessions ? 'Loading…' : 'Session'}
          disabled={!sel.event || loading.sessions}
        />

        {/* Driver */}
        <Sel
          value={sel.driver || ''}
          onChange={(v) => update({ driver: v })}
          options={options.drivers.map((d) => ({
            value: d.abbreviation,
            label: `${d.abbreviation} — ${d.full_name.split(' ').slice(-1)[0]}`,
          }))}
          placeholder={loading.drivers ? 'Loading…' : 'Driver'}
          disabled={!sel.session || loading.drivers}
        />
      </div>

      {/* Lap picker */}
      {options.laps.length > 0 && (
        <div className="mb-2">
          <div className="text-xs text-gray-600 mb-1">Lap:</div>
          <div className="flex flex-wrap gap-1 max-h-16 overflow-y-auto">
            {options.laps.map((lap) => (
              <button
                key={lap.lap_number}
                onClick={() => update({ lapNumber: lap.lap_number })}
                title={`${lap.lap_time}${lap.compound ? ` · ${lap.compound}` : ''}${lap.tyre_life ? ` (age ${lap.tyre_life})` : ''}`}
                className={`text-xs px-1.5 py-0.5 rounded border transition-colors ${
                  sel.lapNumber === lap.lap_number
                    ? lapActive
                    : lap.is_personal_best
                      ? 'border-yellow-500/60 text-yellow-400 hover:bg-yellow-500/10'
                      : 'border-gray-700 text-gray-500 hover:bg-gray-800 hover:text-gray-300'
                }`}
              >
                L{lap.lap_number}
                {lap.is_personal_best ? ' ★' : ''}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Status row */}
      {loading.tel && (
        <div className="text-xs text-yellow-500 animate-pulse">
          Loading telemetry… (first load may take ~30s)
        </div>
      )}
      {error && <div className="text-xs text-red-400">{error}</div>}
      {telemetry && !loading.tel && (
        <div className={`text-xs font-mono ${accent}`}>
          {telemetry.lap_info.lap_time}
          {telemetry.lap_info.sector1 &&
            ` · ${telemetry.lap_info.sector1} / ${telemetry.lap_info.sector2} / ${telemetry.lap_info.sector3}`}
          {telemetry.lap_info.compound &&
            telemetry.lap_info.compound !== 'UNKNOWN' &&
            ` · ${telemetry.lap_info.compound}`}
          {telemetry.lap_info.tyre_life && ` (age ${telemetry.lap_info.tyre_life})`}
        </div>
      )}
    </div>
  )
}

function Sel({ value, onChange, options, placeholder, disabled }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled || (!options.length && !value)}
      className="w-full bg-gray-900 border border-gray-700 rounded px-2 py-1 text-xs text-gray-300 disabled:opacity-35 disabled:cursor-not-allowed focus:outline-none focus:border-gray-500 cursor-pointer"
    >
      <option value="">{placeholder || 'Select…'}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}
