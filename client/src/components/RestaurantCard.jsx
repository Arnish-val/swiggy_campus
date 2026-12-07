/**
 * RestaurantCard.jsx
 * Displays a campus restaurant summary card with image, rating chip,
 * delivery time, minimum order, and a "Closed" overlay when unavailable.
 */

import React from 'react';
import { Link } from 'react-router-dom';

export default function RestaurantCard({ restaurant }) {
  return (
    <Link
      to={`/restaurant/${restaurant.id}`}
      className={`restaurant-card ${restaurant.is_open ? '' : 'closed'}`}
    >
      <div className="restaurant-thumb">
        <img
          src={restaurant.image_url}
          alt={restaurant.name}
          loading="lazy"
        />
        {!restaurant.is_open && <div className="closed-overlay">CLOSED</div>}
      </div>

      <div className="restaurant-body">
        <div className="restaurant-top">
          <h3 className="restaurant-name">{restaurant.name}</h3>
          <span className="rating-chip">★ {restaurant.rating}</span>
        </div>

        <p className="restaurant-cuisine">{restaurant.cuisine}</p>

        <div className="restaurant-meta">
          <span>⏱ {restaurant.delivery_mins} mins</span>
          <span>
            {restaurant.min_order > 0 ? `Min ₹${restaurant.min_order}` : 'No min order'}
          </span>
        </div>
      </div>
    </Link>
  );
}
