import { Outlet } from 'react-router'
import Header from './Header.jsx'
import Footer from './Footer.jsx'
import OfflineBanner from './OfflineBanner.jsx'

// Layout wraps every page. <Outlet /> is where the matched child route renders.
function Layout() {
  return (
    <>
      <Header />
      <OfflineBanner />
      <main className="container">
        <Outlet />
      </main>
      <Footer />
    </>
  )
}

export default Layout
