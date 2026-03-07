const THEMES = [
  { id: 'dark',     label: 'Dark',     bg: '#030712' },
  { id: 'midnight', label: 'Midnight', bg: '#0a0014' },
  { id: 'slate',    label: 'Slate',    bg: '#0f172a' },
  { id: 'carbon',   label: 'Carbon',   bg: '#111111' },
]

const TRACE_LABELS = {
  speed:    'Speed',
  throttle: 'Throttle',
  brake:    'Brake',
  gear:     'Gear',
  delta:    'Δ Time (requires both laps)',
}

export default function SettingsPanel({ settings, onChange, onClose }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
      onClick={onClose}
    >
      <div
        className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-80 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-xs font-bold tracking-widest text-gray-200">SETTINGS</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-300 leading-none text-base transition-colors"
          >
            ✕
          </button>
        </div>

        <section className="mb-5">
          <h3 className="text-xs text-gray-500 tracking-widest mb-2.5">TRACES</h3>
          <div className="space-y-2">
            {Object.entries(TRACE_LABELS).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2.5 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={settings.traces[key]}
                  onChange={(e) =>
                    onChange({ traces: { ...settings.traces, [key]: e.target.checked } })
                  }
                  className="w-3.5 h-3.5 accent-blue-500"
                />
                <span className="text-xs text-gray-400 group-hover:text-gray-200 transition-colors">
                  {label}
                </span>
              </label>
            ))}
          </div>
        </section>

        <section className="mb-5">
          <h3 className="text-xs text-gray-500 tracking-widest mb-2.5">SLOT COLORS</h3>
          <div className="flex gap-6">
            {['A', 'B'].map((slot) => (
              <label key={slot} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="color"
                  value={settings.colors[slot]}
                  onChange={(e) =>
                    onChange({ colors: { ...settings.colors, [slot]: e.target.value } })
                  }
                  className="w-8 h-8 rounded cursor-pointer border border-gray-600 bg-transparent p-0.5"
                />
                <span className="text-xs text-gray-400">Slot {slot}</span>
              </label>
            ))}
          </div>
        </section>

        <section>
          <h3 className="text-xs text-gray-500 tracking-widest mb-2.5">THEME</h3>
          <div className="grid grid-cols-2 gap-2">
            {THEMES.map((t) => (
              <button
                key={t.id}
                onClick={() => onChange({ theme: t.id })}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs transition-colors ${
                  settings.theme === t.id
                    ? 'border-blue-500 text-blue-300 bg-blue-500/10'
                    : 'border-gray-700 text-gray-400 hover:border-gray-500 hover:text-gray-300'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-sm border border-gray-600 flex-shrink-0"
                  style={{ background: t.bg }}
                />
                {t.label}
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
