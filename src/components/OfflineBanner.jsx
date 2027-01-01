// Feature: Base · notice shown while the device is offline
// Owner: 2419247
import { useOnline } from '../hooks/useOnline.js'

function OfflineBanner() {
  const online = useOnline()

  if (online) return null
  return (
    <p className="offline-banner" role="status">
      You are offline. Showing what was saved on this device. Ordering needs internet.
    </p>
  )
}

export default OfflineBanner
