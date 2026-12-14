// Feature: Favourites · 2419247
// Owner: 2419247
// Heart button shown on each menu card. Guests see nothing.
import { useState } from 'react'
import './favourites.css'

function FavouriteButton({ item, saved, onToggle }) {
  const [busy, setBusy] = useState(false)

  async function handleClick() {
    setBusy(true)
    try {
      await onToggle(item)
    } finally {
      setBusy(false)
    }
  }

  const label = saved ? `Remove ${item.name} from favourites` : `Save ${item.name} to favourites`

  return (
    <button
      type="button"
      className={`fav-btn${saved ? ' is-saved' : ''}`}
      aria-pressed={saved}
      aria-label={label}
      title={label}
      disabled={busy}
      onClick={handleClick}
    >
      {saved ? '♥' : '♡'}
    </button>
  )
}

export default FavouriteButton
