// Feature: Favourites · 2419247
// Owner: 2419247
// /favourites: the signed-in user's saved menu items, newest first.
import { Link } from 'react-router'
import { useFavourites } from './useFavourites.js'
import { Loading } from '../../components/Status.jsx'
import './favourites.css'

function FavouritesPage() {
  const { favourites, loading, error, toggle } = useFavourites()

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
            <li key={fav.id} className="card fav-row">
              <div>
                <p className="cart-name">
                  <Link to={`/vendor/${fav.vendorId}`}>{fav.name}</Link>
                </p>
                <p className="muted">{fav.category}</p>
                <p className="price">RM {Number(fav.price).toFixed(2)}</p>
              </div>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => toggle({ id: fav.itemId, vendorId: fav.vendorId, name: fav.name })}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default FavouritesPage
