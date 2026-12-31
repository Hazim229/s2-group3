import FavouriteButton from '../features/favourites/FavouriteButton.jsx' // Favourites · 2419247

// MenuItemCard gets one item through props and reports clicks upward through onAdd.
function MenuItemCard({ item, onAdd, favourites, isShopOpen = true }) {
  const isSoldOut = !item.available
  const disabled = !isShopOpen || isSoldOut

  return (
    <article className="card menu-card">
      <div className="thumb" aria-hidden="true">
        {item.name.charAt(0)}
      </div>
      {favourites?.canSave && (
        <FavouriteButton
          item={item}
          saved={favourites.isFavourite(item)}
          onToggle={favourites.toggle}
        />
      )}
      <p className="tag">{item.category}</p>
      <h3>{item.name}</h3>
      <p className="muted">{item.description}</p>
      <p className="price">RM {item.price.toFixed(2)}</p>
      <button className="btn" disabled={disabled} onClick={() => onAdd(item)}>
        {!isShopOpen ? 'Shop closed' : isSoldOut ? 'Sold out' : 'Add to cart'}
      </button>
    </article>
  )
}

export default MenuItemCard