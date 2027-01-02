import { Link, useParams, useNavigate } from 'react-router'
import { useState, useEffect } from 'react'
import { useVendor } from '../hooks/useVendor.js'
import { useAuth } from '../hooks/useAuth.js'
import { getOrCreateChat } from '../features/order-chat/chatService.js'
import MenuList from '../components/MenuList.jsx'
import { Loading, ErrorMessage } from '../components/Status.jsx'
import Ratings from '../features/ratings_reviews/Ratings.jsx'
import OpeningHours from '../features/opening/OpeningHours.jsx'
import SoldOut from '../features/opening/SoldOut.jsx'
import { isShopOpenNow, DEFAULT_HOURS } from '../features/opening/openingService.js'

function VendorPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { vendor, menu, loading, error, reload } = useVendor(id)

  const [chatLoading, setChatLoading] = useState(false)
  const [chatError, setChatError] = useState('')
  // Opening hours · Owner: 2410687: re-check clock every 30s so status and menu buttons stay in sync.
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(timer)
  }, [])

  async function handleChat() {
    if (!user) {
      navigate('/login')
      return
    }

    try {
      setChatLoading(true)
      setChatError('')

      const chatId = await getOrCreateChat(
        user.uid,
        id,
        user.displayName || 'Student',
        vendor.ownerUid
      )

      navigate(`/chat/${chatId}`)
    } catch (err) {
      setChatError(err.message)
    } finally {
      setChatLoading(false)
    }
  }

  if (loading) return <Loading />
  if (error) return <ErrorMessage message={error} onRetry={reload} />

  if (!vendor) {
    return (
      <section>
        <h2 className="section-title">Vendor not found</h2>
        <p className="muted">
          There is no vendor called “{id}”.{' '}
          <Link to="/">Back to vendors</Link>
        </p>
      </section>
    )
  }
  // Opening hours · Owner: 2410687: derive header hours and live open/closed state from Firestore.
  const hours = vendor.openingHours || DEFAULT_HOURS
  const hoursText = `${hours.openTime} - ${hours.closeTime}`
  const openNow = isShopOpenNow(hours, now)

  return (
    <section>
      <p>
        <Link to="/">← All vendors</Link>
      </p>

      <h2 className="section-title">{vendor.name}</h2>
      <p className="muted">
        {vendor.location} · {hoursText} · {openNow ? 'Open now' : 'Closed'}
      </p>

      {/*Render your Opening Hours and Sold Out status*/}
      <OpeningHours
        vendorId={id}
        isVendor={user?.uid === vendor.ownerUid}
      />
      <SoldOut
        vendorId={id}
        isVendor={user?.uid === vendor.ownerUid}
      />

      <div style={{ margin: '16px 0' }}>
        <button onClick={handleChat} disabled={chatLoading}>
          {chatLoading ? 'Opening chat...' : 'Chat with Vendor'}
        </button>

        {chatError && <p role="alert">{chatError}</p>}
      </div>

      {/* Opening hours · Owner: 2410687: pass live openNow state to disable Add to cart when closed */}
      <MenuList items={menu} isShopOpen={openNow} />

      <Ratings vendorId={id} />
    </section>
  )
}

export default VendorPage