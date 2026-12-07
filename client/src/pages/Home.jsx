/**
 * Home.jsx
 * Campus restaurant discovery page with hero search banner, cuisine filter chips,
 * loading skeletons, empty state, and RestaurantCard grid.
 */

import React, { useEffect, useState } from 'react';
import { request } from '../api';
import RestaurantCard from '../components/RestaurantCard';

const CUISINES = [
  'All',
  'Biryani',
  'South Indian',
  'Chinese',
  'Pizza',
  'Beverages',
];

export default function Home() {
  const [search, setSearch] = useState('');
  const [selectedCuisine, setSelectedCuisine] = useState('All');
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function fetchRestaurants(searchValue, cuisineValue) {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (searchValue.trim()) params.set('search', searchValue.trim());
      if (cuisineValue && cuisineValue !== 'All') {
        params.set('cuisine', cuisineValue);
      }

      const qs = params.toString();
      const data = await request(`/restaurants${qs ? `?${qs}` : ''}`);
      setRestaurants(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRestaurants(search, selectedCuisine);
    }, 200);
    return () => clearTimeout(timer);
  }, [search, selectedCuisine]);

  return (
    <div className="container">
      <section className="hero">
        <h1>Swiggy Campus</h1>
        <p>Hungry? Skip the walk. Hot food delivered right to your hostel block.</p>
        <div className="search-bar">
          <span>🔍</span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search for biryani, dosa, momos, or restaurant..."
            aria-label="Search restaurants"
          />
          {search && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setSearch('')}
            >
              Clear
            </button>
          )}
        </div>
      </section>

      <div className="cuisine-row" role="tablist" aria-label="Filter by cuisine">
        {CUISINES.map((cuisine) => (
          <button
            key={cuisine}
            type="button"
            className={`chip ${selectedCuisine === cuisine ? 'active' : ''}`}
            onClick={() => setSelectedCuisine(cuisine)}
          >
            {cuisine}
          </button>
        ))}
      </div>

      <h2 className="section-title">
        {selectedCuisine === 'All'
          ? 'Campus Restaurants'
          : `${selectedCuisine} Spots on Campus`}
      </h2>

      {error && (
        <div className="alert-error">
          {error}{' '}
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ marginLeft: 10 }}
            onClick={() => fetchRestaurants(search, selectedCuisine)}
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="restaurant-grid">
          {[1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className="skeleton-card">
              <div className="skeleton-box skeleton-img" />
              <div style={{ padding: 16 }}>
                <div className="skeleton-box skeleton-line" style={{ width: '70%' }} />
                <div className="skeleton-box skeleton-line" style={{ width: '50%' }} />
                <div className="skeleton-box skeleton-line" style={{ width: '85%' }} />
              </div>
            </div>
          ))}
        </div>
      ) : restaurants.length === 0 ? (
        <div className="empty-state">
          <h3>No restaurants found</h3>
          <p>Try clearing your search or picking another cuisine filter.</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setSearch('');
              setSelectedCuisine('All');
            }}
          >
            Show All Restaurants
          </button>
        </div>
      ) : (
        <div className="restaurant-grid">
          {restaurants.map((restaurant) => (
            <RestaurantCard key={restaurant.id} restaurant={restaurant} />
          ))}
        </div>
      )}
    </div>
  );
}
