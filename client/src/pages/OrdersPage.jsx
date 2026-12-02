import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuth } from '../hooks/useAuth';

export function OrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeOrderId, setActiveOrderId] = useState(null);
  const [rating, setRating] = useState(0);
  const [comments, setComments] = useState('');
  const [feedbackError, setFeedbackError] = useState('');

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    let active = true;
    async function loadOrders() {
      try {
        const data = await apiRequest('/orders');
        if (active) {
          setOrders(data);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load orders');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    loadOrders();
    return () => {
      active = false;
    };
  }, [user]);

  async function handleFeedbackSubmit(e, orderId) {
    e.preventDefault();
    setFeedbackError('');
    if (rating < 1 || rating > 5) {
      setFeedbackError('Select a rating from 1 to 5 stars.');
      return;
    }
    if (comments.trim().length < 3) {
      setFeedbackError('Please enter at least 3 characters.');
      return;
    }

    try {
      await apiRequest('/feedback', {
        method: 'POST',
        body: JSON.stringify({ orderId, rating, comments: comments.trim() })
      });
      setOrders((prev) =>
        prev.map((o) =>
          o._id === orderId ? { ...o, feedbackSubmitted: true } : o
        )
      );
      setActiveOrderId(null);
      setRating(0);
      setComments('');
    } catch (err) {
      setFeedbackError(err.message || 'Unable to save feedback');
    }
  }

  if (!user) {
    return (
      <div className="panel-card" style={{ textAlign: 'center' }}>
        <p>Please login to view your orders.</p>
        <Link to="/login" className="btn btn-amber">
          Login
        </Link>
      </div>
    );
  }

  if (loading) {
    return <p>Loading orders...</p>;
  }

  return (
    <div>
      <h1 style={{ margin: '0 0 18px', fontSize: '1.5rem' }}>My Orders</h1>
      {error && <div className="alert alert-error">{error}</div>}
      {orders.length === 0 ? (
        <div className="panel-card" style={{ textAlign: 'center' }}>
          <p>You have not placed any orders yet.</p>
          <Link to="/order" className="btn btn-amber">
            Order Pizza
          </Link>
        </div>
      ) : (
        orders.map((order) => (
          <div key={order._id} className="order-card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px',
                marginBottom: '10px'
              }}
            >
              <strong>Order #{order.orderNumber}</strong>
              <span style={{ fontWeight: 700 }}>
                Total: ₹{order.totalAmount.toFixed(2)}
              </span>
            </div>
            <div style={{ fontSize: '0.9rem', color: '#4b5563', marginBottom: '8px' }}>
              Items:{' '}
              {order.items
                .map((i) => `${i.name} × ${i.quantity}`)
                .join(', ') || 'None'}
              {order.customIngredients.length > 0
                ? ` | Custom Ingredients: ${order.customIngredients
                    .map((c) => c.name)
                    .join(', ')}`
                : ''}
            </div>
            <div style={{ fontSize: '0.88rem', color: '#6b7280' }}>
              Status: {order.status} | Payment: {order.paymentMethod.toUpperCase()}
            </div>

            {order.feedbackSubmitted ? (
              <div style={{ marginTop: '10px', color: '#16a34a', fontWeight: 600 }}>
                Feedback submitted
              </div>
            ) : activeOrderId === order._id ? (
              <form
                onSubmit={(e) => handleFeedbackSubmit(e, order._id)}
                style={{ marginTop: '12px' }}
              >
                {feedbackError && (
                  <div className="alert alert-error">{feedbackError}</div>
                )}
                <div className="star-rating" style={{ marginBottom: '8px' }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      className={`star-btn${star <= rating ? ' filled' : ''}`}
                      onClick={() => setRating(star)}
                    >
                      <Star
                        size={22}
                        fill={star <= rating ? '#f59e0b' : 'none'}
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  className="form-textarea"
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="Share your feedback..."
                  style={{ marginBottom: '8px' }}
                />
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="submit" className="btn btn-amber">
                    Submit
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-dark"
                    onClick={() => setActiveOrderId(null)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                className="btn btn-outline-dark"
                style={{ marginTop: '10px' }}
                onClick={() => {
                  setActiveOrderId(order._id);
                  setRating(0);
                  setComments('');
                  setFeedbackError('');
                }}
              >
                Leave Feedback
              </button>
            )}
          </div>
        ))
      )}
    </div>
  );
}
