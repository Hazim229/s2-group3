import { NavLink, useNavigate } from 'react-router'
import { useCart } from '../hooks/useCart.js'
import { useAuth } from '../hooks/useAuth.js'
import { useMyShops } from '../features/promotions/useMyShops.js' // Promotions · 2417219

function Header() {
  const { count } = useCart()
  const { user, logout } = useAuth()
  const { role } = useMyShops(user?.uid)
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  return (
    <header className="header">
      <NavLink to="/" className="logo-link"><h1 className="logo">CampusEats</h1></NavLink>
      <nav className="nav">
        <NavLink to="/" end>Vendors</NavLink>
        <NavLink to="/orders">My Orders</NavLink>
        {user && <NavLink to="/favourites">Favourites</NavLink>}
        {user && role === 'vendor' && (
          <NavLink to="/promotions">Promotions</NavLink>
        )}
        <NavLink to="/cart" className="cart">
          Cart <span className="badge">{count}</span>
        </NavLink>
        {user ? (
          <>
            <span className="user-name">Hi, {user.displayName || user.email}</span>
            <button type="button" className="link" onClick={handleLogout}>Log out</button>
          </>
        ) : (
          <NavLink to="/login">Log in</NavLink>
        )}
      </nav>
    </header>
  )
}

export default Header
