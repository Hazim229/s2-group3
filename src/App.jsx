import { BrowserRouter, Routes, Route } from "react-router";
import { AuthProvider } from "./context/AuthProvider.jsx";
import { CartProvider } from "./context/CartProvider.jsx";
import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import HomePage from "./pages/HomePage.jsx";
import VendorPage from "./pages/VendorPage.jsx";
import CartPage from "./pages/CartPage.jsx";
import OrdersPage from "./pages/OrdersPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import SeedPage from "./pages/SeedPage.jsx";
import ChatPage from "./features/order-chat/ChatPage.jsx";
import OrderChatPage from "./features/order-chat/OrderChatPage.jsx";
import ChatInbox from "./features/order-chat/ChatInbox.jsx";
import VendorInbox from "./features/order-chat/VendorInbox.jsx";
import FavouritesPage from "./features/favourites/FavouritesPage.jsx"; // Favourites · 2419247
import Promotions from "./features/promotions/Promotions.jsx"; // Promotions · 2417219
import Dashboard from "./features/dashboard/Dashboard.jsx"; // Dashboard · 2416443
function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="vendor/:id" element={<VendorPage />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
              {/* Everything inside ProtectedRoute needs a signed-in user */}
              <Route element={<ProtectedRoute />}>
                <Route path="cart" element={<CartPage />} />
                <Route path="orders" element={<OrdersPage />} />
                <Route path="seed" element={<SeedPage />} />
                <Route path="chat/:chatId" element={<ChatPage />} />
                <Route path="chats" element={<ChatInbox />} />
                <Route path="vendor-inbox" element={<VendorInbox />} />
                <Route path="orders/:orderId/chat" element={<OrderChatPage />} />
                <Route path="favourites" element={<FavouritesPage />} />
                <Route path="promotions" element={<Promotions />} />
                <Route path="dashboard" element={<Dashboard />} />
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
