/**
 * DishCard.jsx
 * Displays a single menu item with veg/non-veg square mark, price, description,
 * image, and an ADD button that switches to a - qty + stepper once added.
 */

import React from 'react';

export default function DishCard({
  dish,
  quantity,
  restaurantOpen,
  onAdd,
  onRemove,
}) {
  const unavailable = !dish.in_stock || !restaurantOpen;

  return (
    <div className={`dish-card ${dish.in_stock ? '' : 'out-of-stock'}`}>
      <div className="dish-info">
        <div
          className={`veg-mark ${dish.is_veg ? '' : 'non-veg'}`}
          title={dish.is_veg ? 'Veg' : 'Non-Veg'}
        >
          <span />
        </div>
        <h4 className="dish-name">{dish.name}</h4>
        <div className="dish-price">₹{dish.price}</div>
        {dish.description && <p className="dish-desc">{dish.description}</p>}
        {!dish.in_stock && <span className="out-stock-tag">Out of stock</span>}
      </div>

      <div className="dish-media">
        <img src={dish.image_url} alt={dish.name} loading="lazy" />

        <div className="dish-action">
          {quantity > 0 ? (
            <div className="stepper">
              <button
                type="button"
                aria-label={`Decrease quantity of ${dish.name}`}
                onClick={onRemove}
              >
                −
              </button>
              <span>{quantity}</span>
              <button
                type="button"
                aria-label={`Increase quantity of ${dish.name}`}
                onClick={onAdd}
                disabled={unavailable}
              >
                +
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="add-btn"
              disabled={unavailable}
              onClick={onAdd}
            >
              {!dish.in_stock ? 'OUT' : !restaurantOpen ? 'CLOSED' : 'ADD'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
