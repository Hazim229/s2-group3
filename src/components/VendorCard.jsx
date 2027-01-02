import { Link } from 'react-router'
import { useNow } from '../hooks/useNow.js'
import { DEFAULT_HOURS, isShopOpenNow } from '../features/opening/openingService.js' // Opening hours · 2410687

// VendorCard is now a link to /vendor/:id instead of a button that sets state.
function VendorCard({ vendor }) {
  const now = useNow()
  // The hours the vendor saved, the same ones the shop page uses (2419247)
  const hours = vendor.openingHours || DEFAULT_HOURS
  const open = isShopOpenNow(hours, now)
  const hoursText = hours.openTime ? `${hours.openTime} - ${hours.closeTime}` : vendor.openHours

  return (
    <Link to={`/vendor/${vendor.id}`} className="card vendor-card">
      <div className="thumb" aria-hidden="true">
        {vendor.name.charAt(0)}
      </div>
      <div>
        <h3>{vendor.name}</h3>
        <p className="muted">{vendor.location}</p>
        <p className="muted">Open: {hoursText}</p>
        <span className={open ? 'status open' : 'status closed'}>
          {open ? 'Open now' : 'Closed'}
        </span>
      </div>
    </Link>
  )
}

export default VendorCard
