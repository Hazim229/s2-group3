// Feature: Base · the current time, refreshed while the page is open
// Owner: 2419247
import { useEffect, useState } from 'react'

// Re-renders the component every 30 seconds, so "Open now" changes by itself
// when a shop's opening or closing time passes.
export function useNow() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(timer)
  }, [])

  return now
}
