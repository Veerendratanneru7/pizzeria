import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useCart } from '../hooks/useCart';

export function OrderPizzaPage() {
  const [pizzas, setPizzas] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addedId, setAddedId] = useState(null);
  const { addPizza } = useCart();

  useEffect(() => {
    let active = true;
    async function loadPizzas() {
      try {
        const data = await apiRequest('/pizzas');
        if (active) {
          setPizzas(data);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load pizza menu');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    loadPizzas();
    return () => {
      active = false;
    };
  }, []);

  async function handleAdd(pizza) {
    setError('');
    try {
      await addPizza(pizza, 1);
      setAddedId(pizza._id);
      setTimeout(() => {
        setAddedId((prev) => (prev === pizza._id ? null : prev));
      }, 1200);
    } catch (err) {
      setError(err.message || 'Unable to add pizza to cart');
    }
  }

  const visiblePizzas = pizzas.filter((p) =>
    filter === 'all' ? true : p.type === filter
  );

  if (loading) {
    return <p>Loading pizza menu...</p>;
  }

  return (
    <div>
      <div className="filter-bar">
        <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Order Pizza</h1>
        <div className="filter-pills" role="group" aria-label="Filter pizzas">
          <button
            type="button"
            className={`filter-pill${filter === 'all' ? ' active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All ({pizzas.length})
          </button>
          <button
            type="button"
            className={`filter-pill${filter === 'veg' ? ' active' : ''}`}
            onClick={() => setFilter('veg')}
          >
            Veg
          </button>
          <button
            type="button"
            className={`filter-pill${filter === 'nonveg' ? ' active' : ''}`}
            onClick={() => setFilter('nonveg')}
          >
            Non-Veg
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="pizza-grid">
        {visiblePizzas.map((pizza) => (
          <article
            key={pizza._id}
            className="pizza-card"
            data-testid={`pizza-card-${pizza.name}`}
          >
            <div className="pizza-meta">
              <h2 className="pizza-title">{pizza.name}</h2>
              <span
                className={`diet-badge ${pizza.type}`}
                title={pizza.type === 'veg' ? 'Vegetarian' : 'Non-Vegetarian'}
                aria-label={pizza.type === 'veg' ? 'Vegetarian' : 'Non-Vegetarian'}
              >
                <span className="diet-dot" />
              </span>
              <div className="pizza-price">₹{pizza.price.toFixed(2)}</div>
            </div>

            <div className="pizza-details">
              <p>{pizza.description}</p>
              <p>
                <strong>Ingredients :</strong> {pizza.ingredients.join(', ')}
              </p>
              <p>
                <strong>Toppings :</strong> {pizza.toppings.join(', ')}
              </p>
            </div>

            <div className="pizza-action">
              <img
                src={pizza.image}
                alt={pizza.name}
                className="pizza-image"
              />
              <button
                type="button"
                className="btn btn-amber"
                onClick={() => handleAdd(pizza)}
                data-testid={`add-pizza-${pizza.name}`}
              >
                {addedId === pizza._id ? (
                  <>
                    <Check size={16} />
                    <span>Added</span>
                  </>
                ) : (
                  <span>Add to Cart</span>
                )}
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
