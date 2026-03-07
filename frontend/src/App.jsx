import { useState } from 'react'
import { useSlot } from './hooks/useSlot'
import SlotSelector from './components/SlotSelector'
import TelemetryCharts from './components/TelemetryCharts'
import ChatSidebar from './components/ChatSidebar'
import SettingsPanel from './components/SettingsPanel'

const DEFAULT_SETTINGS = {
  traces: { speed: true, throttle: true, brake: true, gear: false, delta: true },
  colors: { A: '#ef4444', B: '#3b82f6' },
  theme: 'dark',
}

export default function App() {
  const slotA = useSlot()
  const slotB = useSlot()
  const [chatHistory, setChatHistory] = useState([])
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [settingsOpen, setSettingsOpen] = useState(false)

  function handleSlotUpdate(slot, data) {
    const target = slot === 'A' ? slotA : slotB
    const patch = {}
    if (data.year != null) patch.year = data.year
    if (data.event != null) patch.event = data.event
    if (data.session != null) patch.session = data.session
    if (data.driver != null) patch.driver = data.driver
    if (data.lap != null) patch.lap = data.lap
    else if (data.lapNumber != null) patch.lapNumber = data.lapNumber
    target.update(patch)
  }

  function handleSettingsChange(patch) {
    setSettings((prev) => ({ ...prev, ...patch }))
  }

  const hasAny = slotA.telemetry || slotB.telemetry
  const loadingEither = slotA.loading.tel || slotB.loading.tel

  return (
    <div className="flex h-screen overflow-hidden bg-gray-950 text-gray-100">
      {settingsOpen && (
        <SettingsPanel
          settings={settings}
          onChange={handleSettingsChange}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* Main */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Slot selectors + settings button */}
        <div className="flex gap-2 p-2 border-b border-gray-800 bg-gray-950 flex-shrink-0 items-start">
          <SlotSelector label="LAP A" color="red" slot={slotA} />
          <div className="w-px bg-gray-800 flex-shrink-0 self-stretch" />
          <SlotSelector label="LAP B" color="blue" slot={slotB} />
          <button
            onClick={() => setSettingsOpen(true)}
            className="flex-shrink-0 mt-1 p-1.5 text-gray-500 hover:text-gray-300 hover:bg-gray-800 rounded-lg transition-colors"
            title="Settings"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3"/>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
            </svg>
          </button>
        </div>

        {/* Chart area */}
        <div className="flex-1 min-h-0 p-1.5">
          {hasAny ? (
            <TelemetryCharts telA={slotA.telemetry} telB={slotB.telemetry} settings={settings} />
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center text-gray-600">
                {loadingEither ? (
                  <p className="text-yellow-600 animate-pulse text-sm">
                    Loading telemetry… this can take up to 30s on first load
                  </p>
                ) : (
                  <>
                    <p className="text-sm mb-1">Select two laps to compare</p>
                    <p className="text-xs">Use the dropdowns or the chat assistant →</p>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Chat */}
      <ChatSidebar
        telA={slotA.telemetry}
        telB={slotB.telemetry}
        chatHistory={chatHistory}
        setChatHistory={setChatHistory}
        onSlotUpdate={handleSlotUpdate}
      />
    </div>
  )
}
