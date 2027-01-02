// Feature: Base · is the device online?
// Owner: 2419247
import { useSyncExternalStore } from 'react'

function subscribe(onChange) {
  window.addEventListener('online', onChange)
  window.addEventListener('offline', onChange)
  return () => {
    window.removeEventListener('online', onChange)
    window.removeEventListener('offline', onChange)
  }
}

// true or false, and the component re-renders when it changes.
export function useOnline() {
  return useSyncExternalStore(subscribe, () => navigator.onLine)
}
