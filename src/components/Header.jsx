import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../firebase.js";
import { useCart } from "../hooks/useCart.js";
import { useAuth } from "../hooks/useAuth.js";
import { useMyShops } from "../features/promotions/useMyShops.js"; //2416443@dinie --dashboard borrow from promotions feature to get all shops for dashboard

function Header() {
  const { count } = useCart();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState(null);

  useEffect(() => {
    if (!user) {
      setRole(null);
      return;
    }

    const unsubscribe = onSnapshot(
      doc(db, "users", user.uid),
      (snapshot) => {
        setRole(snapshot.exists() ? snapshot.data().role : null);
      },
      (error) => {
        console.error("Unable to load user role:", error);
        setRole(null);
      },
    );

    return unsubscribe;
  }, [user]);

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  return (
    <header className="header">
      <NavLink to="/" className="logo-link">
        <h1 className="logo">CampusEats</h1>
      </NavLink>

      <nav className="nav">
        <NavLink to="/" end>
          Vendors
        </NavLink>

         {user && role === "student" && (
          <>
            <NavLink to="/orders">My Orders</NavLink>
            <NavLink to="/chats">My Chats</NavLink>
            <NavLink to="/favourites">Favourites</NavLink>
            <NavLink to="/cart" className="cart">
              Cart <span className="badge">{count}</span>
            </NavLink>
          </>
        )}

        {user && role === "vendor" && (

          <>
            <NavLink to="/vendor-inbox">Customer Messages</NavLink>
            <NavLink to="/promotions">Promotions</NavLink>
            <NavLink to="/dashboard">Dashboard</NavLink>
          </>
        )}
        
        {user && (
          <>
            <span className="user-name">
              Hi, {user.displayName || user.email}
            </span>
            <button type="button" className="link" onClick={handleLogout}>
              Log out
            </button>
          </>
        )}

        {!user && <NavLink to="/login">Log in</NavLink>}
      </nav>
    </header>
  );
}

export default Header;
