/**
 * Dashboard.jsx
 * Restaurant owner control center (/dashboard):
 * - Open/Closed toggle for the restaurant
 * - 3-column (tabs on mobile) live order board: New, In Progress, Done (today)
 * - 5-second polling with audio beep + visual flash when new PLACED orders arrive
 * - Menu availability section with per-item in_stock toggle switches
 */

import React, { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { request } from '../api';
import { useAuth } from '../AuthContext';
import StatusBadge from '../components/StatusBadge';

function playNewOrderBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // Ignore audio errors if browser blocks autoplay before user interaction
  }
}

function isToday(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export default function Dashboard() {
  const { isAuthenticated, user } = useAuth();

  const [restaurant, setRestaurant] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyOrderId, setBusyOrderId] = useState(null);
  const [busyItemId, setBusyItemId] = useState(null);
  const [togglingOpen, setTogglingOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState('NEW');
  const [flashedIds, setFlashedIds] = useState([]);

  const knownPlacedIdsRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'restaurant' || !user?.restaurantId) {
      setLoading(false);
      return;
    }

    let ignore = false;

    async function loadInitial() {
      setLoading(true);
      setError('');
      try {
        const [restData, ordersData] = await Promise.all([
          request(`/restaurants/${user.restaurantId}`),
          request('/restaurant/orders'),
        ]);

        if (ignore) return;

        setRestaurant(restData);
        const flatItems = (restData.menu || []).flatMap((group) =>
          group.items.map((item) => ({ ...item, category: group.category }))
        );
        setMenuItems(flatItems);
        setOrders(ordersData);

        knownPlacedIdsRef.current = new Set(
          ordersData.filter((o) => o.status === 'PLACED').map((o) => o.id)
        );
      } catch (err) {
        if (!ignore) setError(err.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadInitial();

    const interval = setInterval(async () => {
      try {
        const freshOrders = await request('/restaurant/orders');
        if (ignore) return;

        const currentPlaced = freshOrders.filter((o) => o.status === 'PLACED');
        if (knownPlacedIdsRef.current) {
          const newlyArrived = currentPlaced
            .filter((o) => !knownPlacedIdsRef.current.has(o.id))
            .map((o) => o.id);

          if (newlyArrived.length > 0) {
            playNewOrderBeep();
            setFlashedIds((prev) => [...new Set([...prev, ...newlyArrived])]);
            setTimeout(() => {
              setFlashedIds((prev) =>
                prev.filter((id) => !newlyArrived.includes(id))
              );
            }, 4000);
          }
        }

        knownPlacedIdsRef.current = new Set(currentPlaced.map((o) => o.id));
        setOrders(freshOrders);
      } catch {
        // Keep current view during transient polling failures
      }
    }, 5000);

    return () => {
      ignore = true;
      clearInterval(interval);
    };
  }, [isAuthenticated, user]);

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: '/dashboard' }} replace />;
  }

  if (user.role !== 'restaurant') {
    return <Navigate to="/" replace />;
  }

  if (!user.restaurantId) {
    return (
      <div className="container">
        <div className="card">
          <h2>Restaurant Dashboard</h2>
          <div className="alert-error" style={{ marginTop: 12 }}>
            No restaurant is linked to this owner account. Please log in with one of
            the seeded owner accounts (<code>owner1@campus.com</code> …{' '}
            <code>owner5@campus.com</code>).
          </div>
        </div>
      </div>
    );
  }

  async function handleToggleOpen() {
    if (!restaurant) return;
    setActionError('');
    setTogglingOpen(true);
    try {
      const updated = await request('/restaurant/open', {
        method: 'PATCH',
        body: JSON.stringify({ isOpen: !restaurant.is_open }),
      });
      setRestaurant((prev) => ({ ...prev, is_open: updated.is_open }));
    } catch (err) {
      setActionError(err.message);
    } finally {
      setTogglingOpen(false);
    }
  }

  async function handleStatusChange(orderId, nextStatus) {
    setActionError('');
    setBusyOrderId(orderId);
    try {
      const updated = await request(`/restaurant/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: updated.status } : o))
      );
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyOrderId(null);
    }
  }

  async function handleToggleStock(item) {
    setActionError('');
    setBusyItemId(item.id);
    try {
      const updated = await request(`/restaurant/menu/${item.id}/stock`, {
        method: 'PATCH',
        body: JSON.stringify({ inStock: !item.in_stock }),
      });
      setMenuItems((prev) =>
        prev.map((m) => (m.id === item.id ? { ...m, in_stock: updated.in_stock } : m))
      );
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyItemId(null);
    }
  }

  if (loading) {
    return (
      <div className="container">
        <div className="card">
          <div className="skeleton-box skeleton-line" style={{ width: '45%', height: 26 }} />
          <div className="skeleton-box skeleton-line" style={{ width: '75%' }} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <div className="alert-error">{error}</div>
      </div>
    );
  }

  const newOrders = orders.filter((o) => o.status === 'PLACED');
  const inProgressOrders = orders.filter((o) =>
    ['ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY'].includes(o.status)
  );
  const doneOrders = orders.filter(
    (o) => ['DELIVERED', 'REJECTED'].includes(o.status) && isToday(o.created_at)
  );

  function renderOrderCard(order) {
    const isFlashed = flashedIds.includes(order.id);
    const isBusy = busyOrderId === order.id;

    return (
      <div
        key={order.id}
        className={`dash-order-card ${isFlashed ? 'new-order-flash' : ''}`}
      >
        <div className="dash-order-head">
          <div>
            <strong>Order #{order.id}</strong>
            <span className="dash-order-time">
              {' '}
              •{' '}
              {new Date(order.created_at).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>
          <StatusBadge status={order.status} />
        </div>

        <div className="dash-order-meta">
          <div>
            <strong>{order.customer_name}</strong> ({order.phone})
          </div>
          <div>📍 {order.delivery_place}</div>
          {order.note && <div className="dash-order-note">Note: {order.note}</div>}
        </div>

        <ul className="dash-order-items">
          {order.items.map((item) => (
            <li key={item.id}>
              <span>
                {item.quantity} × {item.name}
              </span>
              <span>₹{item.price_at_order * item.quantity}</span>
            </li>
          ))}
        </ul>

        <div className="dash-order-footer">
          <strong>Total: ₹{order.total}</strong>

          <div className="dash-actions">
            {order.status === 'PLACED' && (
              <>
                <button
                  type="button"
                  className="btn btn-sm btn-green"
                  disabled={isBusy}
                  onClick={() => handleStatusChange(order.id, 'ACCEPTED')}
                >
                  Accept
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-red"
                  disabled={isBusy}
                  onClick={() => handleStatusChange(order.id, 'REJECTED')}
                >
                  Reject
                </button>
              </>
            )}

            {order.status === 'ACCEPTED' && (
              <button
                type="button"
                className="btn btn-sm btn-primary"
                disabled={isBusy}
                onClick={() => handleStatusChange(order.id, 'PREPARING')}
              >
                Start Preparing
              </button>
            )}

            {order.status === 'PREPARING' && (
              <button
                type="button"
                className="btn btn-sm btn-primary"
                disabled={isBusy}
                onClick={() => handleStatusChange(order.id, 'OUT_FOR_DELIVERY')}
              >
                Out for Delivery
              </button>
            )}

            {order.status === 'OUT_FOR_DELIVERY' && (
              <button
                type="button"
                className="btn btn-sm btn-green"
                disabled={isBusy}
                onClick={() => handleStatusChange(order.id, 'DELIVERED')}
              >
                Mark Delivered
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="dash-topbar card">
        <div>
          <h1>{restaurant?.name}</h1>
          <p style={{ color: 'var(--text-grey)', fontSize: '0.9rem' }}>
            {restaurant?.cuisine} • 📍 {restaurant?.location} • 🔄 Auto-refreshing every 5s
          </p>
        </div>

        <label className="toggle-control">
          <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>
            {restaurant?.is_open ? '🟢 Open for Orders' : '🔴 Closed'}
          </span>
          <input
            type="checkbox"
            checked={Boolean(restaurant?.is_open)}
            disabled={togglingOpen}
            onChange={handleToggleOpen}
          />
          <span className="toggle-slider" />
        </label>
      </div>

      {actionError && <div className="alert-error">{actionError}</div>}

      {/* Mobile Column Tabs */}
      <div className="dash-mobile-tabs">
        <button
          type="button"
          className={mobileTab === 'NEW' ? 'active' : ''}
          onClick={() => setMobileTab('NEW')}
        >
          New ({newOrders.length})
        </button>
        <button
          type="button"
          className={mobileTab === 'PROGRESS' ? 'active' : ''}
          onClick={() => setMobileTab('PROGRESS')}
        >
          In Progress ({inProgressOrders.length})
        </button>
        <button
          type="button"
          className={mobileTab === 'DONE' ? 'active' : ''}
          onClick={() => setMobileTab('DONE')}
        >
          Done ({doneOrders.length})
        </button>
      </div>

      <div className="dash-columns">
        <section
          className={`dash-column ${mobileTab === 'NEW' ? 'mobile-visible' : ''}`}
        >
          <h2 className="dash-col-title">New ({newOrders.length})</h2>
          {newOrders.length === 0 ? (
            <p className="dash-empty">No new orders waiting.</p>
          ) : (
            newOrders.map(renderOrderCard)
          )}
        </section>

        <section
          className={`dash-column ${mobileTab === 'PROGRESS' ? 'mobile-visible' : ''}`}
        >
          <h2 className="dash-col-title">In Progress ({inProgressOrders.length})</h2>
          {inProgressOrders.length === 0 ? (
            <p className="dash-empty">No orders in progress.</p>
          ) : (
            inProgressOrders.map(renderOrderCard)
          )}
        </section>

        <section
          className={`dash-column ${mobileTab === 'DONE' ? 'mobile-visible' : ''}`}
        >
          <h2 className="dash-col-title">Done Today ({doneOrders.length})</h2>
          {doneOrders.length === 0 ? (
            <p className="dash-empty">No completed orders today yet.</p>
          ) : (
            doneOrders.map(renderOrderCard)
          )}
        </section>
      </div>

      <section className="card" style={{ marginTop: 24 }}>
        <h2 className="section-title" style={{ marginBottom: 12 }}>
          Menu Stock Availability
        </h2>
        <div className="dash-menu-grid">
          {menuItems.map((item) => (
            <div key={item.id} className="dash-menu-row">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  className={`veg-mark ${item.is_veg ? '' : 'non-veg'}`}
                  style={{ marginBottom: 0 }}
                >
                  <span />
                </div>
                <div>
                  <div style={{ fontWeight: 600 }}>{item.name}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-grey)' }}>
                    {item.category} • ₹{item.price}
                  </div>
                </div>
              </div>

              <label className="toggle-control">
                <span style={{ fontSize: '0.82rem', color: 'var(--text-grey)' }}>
                  {item.in_stock ? 'In Stock' : 'Out'}
                </span>
                <input
                  type="checkbox"
                  checked={item.in_stock}
                  disabled={busyItemId === item.id}
                  onChange={() => handleToggleStock(item)}
                />
                <span className="toggle-slider" />
              </label>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
