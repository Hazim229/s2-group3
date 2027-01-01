// Feature: Favourites · 2419247
// Owner: 2419247
// /favourites: the signed-in user's saved menu items, newest first.
// Layout: details on top, action bar underneath with Remove and Add to cart.
import { Link } from 'react-router'
import { useFavourites } from './useFavourites.js'
import { useFavouriteDetails } from './useFavouriteDetails.js'
import { useCart } from '../../hooks/useCart.js'
import { Loading } from '../../components/Status.jsx'
import './favourites.css'

function FavouritesPage() {
  const { favourites, loading, error, toggle } = useFavourites()
  const { shopName, shopOpen, menuItem } = useFavouriteDetails(favourites)
  const { addToCart } = useCart()

  if (loading) return <Loading />

  return (
    <section>
      <h2 className="section-title">My favourites</h2>
      {error && <p className="card error" role="alert">Could not load favourites: {error}</p>}
      {favourites.length === 0 ? (
        <p className="muted">
          Nothing saved yet. Tap ♡ on any menu item to keep it here. <Link to="/">Browse vendors</Link>
        </p>
      ) : (
        <ul className="order-list">
          {favourites.map((fav) => (
            <FavouriteRow
              key={fav.id}
              fav={fav}
              shop={shopName(fav) || fav.vendorId}
              open={shopOpen(fav)}
              item={menuItem(fav)}
              onAdd={addToCart}
              onRemove={toggle}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

// item: the live menu item (undefined while loading, null if it was taken off the menu).
// open: whether the shop is open now (undefined while loading).
function FavouriteRow({ fav, shop, open, item, onAdd, onRemove }) {
  const gone = item === null
  const soldOut = Boolean(item) && item.available === false
  const canAdd = Boolean(item) && !soldOut && open === true
  const price = Number(item?.price ?? fav.price)
  const category = item?.category || fav.category

  // Same shape as a menu item, so the cart treats it like one added from the shop page.
  const cartItem = { ...item, id: fav.itemId, vendorId: fav.vendorId }

  let addLabel = 'Add to cart'
  if (soldOut) addLabel = 'Sold out'
  if (open === false) addLabel = 'Shop closed'
  if (gone) addLabel = 'Unavailable'

  return (
    <li className="card fav-card">
      <div className="fav-top">
        <div className="thumb fav-thumb" aria-hidden="true">
          {fav.name.charAt(0)}
        </div>
        <div className="fav-info">
          <p className="fav-shop-line">
            <Link to={`/vendor/${fav.vendorId}`} className="fav-shop">{shop}</Link>
          </p>
          <div className="fav-title-row">
            <Link to={`/vendor/${fav.vendorId}`} className="fav-name">{fav.name}</Link>
            <span className="fav-price">RM {price.toFixed(2)}</span>
          </div>
          <p className="muted">
            {category}
            {soldOut && <span className="fav-sold">Sold out</span>}
          </p>
          {item?.description && <p className="muted">{item.description}</p>}
          {gone && <p className="muted">No longer on this shop's menu.</p>}
        </div>
      </div>
      <div className="fav-actions">
        <button
          type="button"
          className="fav-remove"
          onClick={() => onRemove({ id: fav.itemId, vendorId: fav.vendorId, name: fav.name })}
        >
          Remove from favourites
        </button>
        <button type="button" className="btn fav-add" disabled={!canAdd} onClick={() => onAdd(cartItem)}>
          {addLabel}
        </button>
      </div>
    </li>
  )
}

export default FavouritesPage
