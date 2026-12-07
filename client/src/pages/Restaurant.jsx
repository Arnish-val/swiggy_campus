/**
 * Restaurant.jsx
 * Displays a single restaurant's details, sticky category sidebar, menu items
 * with ADD / stepper controls, single-restaurant cart replace prompt, and sticky cart bar.
 */

import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { request } from '../api';
import { useCart } from '../CartContext';
import DishCard from '../components/DishCard';

export default function Restaurant() {
  const { id } = useParams();
  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeCategory, setActiveCategory] = useState('');
  const [pendingDish, setPendingDish] = useState(null);

  const {
    cart,
    itemCount,
    itemTotal,
    addItem,
    replaceCartWithItem,
    removeItem,
  } = useCart();

  useEffect(() => {
    let ignore = false;

    async function loadMenu() {
      setLoading(true);
      setError('');
      try {
        const data = await request(`/restaurants/${id}`);
        if (!ignore) {
          setRestaurant(data);
          if (data.menu && data.menu.length > 0) {
            setActiveCategory(data.menu[0].category);
          }
        }
      } catch (err) {
        if (!ignore) setError(err.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadMenu();
    return () => {
      ignore = true;
    };
  }, [id]);

  function getDishQuantity(dishId) {
    if (!restaurant || cart.restaurantId !== restaurant.id) return 0;
    const match = cart.items.find((item) => item.menuItemId === dishId);
    return match ? match.quantity : 0;
  }

  function handleAdd(dish) {
    const added = addItem(restaurant, dish);
    if (!added) {
      setPendingDish(dish);
    }
  }

  function handleConfirmReplace() {
    if (pendingDish && restaurant) {
      replaceCartWithItem(restaurant, pendingDish);
    }
    setPendingDish(null);
  }

  function scrollToCategory(category) {
    setActiveCategory(category);
    const el = document.getElementById(`cat-${category}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  if (loading) {
    return (
      <div className="container">
        <div className="card">
          <div className="skeleton-box skeleton-line" style={{ width: '40%', height: 26 }} />
          <div className="skeleton-box skeleton-line" style={{ width: '60%' }} />
        </div>
      </div>
    );
  }

  if (error || !restaurant) {
    return (
      <div className="container">
        <div className="alert-error">{error || 'Restaurant not found'}</div>
        <Link to="/" className="btn btn-primary">
          Back to Restaurants
        </Link>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="restaurant-banner">
        <div>
          <h1>{restaurant.name}</h1>
          <p style={{ color: 'var(--text-grey)' }}>{restaurant.cuisine}</p>
          <div className="restaurant-banner-meta">
            <span>📍 {restaurant.location}</span>
            <span>⏱ {restaurant.delivery_mins} mins</span>
            <span>
              {restaurant.min_order > 0
                ? `Min order ₹${restaurant.min_order}`
                : 'No minimum order'}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
          <span className="rating-chip" style={{ fontSize: '0.95rem', padding: '5px 12px' }}>
            ★ {restaurant.rating}
          </span>
          {!restaurant.is_open && (
            <span className="status-badge status-REJECTED">Currently Closed</span>
          )}
        </div>
      </div>

      {restaurant.menu.length === 0 ? (
        <div className="empty-state">
          <h3>Menu coming soon</h3>
          <p>This restaurant has not added dishes yet.</p>
        </div>
      ) : (
        <div className="menu-layout">
          <aside className="category-sidebar" aria-label="Menu categories">
            {restaurant.menu.map((group) => (
              <button
                key={group.category}
                type="button"
                className={`category-btn ${
                  activeCategory === group.category ? 'active' : ''
                }`}
                onClick={() => scrollToCategory(group.category)}
              >
                {group.category} ({group.items.length})
              </button>
            ))}
          </aside>

          <div>
            {restaurant.menu.map((group) => (
              <section
                key={group.category}
                id={`cat-${group.category}`}
                className="menu-category-section"
              >
                <h2 className="menu-category-title">
                  {group.category} ({group.items.length})
                </h2>

                {group.items.map((dish) => (
                  <DishCard
                    key={dish.id}
                    dish={dish}
                    quantity={getDishQuantity(dish.id)}
                    restaurantOpen={restaurant.is_open}
                    onAdd={() => handleAdd(dish)}
                    onRemove={() => removeItem(dish.id)}
                  />
                ))}
              </section>
            ))}
          </div>
        </div>
      )}

      {itemCount > 0 && (
        <div className="sticky-cart-bar">
          <span>
            {itemCount} {itemCount === 1 ? 'item' : 'items'} | ₹{itemTotal}
          </span>
          <Link to="/cart">View Cart →</Link>
        </div>
      )}

      {pendingDish && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <h3 style={{ marginBottom: 8 }}>Replace cart items?</h3>
            <p style={{ color: 'var(--text-grey)', fontSize: '0.92rem' }}>
              Your cart contains items from <strong>{cart.restaurantName}</strong>.
              Do you want to discard them and add <strong>{pendingDish.name}</strong> from{' '}
              <strong>{restaurant.name}</strong>?
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setPendingDish(null)}
              >
                No, keep cart
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleConfirmReplace}
              >
                Yes, Replace
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
