import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { useCart } from '../hooks/useCart';

export function BuildPizzaPage() {
  const [ingredients, setIngredients] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [validationError, setValidationError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { addCustomIngredients } = useCart();

  useEffect(() => {
    let active = true;
    async function loadIngredients() {
      try {
        const data = await apiRequest('/ingredients');
        if (active) {
          setIngredients(data);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load ingredients');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    loadIngredients();
    return () => {
      active = false;
    };
  }, []);

  function toggleIngredient(id) {
    setValidationError('');
    setSuccessMsg('');
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  const selectedIngredients = useMemo(
    () => ingredients.filter((ing) => selectedIds.includes(ing._id)),
    [ingredients, selectedIds]
  );

  const totalCost = useMemo(
    () =>
      selectedIngredients.reduce((sum, ing) => sum + Number(ing.price || 0), 0),
    [selectedIngredients]
  );

  async function handleBuildPizza() {
    setValidationError('');
    setSuccessMsg('');
    setError('');

    if (selectedIngredients.length === 0) {
      setValidationError(
        'Please select at least one ingredient to build your pizza.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await addCustomIngredients(selectedIngredients);
      setSuccessMsg(
        `Added ${selectedIngredients.length} custom ingredient(s) (₹${totalCost.toFixed(
          2
        )}) to your shopping cart.`
      );
    } catch (err) {
      setError(err.message || 'Unable to add custom ingredients to cart');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <p>Loading ingredients...</p>;
  }

  return (
    <div>
      <p className="build-subtitle">
        Pizzeria now gives you options to build your own pizza. Customize your
        pizza by choosing ingredients from the list given below
      </p>

      {error && <div className="alert alert-error">{error}</div>}
      {validationError && (
        <div className="alert alert-error" role="alert">
          {validationError}
        </div>
      )}
      {successMsg && (
        <div className="alert alert-success" role="status">
          {successMsg}{' '}
          <Link to="/cart" style={{ fontWeight: 700, textDecoration: 'underline' }}>
            View Shopping Cart
          </Link>
        </div>
      )}

      <div className="build-table-wrapper">
        <table className="ingredients-table">
          <tbody>
            {ingredients.map((ing) => {
              const checked = selectedIds.includes(ing._id);
              return (
                <tr key={ing._id} data-testid={`ingredient-row-${ing.name}`}>
                  <td style={{ width: '110px' }}>
                    <img
                      src={ing.image}
                      alt={ing.name}
                      className="ingredient-thumb"
                    />
                  </td>
                  <td>
                    <div className="ingredient-info">
                      <span>{ing.name}</span>
                      <span>₹{ing.price.toFixed(2)}</span>
                    </div>
                  </td>
                  <td style={{ width: '120px' }}>
                    <label className="ingredient-add-label">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleIngredient(ing._id)}
                        data-testid={`ingredient-checkbox-${ing.name}`}
                      />
                      <span>Add</span>
                    </label>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="build-summary-bar">
        <div className="build-total-cost" data-testid="build-total-cost">
          Total Cost : ₹{totalCost.toFixed(2)}
        </div>
        <div className="build-cta-wrap">
          <button
            type="button"
            className="btn btn-dark"
            onClick={handleBuildPizza}
            disabled={submitting}
            data-testid="build-pizza-submit"
          >
            {submitting ? 'Adding...' : 'Build Ur Pizza'}
          </button>
        </div>
      </div>
    </div>
  );
}
