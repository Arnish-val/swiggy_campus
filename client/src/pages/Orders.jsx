/**
 * Orders.jsx
 * Displays the logged-in customer's past and active orders with status badges
 * and links to the live order tracking page.
 */

import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { request } from '../api';
import { useAuth } from '../AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function Orders() {
  const { isAuthenticated, user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'customer') return;

    let ignore = false;
    async function loadOrders() {
      setLoading(true);
      setError('');
      try {
        const data = await request('/orders');
        if (!ignore) setOrders(data);
      } catch (err) {
        if (!ignore) setError(err.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadOrders();
    return () => {
      ignore = true;
    };
  }, [isAuthenticated, user]);

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: '/orders' }} replace />;
  }

  return (
    <div className="container">
      <h1 className="section-title">My Orders</h1>

      {error && <div className="alert-error">{error}</div>}

      {loading ? (
        <div className="order-list">
          {[1, 2].map((idx) => (
            <div key={idx} className="card">
              <div className="skeleton-box skeleton-line" style={{ width: '40%' }} />
              <div className="skeleton-box skeleton-line" style={{ width: '70%' }} />
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="empty-state">
          <h3>No orders yet</h3>
          <p>When you place an order, it will appear right here.</p>
          <Link to="/" className="btn btn-primary">
            Explore Campus Food
          </Link>
        </div>
      ) : (
        <div className="order-list">
          {orders.map((order) => (
            <div key={order.id} className="order-card">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                  <h3>{order.restaurant_name}</h3>
                  <StatusBadge status={order.status} />
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-grey)' }}>
                  Order #{order.id} • {new Date(order.created_at).toLocaleString()}
                </p>
                <p style={{ fontSize: '0.88rem', marginTop: 6 }}>
                  {order.items
                    .map((item) => `${item.quantity}× ${item.name}`)
                    .join(', ')}
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <strong style={{ fontSize: '1.05rem' }}>₹{order.total}</strong>
                <Link to={`/orders/${order.id}`} className="btn btn-outline btn-sm">
                  View →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
