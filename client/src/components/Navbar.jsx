import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ShoppingCart, User, LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';

export function Navbar() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="navbar-left">
          <Link to="/" className="brand-link" aria-label="Pizzeria Home">
            <span>Pizzeria</span>
            <img
              src="/images/logo.svg"
              alt="Pizzeria Logo"
              className="brand-logo"
            />
          </Link>

          <nav className="nav-links" aria-label="Main navigation">
            <NavLink
              to="/order"
              className={({ isActive }) =>
                `nav-link${isActive ? ' active' : ''}`
              }
            >
              Order Pizza
            </NavLink>
            <NavLink
              to="/build"
              className={({ isActive }) =>
                `nav-link${isActive ? ' active' : ''}`
              }
            >
              Build Ur Pizza
            </NavLink>
            {user && (
              <NavLink
                to="/orders"
                className={({ isActive }) =>
                  `nav-link${isActive ? ' active' : ''}`
                }
              >
                My Orders
              </NavLink>
            )}
          </nav>
        </div>

        <div className="navbar-right">
          {user ? (
            <div className="nav-auth-links">
              <span className="nav-user-pill" data-testid="nav-username">
                <User size={16} />
                <span>{user.username}</span>
              </span>
              <button
                type="button"
                className="btn btn-outline"
                onClick={handleLogout}
              >
                <LogOut size={15} />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <div className="nav-auth-links">
              <NavLink
                to="/login"
                className={({ isActive }) =>
                  `nav-link${isActive ? ' active' : ''}`
                }
              >
                Login
              </NavLink>
              <NavLink
                to="/register"
                className="btn btn-outline"
              >
                Register
              </NavLink>
            </div>
          )}

          <Link
            to="/cart"
            className="cart-btn"
            data-testid="navbar-cart-button"
          >
            <ShoppingCart size={18} />
            <span>Shopping Cart</span>
            <span className="cart-badge" data-testid="navbar-cart-count">
              {cart.itemCount}
            </span>
            <span className="cart-total-chip" data-testid="navbar-cart-total">
              ₹{Number(cart.totalAmount || 0).toFixed(2)}
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
