import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronUp, Star, Trash2, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { apiRequest } from '../services/api';

const PHONE_REGEX = /^[0-9]{10}$/;
const CARD_REGEX = /^[0-9]{16}$/;
const EXPIRY_REGEX = /^(0[1-9]|1[0-2])\/([0-9]{2})$/;
const CVV_REGEX = /^[0-9]{3,4}$/;
const UPI_REGEX = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/;

export function CartPage() {
  const { user } = useAuth();
  const {
    cart,
    updatePizzaQuantity,
    removePizza,
    removeCustomIngredient,
    clearCart,
    refreshCart
  } = useCart();
  const navigate = useNavigate();

  const [ingredientsExpanded, setIngredientsExpanded] = useState(true);
  const [showCheckout, setShowCheckout] = useState(false);
  const [error, setError] = useState('');

  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [upiId, setUpiId] = useState('');
  const [checkoutErrors, setCheckoutErrors] = useState({});
  const [placingOrder, setPlacingOrder] = useState(false);

  const [completedOrder, setCompletedOrder] = useState(null);
  const [rating, setRating] = useState(0);
  const [comments, setComments] = useState('');
  const [feedbackError, setFeedbackError] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackDone, setFeedbackDone] = useState(false);

  const hasItems =
    cart.items.length > 0 || cart.customIngredients.length > 0;

  function handlePayClick() {
    if (!user) {
      navigate('/login', {
        state: {
          from: '/cart',
          notice: 'Please login to complete your checkout.'
        }
      });
      return;
    }
    setShowCheckout(true);
    setError('');
  }

  function validateCheckout() {
    const nextErrors = {};
    if (deliveryAddress.trim().length < 10) {
      nextErrors.deliveryAddress =
        'Delivery address must be at least 10 characters long';
    }
    if (!PHONE_REGEX.test(phone.trim())) {
      nextErrors.phone = 'Enter a valid 10-digit phone number';
    }
    if (paymentMethod === 'card') {
      const cleanCard = cardNumber.replace(/\s+/g, '');
      if (!CARD_REGEX.test(cleanCard)) {
        nextErrors.cardNumber = 'Card number must be 16 digits';
      }
      if (!EXPIRY_REGEX.test(cardExpiry.trim())) {
        nextErrors.cardExpiry = 'Expiry must be MM/YY';
      }
      if (!CVV_REGEX.test(cardCvv.trim())) {
        nextErrors.cardCvv = 'CVV must be 3 or 4 digits';
      }
    }
    if (paymentMethod === 'upi' && !UPI_REGEX.test(upiId.trim())) {
      nextErrors.upiId = 'Enter a valid UPI ID (e.g. alex@upi)';
    }
    setCheckoutErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleCheckoutSubmit(e) {
    e.preventDefault();
    setError('');
    if (!validateCheckout()) {
      return;
    }

    setPlacingOrder(true);
    try {
      const order = await apiRequest('/orders/checkout', {
        method: 'POST',
        body: JSON.stringify({
          deliveryAddress: deliveryAddress.trim(),
          phone: phone.trim(),
          paymentMethod,
          cardNumber: cardNumber.replace(/\s+/g, ''),
          cardExpiry: cardExpiry.trim(),
          cardCvv: cardCvv.trim(),
          upiId: upiId.trim()
        })
      });
      await refreshCart();
      setCompletedOrder(order);
      setShowCheckout(false);
    } catch (err) {
      setError(err.message || 'Checkout failed');
    } finally {
      setPlacingOrder(false);
    }
  }

  async function handleFeedbackSubmit(e) {
    e.preventDefault();
    setFeedbackError('');

    if (rating < 1 || rating > 5) {
      setFeedbackError('Please select a star rating from 1 to 5.');
      return;
    }
    if (comments.trim().length < 3) {
      setFeedbackError('Please enter at least 3 characters of feedback.');
      return;
    }

    setSubmittingFeedback(true);
    try {
      await apiRequest('/feedback', {
        method: 'POST',
        body: JSON.stringify({
          orderId: completedOrder._id,
          rating,
          comments: comments.trim()
        })
      });
      setFeedbackDone(true);
    } catch (err) {
      setFeedbackError(err.message || 'Unable to submit feedback');
    } finally {
      setSubmittingFeedback(false);
    }
  }

  if (completedOrder) {
    return (
      <div className="panel-card" style={{ maxWidth: '680px', margin: '0 auto' }}>
        <div className="alert alert-success" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <CheckCircle2 size={22} />
          <div>
            <strong>Order Confirmed!</strong> Order #{completedOrder.orderNumber} — Total Paid: ₹
            {completedOrder.totalAmount.toFixed(2)}
          </div>
        </div>

        <div style={{ marginBottom: '20px' }}>
          <h2 style={{ margin: '0 0 8px', fontSize: '1.15rem' }}>Order Summary</h2>
          <p style={{ margin: '0 0 6px', color: '#4b5563' }}>
            Delivery to: {completedOrder.deliveryAddress} ({completedOrder.phone})
          </p>
          <p style={{ margin: 0, color: '#4b5563' }}>
            Pizzas: ₹{completedOrder.pizzaTotal.toFixed(2)} | Custom Ingredients: ₹
            {completedOrder.ingredientsTotal.toFixed(2)}
          </p>
        </div>

        {feedbackDone ? (
          <div className="alert alert-info" data-testid="feedback-thankyou">
            Thank you for your feedback! Your rating ({rating}/5) has been saved.
            <div style={{ marginTop: '12px', display: 'flex', gap: '10px' }}>
              <Link to="/order" className="btn btn-amber">
                Order More Pizzas
              </Link>
              <Link to="/orders" className="btn btn-dark">
                View My Orders
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleFeedbackSubmit} noValidate data-testid="feedback-form">
            <h2 style={{ margin: '0 0 12px', fontSize: '1.2rem' }}>
              Rate Your Order Experience
            </h2>
            {feedbackError && (
              <div className="alert alert-error" role="alert">
                {feedbackError}
              </div>
            )}
            <div className="form-group">
              <span className="form-label">Rating</span>
              <div className="star-rating" role="radiogroup" aria-label="Order rating">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className={`star-btn${star <= rating ? ' filled' : ''}`}
                    onClick={() => setRating(star)}
                    aria-label={`${star} star`}
                    data-testid={`feedback-star-${star}`}
                  >
                    <Star
                      size={28}
                      fill={star <= rating ? '#f59e0b' : 'none'}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="feedback-comments" className="form-label">
                Comments
              </label>
              <textarea
                id="feedback-comments"
                rows={4}
                className="form-textarea"
                placeholder="Tell us about the taste, delivery speed, and quality..."
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                data-testid="feedback-comments"
              />
            </div>

            <button
              type="submit"
              className="btn btn-amber"
              disabled={submittingFeedback}
              data-testid="feedback-submit"
            >
              {submittingFeedback ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </form>
        )}
      </div>
    );
  }

  if (!hasItems) {
    return (
      <div className="panel-card" style={{ textAlign: 'center', padding: '40px 24px' }}>
        <h1 style={{ margin: '0 0 10px', fontSize: '1.5rem' }}>
          Your Shopping Cart is Empty
        </h1>
        <p style={{ color: '#6b7280', marginBottom: '20px' }}>
          Browse our delicious pizzas or customize your own toppings to get started.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
          <Link to="/order" className="btn btn-amber">
            Order Pizza
          </Link>
          <Link to="/build" className="btn btn-dark">
            Build Ur Pizza
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      {error && <div className="alert alert-error">{error}</div>}

      <div className="cart-layout">
        <section className="panel-card">
          <h1 className="panel-title">My Cart</h1>

          {cart.items.length === 0 ? (
            <p style={{ color: '#6b7280' }}>
              No signature pizzas added yet. Custom ingredients are listed in the
              summary panel.
            </p>
          ) : (
            cart.items.map((item) => (
              <div
                key={item.pizzaId}
                className="cart-row"
                data-testid={`cart-item-${item.name}`}
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="cart-thumb"
                />
                <span className={`diet-badge ${item.type}`}>
                  <span className="diet-dot" />
                </span>
                <div>
                  <div style={{ fontWeight: 700 }}>{item.name}</div>
                  <div style={{ fontSize: '0.88rem', color: '#4b5563' }}>
                    ₹{item.price.toFixed(2)}
                  </div>
                </div>
                <div className="qty-control">
                  <button
                    type="button"
                    className="qty-btn"
                    aria-label={`Decrease ${item.name} quantity`}
                    onClick={() =>
                      updatePizzaQuantity(item.pizzaId, item.quantity - 1)
                    }
                    data-testid={`qty-dec-${item.name}`}
                  >
                    -
                  </button>
                  <span
                    className="qty-value"
                    data-testid={`qty-val-${item.name}`}
                  >
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    className="qty-btn"
                    aria-label={`Increase ${item.name} quantity`}
                    onClick={() =>
                      updatePizzaQuantity(item.pizzaId, item.quantity + 1)
                    }
                    data-testid={`qty-inc-${item.name}`}
                  >
                    +
                  </button>
                </div>
                <div style={{ fontWeight: 700, textAlign: 'right' }}>
                  ₹{item.lineTotal.toFixed(2)}
                </div>
                <button
                  type="button"
                  className="icon-delete-btn"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => removePizza(item.pizzaId)}
                  data-testid={`remove-pizza-${item.name}`}
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))
          )}

          <div className="cart-subtotal-row" data-testid="cart-pizza-subtotal">
            Sub Total : ₹{cart.pizzaTotal.toFixed(2)}
          </div>
        </section>

        <aside className="panel-card">
          <h2 className="panel-title">The total amount of</h2>

          <div className="summary-line">
            <span>Pizza</span>
            <span data-testid="summary-pizza-total">
              ₹{cart.pizzaTotal.toFixed(2)}
            </span>
          </div>

          <div className="summary-line">
            <button
              type="button"
              className="summary-toggle"
              onClick={() => setIngredientsExpanded((prev) => !prev)}
            >
              <span>Ingredients</span>
              {ingredientsExpanded ? (
                <ChevronUp size={16} />
              ) : (
                <ChevronDown size={16} />
              )}
            </button>
            <span data-testid="summary-ingredients-total">
              ₹{cart.ingredientsTotal.toFixed(2)}
            </span>
          </div>

          {ingredientsExpanded && cart.customIngredients.length > 0 && (
            <div className="ingredients-breakdown">
              {cart.customIngredients.map((ing) => (
                <div
                  key={ing.ingredientId}
                  className="ingredients-breakdown-row"
                >
                  <span>{ing.name}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>₹{ing.price.toFixed(2)}</span>
                    <button
                      type="button"
                      className="icon-delete-btn"
                      aria-label={`Remove ${ing.name}`}
                      onClick={() => removeCustomIngredient(ing.ingredientId)}
                      data-testid={`remove-ingredient-${ing.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="summary-total-line">
            <span>Total :</span>
            <span data-testid="summary-grand-total">
              ₹{cart.totalAmount.toFixed(2)}
            </span>
          </div>

          <div className="summary-actions">
            <button
              type="button"
              className="btn btn-amber"
              onClick={handlePayClick}
              data-testid="cart-pay-button"
            >
              Pay
            </button>
            <button
              type="button"
              className="btn btn-dark"
              onClick={clearCart}
              data-testid="cart-clear-button"
            >
              Clear
            </button>
          </div>

          {showCheckout && (
            <form
              onSubmit={handleCheckoutSubmit}
              noValidate
              style={{
                marginTop: '20px',
                paddingTop: '16px',
                borderTop: '1px solid #e5e7eb'
              }}
              data-testid="checkout-form"
            >
              <h3 style={{ margin: '0 0 12px', fontSize: '1.1rem' }}>
                Billing & Delivery Details
              </h3>

              <div className="form-group">
                <label htmlFor="deliveryAddress" className="form-label">
                  Delivery Address
                </label>
                <textarea
                  id="deliveryAddress"
                  rows={2}
                  className="form-textarea"
                  placeholder="House/Flat No, Street, Area, City"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  data-testid="checkout-address"
                />
                {checkoutErrors.deliveryAddress && (
                  <div className="field-error">
                    {checkoutErrors.deliveryAddress}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="phone" className="form-label">
                  Phone Number
                </label>
                <input
                  id="phone"
                  type="tel"
                  className="form-input"
                  placeholder="10-digit mobile number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  data-testid="checkout-phone"
                />
                {checkoutErrors.phone && (
                  <div className="field-error">{checkoutErrors.phone}</div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="paymentMethod" className="form-label">
                  Payment Method
                </label>
                <select
                  id="paymentMethod"
                  className="form-select"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  data-testid="checkout-payment-method"
                >
                  <option value="cod">Cash on Delivery</option>
                  <option value="card">Credit / Debit Card</option>
                  <option value="upi">UPI</option>
                </select>
              </div>

              {paymentMethod === 'card' && (
                <div>
                  <div className="form-group">
                    <label htmlFor="cardNumber" className="form-label">
                      Card Number
                    </label>
                    <input
                      id="cardNumber"
                      type="text"
                      className="form-input"
                      placeholder="16-digit card number"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                    />
                    {checkoutErrors.cardNumber && (
                      <div className="field-error">
                        {checkoutErrors.cardNumber}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div className="form-group">
                      <label htmlFor="cardExpiry" className="form-label">
                        Expiry (MM/YY)
                      </label>
                      <input
                        id="cardExpiry"
                        type="text"
                        className="form-input"
                        placeholder="08/28"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                      />
                      {checkoutErrors.cardExpiry && (
                        <div className="field-error">
                          {checkoutErrors.cardExpiry}
                        </div>
                      )}
                    </div>
                    <div className="form-group">
                      <label htmlFor="cardCvv" className="form-label">
                        CVV
                      </label>
                      <input
                        id="cardCvv"
                        type="password"
                        className="form-input"
                        placeholder="123"
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                      />
                      {checkoutErrors.cardCvv && (
                        <div className="field-error">
                          {checkoutErrors.cardCvv}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === 'upi' && (
                <div className="form-group">
                  <label htmlFor="upiId" className="form-label">
                    UPI ID
                  </label>
                  <input
                    id="upiId"
                    type="text"
                    className="form-input"
                    placeholder="username@bank"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                  />
                  {checkoutErrors.upiId && (
                    <div className="field-error">{checkoutErrors.upiId}</div>
                  )}
                </div>
              )}

              <button
                type="submit"
                className="btn btn-amber"
                style={{ width: '100%' }}
                disabled={placingOrder}
                data-testid="checkout-submit"
              >
                {placingOrder
                  ? 'Processing Order...'
                  : `Place Order (₹${cart.totalAmount.toFixed(2)})`}
              </button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
