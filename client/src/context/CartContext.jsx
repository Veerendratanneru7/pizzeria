import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { CartContext } from './cartContextObject';

const GUEST_CART_KEY = 'pizzeria_guest_cart';

const EMPTY_CART = {
  items: [],
  customIngredients: [],
  pizzaTotal: 0,
  ingredientsTotal: 0,
  totalAmount: 0,
  pizzaCount: 0,
  itemCount: 0
};

function computeCartTotals(raw) {
  const items = (raw.items || []).map((item) => {
    const lineTotal = Number((item.price * item.quantity).toFixed(2));
    return {
      ...item,
      lineTotal
    };
  });
  const customIngredients = raw.customIngredients || [];
  const pizzaTotal = Number(
    items.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2)
  );
  const ingredientsTotal = Number(
    customIngredients.reduce((sum, ing) => sum + ing.price, 0).toFixed(2)
  );
  const totalAmount = Number((pizzaTotal + ingredientsTotal).toFixed(2));
  const pizzaCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const itemCount = pizzaCount + customIngredients.length;

  return {
    items,
    customIngredients,
    pizzaTotal,
    ingredientsTotal,
    totalAmount,
    pizzaCount,
    itemCount
  };
}

function readGuestCart() {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    if (!raw) {
      return EMPTY_CART;
    }
    return computeCartTotals(JSON.parse(raw));
  } catch {
    return EMPTY_CART;
  }
}

function saveGuestCart(cartData) {
  const normalized = computeCartTotals(cartData);
  localStorage.setItem(
    GUEST_CART_KEY,
    JSON.stringify({
      items: normalized.items,
      customIngredients: normalized.customIngredients
    })
  );
  return normalized;
}

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  const syncWithServer = useCallback(async () => {
    setLoading(true);
    try {
      const guest = readGuestCart();
      const hasGuestItems =
        guest.items.length > 0 || guest.customIngredients.length > 0;

      if (hasGuestItems) {
        const merged = await apiRequest('/cart/merge', {
          method: 'POST',
          body: JSON.stringify({
            items: guest.items.map((item) => ({
              pizzaId: item.pizzaId,
              quantity: item.quantity
            })),
            customIngredientIds: guest.customIngredients.map(
              (ing) => ing.ingredientId
            )
          })
        });
        localStorage.removeItem(GUEST_CART_KEY);
        setCart(merged);
      } else {
        const serverCart = await apiRequest('/cart');
        setCart(serverCart);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) {
      return;
    }
    if (user) {
      syncWithServer();
    } else {
      setCart(readGuestCart());
    }
  }, [user, authLoading, syncWithServer]);

  const addPizza = useCallback(
    async (pizza, quantity = 1) => {
      if (user) {
        const updated = await apiRequest('/cart/items', {
          method: 'POST',
          body: JSON.stringify({ pizzaId: pizza._id, quantity })
        });
        setCart(updated);
        return updated;
      }

      const current = readGuestCart();
      const items = [...current.items];
      const existingIndex = items.findIndex((i) => i.pizzaId === pizza._id);
      if (existingIndex >= 0) {
        items[existingIndex] = {
          ...items[existingIndex],
          quantity: Math.min(50, items[existingIndex].quantity + quantity)
        };
      } else {
        items.push({
          pizzaId: pizza._id,
          name: pizza.name,
          type: pizza.type,
          price: pizza.price,
          image: pizza.image,
          quantity
        });
      }
      const next = saveGuestCart({
        items,
        customIngredients: current.customIngredients
      });
      setCart(next);
      return next;
    },
    [user]
  );

  const updatePizzaQuantity = useCallback(
    async (pizzaId, quantity) => {
      if (user) {
        const updated = await apiRequest(`/cart/items/${pizzaId}`, {
          method: 'PATCH',
          body: JSON.stringify({ quantity })
        });
        setCart(updated);
        return updated;
      }

      const current = readGuestCart();
      const items =
        quantity <= 0
          ? current.items.filter((i) => i.pizzaId !== pizzaId)
          : current.items.map((i) =>
              i.pizzaId === pizzaId ? { ...i, quantity } : i
            );
      const next = saveGuestCart({
        items,
        customIngredients: current.customIngredients
      });
      setCart(next);
      return next;
    },
    [user]
  );

  const removePizza = useCallback(
    async (pizzaId) => {
      if (user) {
        const updated = await apiRequest(`/cart/items/${pizzaId}`, {
          method: 'DELETE'
        });
        setCart(updated);
        return updated;
      }

      const current = readGuestCart();
      const next = saveGuestCart({
        items: current.items.filter((i) => i.pizzaId !== pizzaId),
        customIngredients: current.customIngredients
      });
      setCart(next);
      return next;
    },
    [user]
  );

  const addCustomIngredients = useCallback(
    async (ingredients) => {
      if (user) {
        const updated = await apiRequest('/cart/custom-ingredients', {
          method: 'POST',
          body: JSON.stringify({
            ingredientIds: ingredients.map((ing) => ing._id)
          })
        });
        setCart(updated);
        return updated;
      }

      const current = readGuestCart();
      const existingIds = new Set(
        current.customIngredients.map((i) => i.ingredientId)
      );
      const mergedIngredients = [...current.customIngredients];
      for (const ing of ingredients) {
        if (!existingIds.has(ing._id)) {
          mergedIngredients.push({
            ingredientId: ing._id,
            name: ing.name,
            price: ing.price,
            image: ing.image
          });
          existingIds.add(ing._id);
        }
      }
      const next = saveGuestCart({
        items: current.items,
        customIngredients: mergedIngredients
      });
      setCart(next);
      return next;
    },
    [user]
  );

  const removeCustomIngredient = useCallback(
    async (ingredientId) => {
      if (user) {
        const updated = await apiRequest(
          `/cart/custom-ingredients/${ingredientId}`,
          {
            method: 'DELETE'
          }
        );
        setCart(updated);
        return updated;
      }

      const current = readGuestCart();
      const next = saveGuestCart({
        items: current.items,
        customIngredients: current.customIngredients.filter(
          (i) => i.ingredientId !== ingredientId
        )
      });
      setCart(next);
      return next;
    },
    [user]
  );

  const clearCart = useCallback(async () => {
    if (user) {
      const updated = await apiRequest('/cart', { method: 'DELETE' });
      setCart(updated);
      return updated;
    }

    localStorage.removeItem(GUEST_CART_KEY);
    setCart(EMPTY_CART);
    return EMPTY_CART;
  }, [user]);

  const refreshCart = useCallback(async () => {
    if (user) {
      const serverCart = await apiRequest('/cart');
      setCart(serverCart);
      return serverCart;
    }
    const guest = readGuestCart();
    setCart(guest);
    return guest;
  }, [user]);

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        addPizza,
        updatePizzaQuantity,
        removePizza,
        addCustomIngredients,
        removeCustomIngredient,
        clearCart,
        refreshCart
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
