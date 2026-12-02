import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

const MOCK_PIZZAS = [
  {
    _id: 'p1',
    name: 'Paneer Tikka',
    type: 'veg',
    price: 290,
    description: 'Marinated tikka sauce and paneer',
    image: '/images/pizzas/paneer-tikka.svg',
    ingredients: ['dough/flour', 'cheese'],
    toppings: ['Paneer', 'Capsicum']
  },
  {
    _id: 'p2',
    name: 'Chicken Italiaona',
    type: 'nonveg',
    price: 350,
    description: 'Creamy touch Italian pizza',
    image: '/images/pizzas/chicken-italiaona.svg',
    ingredients: ['deep dish pizza mix', 'cheese'],
    toppings: ['Pepperoni', 'Mushroom']
  }
];

const MOCK_INGREDIENTS = [
  {
    _id: 'i1',
    name: 'Chicken',
    price: 60,
    image: '/images/ingredients/chicken.svg'
  },
  {
    _id: 'i2',
    name: 'Tomato',
    price: 20,
    image: '/images/ingredients/tomato.svg'
  }
];

function createStatefulFetch() {
  let activeCart = {
    _id: 'c1',
    userId: 'u1',
    status: 'active',
    items: [],
    customIngredients: []
  };

  function serialize() {
    const items = activeCart.items.map((item) => ({
      ...item,
      lineTotal: item.price * item.quantity
    }));
    const pizzaTotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
    const ingredientsTotal = activeCart.customIngredients.reduce(
      (sum, i) => sum + i.price,
      0
    );
    const pizzaCount = items.reduce((sum, i) => sum + i.quantity, 0);
    return {
      ...activeCart,
      items,
      pizzaTotal,
      ingredientsTotal,
      totalAmount: pizzaTotal + ingredientsTotal,
      pizzaCount,
      itemCount: pizzaCount + activeCart.customIngredients.length
    };
  }

  return vi.fn(async (url, options = {}) => {
    const path = String(url).replace('/api', '');
    const method = options.method || 'GET';
    const body = options.body ? JSON.parse(options.body) : {};

    if (path === '/pizzas') {
      return { ok: true, status: 200, json: async () => MOCK_PIZZAS };
    }
    if (path === '/ingredients') {
      return { ok: true, status: 200, json: async () => MOCK_INGREDIENTS };
    }
    if (path === '/auth/register' && method === 'POST') {
      return {
        ok: true,
        status: 201,
        json: async () => ({
          token: 'test-jwt',
          user: { id: 'u1', username: body.username, email: body.email }
        })
      };
    }
    if (path === '/auth/me') {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          user: { id: 'u1', username: 'sam_user', email: 'sam@example.com' }
        })
      };
    }
    if ((path === '/cart' && method === 'GET') || path === '/cart/merge') {
      return { ok: true, status: 200, json: async () => serialize() };
    }
    if (path === '/cart/items' && method === 'POST') {
      const pizza = MOCK_PIZZAS.find((p) => p._id === body.pizzaId);
      const existing = activeCart.items.find((i) => i.pizzaId === body.pizzaId);
      if (existing) {
        existing.quantity += body.quantity || 1;
      } else {
        activeCart.items.push({
          pizzaId: pizza._id,
          name: pizza.name,
          type: pizza.type,
          price: pizza.price,
          image: pizza.image,
          quantity: body.quantity || 1
        });
      }
      return { ok: true, status: 200, json: async () => serialize() };
    }
    if (path.startsWith('/cart/items/') && method === 'PATCH') {
      const pizzaId = path.split('/').pop();
      activeCart.items = activeCart.items.map((i) =>
        i.pizzaId === pizzaId ? { ...i, quantity: body.quantity } : i
      );
      return { ok: true, status: 200, json: async () => serialize() };
    }
    if (path === '/cart/custom-ingredients' && method === 'POST') {
      for (const id of body.ingredientIds) {
        const ing = MOCK_INGREDIENTS.find((i) => i._id === id);
        if (ing && !activeCart.customIngredients.some((c) => c.ingredientId === id)) {
          activeCart.customIngredients.push({
            ingredientId: ing._id,
            name: ing.name,
            price: ing.price,
            image: ing.image
          });
        }
      }
      return { ok: true, status: 200, json: async () => serialize() };
    }
    if (path === '/orders/checkout' && method === 'POST') {
      const snapshot = serialize();
      activeCart.items = [];
      activeCart.customIngredients = [];
      return {
        ok: true,
        status: 201,
        json: async () => ({
          _id: 'ord1',
          orderNumber: 'PIZ-100001',
          ...snapshot,
          deliveryAddress: body.deliveryAddress,
          phone: body.phone,
          paymentMethod: body.paymentMethod
        })
      };
    }
    if (path === '/feedback' && method === 'POST') {
      return {
        ok: true,
        status: 201,
        json: async () => ({ _id: 'fb1', rating: body.rating, comments: body.comments })
      };
    }

    return { ok: false, status: 404, json: async () => ({ message: 'Not found' }) };
  });
}

describe('Pizzeria Frontend Flow', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.pushState({}, '', '/');
    globalThis.fetch = createStatefulFetch();
  });

  it('completes navigation, auth, ordering, building, checkout, and feedback', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByText('Our story')).toBeInTheDocument();
    expect(screen.getByText('Login')).toBeInTheDocument();
    expect(screen.getByText('Register')).toBeInTheDocument();

    await user.click(screen.getByText('Register'));
    await user.type(screen.getByTestId('register-username'), 'sam_user');
    await user.type(screen.getByTestId('register-email'), 'sam@example.com');
    await user.type(screen.getByTestId('register-password'), 'secret123');
    await user.type(screen.getByTestId('register-confirm'), 'secret123');
    await user.click(screen.getByTestId('register-submit'));

    await waitFor(() => {
      expect(screen.getByTestId('nav-username')).toHaveTextContent('sam_user');
    });

    await user.click(screen.getByText('Order Pizza'));
    await waitFor(() => {
      expect(screen.getByText('Paneer Tikka')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('add-pizza-Paneer Tikka'));
    await waitFor(() => {
      expect(screen.getByTestId('navbar-cart-count')).toHaveTextContent('1');
      expect(screen.getByTestId('navbar-cart-total')).toHaveTextContent('₹290.00');
    });

    await user.click(screen.getByText('Build Ur Pizza'));
    await waitFor(() => {
      expect(screen.getByText('Chicken')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('ingredient-checkbox-Chicken'));
    await user.click(screen.getByTestId('ingredient-checkbox-Tomato'));
    expect(screen.getByTestId('build-total-cost')).toHaveTextContent('₹80.00');

    await user.click(screen.getByTestId('build-pizza-submit'));
    await waitFor(() => {
      expect(screen.getByTestId('navbar-cart-count')).toHaveTextContent('3');
      expect(screen.getByTestId('navbar-cart-total')).toHaveTextContent('₹370.00');
    });

    await user.click(screen.getByTestId('navbar-cart-button'));
    await waitFor(() => {
      expect(screen.getByTestId('cart-item-Paneer Tikka')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('qty-inc-Paneer Tikka'));
    await waitFor(() => {
      expect(screen.getByTestId('summary-pizza-total')).toHaveTextContent('₹580.00');
      expect(screen.getByTestId('summary-grand-total')).toHaveTextContent('₹660.00');
    });

    await user.click(screen.getByTestId('cart-pay-button'));
    await user.type(
      screen.getByTestId('checkout-address'),
      '123 MG Road, Indiranagar, Bengaluru'
    );
    await user.type(screen.getByTestId('checkout-phone'), '9876543210');
    await user.click(screen.getByTestId('checkout-submit'));

    await waitFor(() => {
      expect(screen.getByTestId('feedback-form')).toBeInTheDocument();
      expect(screen.getByTestId('navbar-cart-count')).toHaveTextContent('0');
      expect(screen.getByTestId('navbar-cart-total')).toHaveTextContent('₹0.00');
    });

    await user.click(screen.getByTestId('feedback-star-5'));
    await user.type(
      screen.getByTestId('feedback-comments'),
      'Delicious crust and prompt delivery!'
    );
    await user.click(screen.getByTestId('feedback-submit'));

    await waitFor(() => {
      expect(screen.getByTestId('feedback-thankyou')).toBeInTheDocument();
    });
  });
});
