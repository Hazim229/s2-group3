// Features : Vendor Dashboard · manage the status of the shop's orders
// Owner : 2416443 @ Dinie
//Function : Allows vendors to view and manage their shop's orders, including updating order statuses and viewing order details.
// the dashboard is needed because the order management is not available in the public shop page, and vendors need a private interface to manage their orders.
// Order Chat integration: 2410509 · Vendor order conversation access
// Opening hours & Sold out integration: 2410687 · Vendor opening hours and sold-out controls

import { useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../../hooks/useAuth.js";
import { Loading } from "../../components/Status.jsx";
import { useMyShops } from "../promotions/useMyShops.js";
import OrderManager from "./OrderManager.jsx";
import OpeningHours from "../opening/OpeningHours.jsx";
import SoldOut from "../opening/SoldOut.jsx";
import "./dashboard.css";

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const { role, shops, loading, error } = useMyShops(user?.uid);
  const [selectedShopId, setSelectedShopId] = useState("");

  if (authLoading || loading) return <Loading />;

  if (error) {
    return (
      <p className="card error" role="alert">
        Could not load vendor information: {error}
      </p>
    );
  }

  if (!user || role !== "vendor") {
    return (
      <section>
        <h2 className="section-title">Vendor dashboard</h2>
        <p className="card error">This page is available to vendors only.</p>
        <Link to="/">Browse vendors</Link>
      </section>
    );
  }

  if (shops.length === 0) {
    return (
      <section>
        <h2 className="section-title">Vendor dashboard</h2>
        <p className="card muted">
          No shop is linked to your vendor account. Please contact the group
          administrator.
        </p>
        <Link to="/">Browse vendors</Link>
      </section>
    );
  }

  const selectedShop =
    shops.find((shop) => shop.id === selectedShopId) || shops[0];

  return (
    <section className="db">
      <header className="db-shop">
        <p className="db-sub">Vendor dashboard</p>
        <h2 className="db-title">{selectedShop.name || selectedShop.id}</h2>
      </header>

      {shops.length > 1 && (
        <div className="card form">
          <label htmlFor="dashboard-shop">Select your shop</label>
          <select
            id="dashboard-shop"
            value={selectedShop.id}
            onChange={(e) => setSelectedShopId(e.target.value)}
          >
            {shops.map((shop) => (
              <option key={shop.id} value={shop.id}>
                {shop.name || shop.id}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="db-block">
        <h3 className="db-heading">Orders</h3>
        <OrderManager
          key={`${user.uid}_${selectedShop.id}`}
          shop={selectedShop}
          uid={user.uid}
        />
      </div>

      <div className="db-block">
        
        <OpeningHours
          key={`hours_${selectedShop.id}`}
          vendorId={selectedShop.id}
          isVendor={true}
        />
        <SoldOut
          key={`soldout_${selectedShop.id}`}
          vendorId={selectedShop.id}
          isVendor={true}
        />
      </div>
    </section>
  );
}
