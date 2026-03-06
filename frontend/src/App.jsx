import { useState } from 'react'
import { useSlot } from './hooks/useSlot'
import SlotSelector from './components/SlotSelector'
import TelemetryCharts from './components/TelemetryCharts'
import ChatSidebar from './components/ChatSidebar'

export default function App() {
  const slotA = useSlot()
  const slotB = useSlot()
  const [chatHistory, setChatHistory] = useState([])

  function handleSlotUpdate(slot, data) {
    const target = slot === 'A' ? slotA : slotB
    const patch = {}
    if (data.year != null) patch.year = data.year
    if (data.event != null) patch.event = data.event
    if (data.session != null) patch.session = data.session
    if (data.driver != null) patch.driver = data.driver
    if (data.lap != null) patch.lap = data.lap      // 'best' or integer — useSlot handles both
    else if (data.lapNumber != null) patch.lapNumber = data.lapNumber
    target.update(patch)
  }

  const hasAny = slotA.telemetry || slotB.telemetry
  const loadingEither = slotA.loading.tel || slotB.loading.tel

  return (
    <div className="flex h-screen overflow-hidden bg-gray-950 text-gray-100">
      {/* Main */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Slot selectors */}
        <div className="flex gap-2 p-2 border-b border-gray-800 bg-gray-950 flex-shrink-0">
          <SlotSelector label="LAP A" color="red" slot={slotA} />
          <div className="w-px bg-gray-800 flex-shrink-0" />
          <SlotSelector label="LAP B" color="blue" slot={slotB} />
        </div>

        {/* Chart area */}
        <div className="flex-1 min-h-0 p-1.5">
          {hasAny ? (
            <TelemetryCharts telA={slotA.telemetry} telB={slotB.telemetry} />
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
