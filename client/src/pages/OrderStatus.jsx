/**
 * OrderStatus.jsx
 * Live single-order tracking page with vertical progress stepper, itemized bill,
 * and automatic 5-second polling while the order is active.
 */

import React, { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { request } from '../api';
import { useAuth } from '../AuthContext';
import StatusBadge from '../components/StatusBadge';

const STEPS = [
  { key: 'PLACED', label: 'Order Placed', desc: 'Waiting for restaurant confirmation' },
  { key: 'ACCEPTED', label: 'Order Accepted', desc: 'Restaurant confirmed your order' },
  { key: 'PREPARING', label: 'Preparing Food', desc: 'Your meal is being freshly prepared' },
  {
    key: 'OUT_FOR_DELIVERY',
    label: 'Out for Delivery',
    desc: 'Heading to your campus delivery spot',
  },
  { key: 'DELIVERED', label: 'Delivered', desc: 'Enjoy your meal!' },
];

const DELIVERY_FEE = 20;

export default function OrderStatus() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated) return;

    let ignore = false;

    async function fetchOrder(showSpinner) {
      if (showSpinner) setLoading(true);
      try {
        const data = await request(`/orders/${id}`);
        if (!ignore) {
          setOrder(data);
          setError('');
        }
      } catch (err) {
        if (!ignore) setError(err.message);
      } finally {
        if (!ignore && showSpinner) setLoading(false);
      }
    }

    fetchOrder(true);

    // Poll every 5 seconds while order is not in a final state
    const interval = setInterval(() => {
      setOrder((current) => {
        if (current && ['DELIVERED', 'REJECTED'].includes(current.status)) {
          return current;
        }
        fetchOrder(false);
        return current;
      });
    }, 5000);

    return () => {
      ignore = true;
      clearInterval(interval);
    };
  }, [id, isAuthenticated]);

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: `/orders/${id}` }} replace />;
  }

  if (loading) {
    return (
      <div className="container">
        <div className="card">
          <div className="skeleton-box skeleton-line" style={{ width: '50%' }} />
          <div className="skeleton-box skeleton-line" style={{ width: '80%' }} />
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="container">
        <div className="alert-error">{error || 'Order not found'}</div>
        <Link to="/orders" className="btn btn-primary">
          Back to My Orders
        </Link>
      </div>
    );
  }

  const currentStepIndex = STEPS.findIndex((s) => s.key === order.status);
  const itemSubtotal = order.items.reduce(
    (sum, item) => sum + item.price_at_order * item.quantity,
    0
  );

  return (
    <div className="container" style={{ maxWidth: 760 }}>
      <div style={{ marginBottom: 14 }}>
        <Link to="/orders" style={{ color: 'var(--orange)', fontWeight: 600 }}>
          ← Back to My Orders
        </Link>
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 12,
          }}
        >
          <div>
            <h2>Order #{order.id}</h2>
            <p style={{ color: 'var(--text-grey)', fontSize: '0.9rem' }}>
              {order.restaurant_name} • {new Date(order.created_at).toLocaleString()}
            </p>
          </div>
          <StatusBadge status={order.status} />
        </div>

        {order.status === 'REJECTED' ? (
          <div className="alert-error" style={{ marginTop: 12 }}>
            <strong>Order Rejected:</strong> Unfortunately {order.restaurant_name} could
            not fulfill this order right now. Since payment is Cash on Delivery, you were
            not charged.
          </div>
        ) : (
          <div className="stepper-vertical">
            {STEPS.map((step, idx) => {
              const isCompleted = idx < currentStepIndex || order.status === 'DELIVERED';
              const isCurrent = idx === currentStepIndex && order.status !== 'DELIVERED';
              return (
                <div
                  key={step.key}
                  className={`step-row ${isCompleted ? 'completed' : ''} ${
                    isCurrent ? 'current' : ''
                  }`}
                >
                  <div className="step-dot">{isCompleted ? '✓' : idx + 1}</div>
                  <div>
                    <div style={{ fontWeight: 700 }}>{step.label}</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-grey)' }}>
                      {step.desc}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!['DELIVERED', 'REJECTED'].includes(order.status) && (
          <p style={{ fontSize: '0.8rem', color: 'var(--text-grey)' }}>
            🔄 Updating live every 5 seconds...
          </p>
        )}
      </div>

      <div className="card">
        <h3 style={{ marginBottom: 12 }}>Order Summary</h3>

        <div style={{ fontSize: '0.9rem', color: 'var(--text-grey)', marginBottom: 14 }}>
          <div>
            <strong>Deliver to:</strong> {order.delivery_place}
          </div>
          <div>
            <strong>Phone:</strong> {order.phone}
          </div>
          {order.note && (
            <div>
              <strong>Note:</strong> {order.note}
            </div>
          )}
          <div>
            <strong>Payment:</strong> Cash on Delivery
          </div>
        </div>

        {order.items.map((item) => (
          <div key={item.id} className="bill-row">
            <span>
              {item.quantity} × {item.name}
            </span>
            <span>₹{item.price_at_order * item.quantity}</span>
          </div>
        ))}

        <div className="bill-row" style={{ marginTop: 10 }}>
          <span>Item Subtotal</span>
          <span>₹{itemSubtotal}</span>
        </div>
        <div className="bill-row">
          <span>Delivery Fee</span>
          <span>₹{DELIVERY_FEE}</span>
        </div>
        <div className="bill-total">
          <span>Total (COD)</span>
          <span>₹{order.total}</span>
        </div>
      </div>
    </div>
  );
}
