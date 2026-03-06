import { useState, useEffect, useCallback } from 'react'

export function useSlot() {
  const [sel, setSel] = useState({
    year: 2024,
    event: null,
    session: null,
    driver: null,
    lapNumber: null,
  })
  const [options, setOptions] = useState({ events: [], sessions: [], drivers: [], laps: [] })
  const [telemetry, setTelemetry] = useState(null)
  const [loading, setLoading] = useState({
    events: false,
    sessions: false,
    drivers: false,
    laps: false,
    tel: false,
  })
  const [error, setError] = useState(null)
  const [pendingBest, setPendingBest] = useState(false)

  const update = useCallback((patch) => {
    let wantBest = false
    if (patch.lap === 'best') {
      wantBest = true
      const { lap, ...rest } = patch
      patch = rest
    }
    if (patch.lapNumber !== undefined) {
      // direct lap set — no pending
    }

    setSel((prev) => {
      const next = { ...prev, ...patch }
      // Clear downstream on upstream changes
      if ('year' in patch)
        return { ...next, event: null, session: null, driver: null, lapNumber: null }
      if ('event' in patch) return { ...next, session: null, driver: null, lapNumber: null }
      if ('session' in patch) return { ...next, driver: null, lapNumber: null }
      if ('driver' in patch) return { ...next, lapNumber: null }
      return next
    })

    if (wantBest) setPendingBest(true)
    setTelemetry(null)
    setError(null)
  }, [])

  // Auto-select best lap when laps load and pendingBest is set
  useEffect(() => {
    if (!pendingBest || options.laps.length === 0) return
    const best =
      options.laps.find((l) => l.is_personal_best) ||
      [...options.laps].sort((a, b) => a.lap_time_seconds - b.lap_time_seconds)[0]
    if (best) {
      setSel((prev) => ({ ...prev, lapNumber: best.lap_number }))
      setPendingBest(false)
    }
  }, [pendingBest, options.laps])

  // Fetch events when year changes
  useEffect(() => {
    if (!sel.year) return
    setLoading((l) => ({ ...l, events: true }))
    setOptions({ events: [], sessions: [], drivers: [], laps: [] })
    fetch(`/api/events?year=${sel.year}`)
      .then((r) => r.json())
      .then((events) => setOptions((o) => ({ ...o, events })))
      .catch((e) => setError(e.message))
      .finally(() => setLoading((l) => ({ ...l, events: false })))
  }, [sel.year])

  // Fetch sessions when event changes
  useEffect(() => {
    if (!sel.year || !sel.event) return
    setLoading((l) => ({ ...l, sessions: true }))
    setOptions((o) => ({ ...o, sessions: [], drivers: [], laps: [] }))
    fetch(`/api/sessions?year=${sel.year}&event=${encodeURIComponent(sel.event)}`)
      .then((r) => r.json())
      .then((sessions) => setOptions((o) => ({ ...o, sessions })))
      .catch((e) => setError(e.message))
      .finally(() => setLoading((l) => ({ ...l, sessions: false })))
  }, [sel.year, sel.event])

  // Fetch drivers when session changes
  useEffect(() => {
    if (!sel.year || !sel.event || !sel.session) return
    setLoading((l) => ({ ...l, drivers: true }))
    setOptions((o) => ({ ...o, drivers: [], laps: [] }))
    fetch(
      `/api/drivers?year=${sel.year}&event=${encodeURIComponent(sel.event)}&session=${sel.session}`
    )
      .then((r) => r.json())
      .then((drivers) => setOptions((o) => ({ ...o, drivers })))
      .catch((e) => setError(e.message))
      .finally(() => setLoading((l) => ({ ...l, drivers: false })))
  }, [sel.year, sel.event, sel.session])

  // Fetch laps when driver changes
  useEffect(() => {
    if (!sel.year || !sel.event || !sel.session || !sel.driver) return
    setLoading((l) => ({ ...l, laps: true }))
    setOptions((o) => ({ ...o, laps: [] }))
    fetch(
      `/api/laps?year=${sel.year}&event=${encodeURIComponent(sel.event)}&session=${sel.session}&driver=${sel.driver}`
    )
      .then((r) => r.json())
      .then((laps) => setOptions((o) => ({ ...o, laps })))
      .catch((e) => setError(e.message))
      .finally(() => setLoading((l) => ({ ...l, laps: false })))
  }, [sel.year, sel.event, sel.session, sel.driver])

  // Fetch telemetry when lap number changes
  useEffect(() => {
    if (!sel.year || !sel.event || !sel.session || !sel.driver || !sel.lapNumber) return
    setLoading((l) => ({ ...l, tel: true }))
    setTelemetry(null)
    setError(null)
    fetch(
      `/api/telemetry?year=${sel.year}&event=${encodeURIComponent(sel.event)}&session=${sel.session}&driver=${sel.driver}&lap=${sel.lapNumber}`
    )
      .then((r) => {
        if (!r.ok) return r.json().then((e) => Promise.reject(new Error(e.detail || r.statusText)))
        return r.json()
      })
      .then((tel) => setTelemetry(tel))
      .catch((e) => setError(e.message))
      .finally(() => setLoading((l) => ({ ...l, tel: false })))
  }, [sel.year, sel.event, sel.session, sel.driver, sel.lapNumber])

  return { sel, update, options, telemetry, loading, error }
}
