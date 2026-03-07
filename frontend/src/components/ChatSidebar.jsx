import { useState, useRef, useEffect } from 'react'

export default function ChatSidebar({ telA, telB, chatHistory, setChatHistory, onSlotUpdate }) {
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatHistory])

  async function send() {
    const text = input.trim()
    if (!text || loading) return
    setInput('')
    const userMsg = { role: 'user', content: text }
    const next = [...chatHistory, userMsg]
    setChatHistory(next)
    setLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: chatHistory,
          telemetry_a: telA,
          telemetry_b: telB,
        }),
      })

      const data = await res.json()
      let reply = ''

      if (!res.ok) {
        // Extract a readable message from FastAPI error responses
        const detail = data.detail || JSON.stringify(data)
        const clean = typeof detail === 'string' ? detail : JSON.stringify(detail)
        if (clean.includes('credit balance is too low')) {
          reply = '⚠ Anthropic API credits are too low. Add credits at console.anthropic.com/settings/billing.'
        } else {
          reply = `⚠ ${clean}`
        }
      } else if (data.type === 'navigation') {
        reply = data.message || 'Got it.'
        if (data.slot && (data.year || data.event || data.driver || data.session || data.lap !== undefined)) {
          onSlotUpdate(data.slot, data)
        }
      } else if (data.type === 'analysis') {
        reply = data.message
      } else if (data.type === 'clarification') {
        reply = data.message
      } else if (data.type === 'error') {
        reply = `⚠ ${data.message}`
      } else {
        reply = `⚠ Unexpected response: ${JSON.stringify(data)}`
      }

      setChatHistory([...next, { role: 'assistant', content: reply }])
    } catch (e) {
      setChatHistory([...next, { role: 'assistant', content: `Error: ${e.message}` }])
    } finally {
      setLoading(false)
    }
  }

  function onKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  const hasBoth = telA && telB

  return (
    <div className="w-72 flex flex-col border-l border-gray-800 bg-gray-950 flex-shrink-0">
      {/* Header */}
      <div className="px-3 py-2 border-b border-gray-800 flex items-center gap-2">
        <div className="text-xs font-bold tracking-widest text-gray-400">ASSISTANT</div>
        {hasBoth && (
          <span className="text-xs text-purple-400 ml-auto">analysis ready</span>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {chatHistory.length === 0 && (
          <div className="text-xs text-gray-600 leading-relaxed">
            <p className="mb-2">Ask me to load laps:</p>
            <p className="text-gray-700 italic mb-1">"Leclerc's best lap, 2023 Monaco qualifying"</p>
            <p className="text-gray-700 italic mb-1">"Hamilton lap 5, 2021 British GP race"</p>
            {hasBoth && (
              <>
                <p className="mb-2 mt-3">Or analyze the loaded telemetry:</p>
                <p className="text-gray-700 italic">"Where did lap B lose the most time?"</p>
                <p className="text-gray-700 italic">"Compare their braking into the chicane"</p>
              </>
            )}
          </div>
        )}

        {chatHistory.map((msg, i) => (
          <div key={i} className={msg.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
            <div
              className={`text-xs rounded px-2.5 py-2 max-w-[90%] whitespace-pre-wrap leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-gray-800 text-gray-200'
                  : 'bg-gray-900 border border-gray-800 text-gray-300'
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="text-xs bg-gray-900 border border-gray-800 rounded px-2.5 py-2 text-gray-500 animate-pulse">
              …
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-2 border-t border-gray-800">
        <div className="flex gap-1.5">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKey}
            placeholder="Ask about a lap or the telemetry…"
            rows={2}
            className="flex-1 bg-gray-900 border border-gray-700 rounded px-2 py-1.5 text-xs text-gray-200 placeholder-gray-600 resize-none focus:outline-none focus:border-gray-500"
          />
          <button
            onClick={send}
            disabled={loading || !input.trim()}
            className="px-2 py-1 bg-gray-700 hover:bg-gray-600 disabled:opacity-30 disabled:cursor-not-allowed rounded text-xs text-gray-200 transition-colors self-end"
          >
            ↵
          </button>
        </div>
        <div className="text-xs text-gray-700 mt-1">Enter to send · Shift+Enter for newline</div>
      </div>
    </div>
  )
}
