import MenuItemCard from './MenuItemCard.jsx'
import { useCart } from '../hooks/useCart.js'
import { useFavourites } from '../features/favourites/useFavourites.js' // Favourites · 2419247

// MenuList gets addToCart from context instead of an onAdd prop.
function MenuList({ items, isShopOpen = true }) {
  const { addToCart } = useCart()
  // One favourites listener for the whole list, not one per card (Favourites · 2419247)
  const favourites = useFavourites()

  if (items.length === 0) {
    return <p className="muted">No items on this menu yet.</p>
  }

  return (
    <div className="grid">
      {items.map((item) => (
        <MenuItemCard
          key={item.id}
          item={item}
          onAdd={addToCart}
          favourites={favourites}
          isShopOpen={isShopOpen}
        />
      ))}
    </div>
  )
}

export default MenuList