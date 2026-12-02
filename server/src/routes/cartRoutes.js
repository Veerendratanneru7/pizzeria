import express from 'express';
import mongoose from 'mongoose';
import { Cart } from '../models/Cart.js';
import { Pizza } from '../models/Pizza.js';
import { Ingredient } from '../models/Ingredient.js';
import { requireAuth } from '../middleware/auth.js';
import { serializeCart } from '../utils/cartSerializer.js';

const router = express.Router();

async function getOrCreateActiveCart(userId) {
  let cart = await Cart.findOne({ userId, status: 'active' });
  if (!cart) {
    try {
      cart = await Cart.create({
        userId,
        status: 'active',
        items: [],
        customIngredients: []
      });
    } catch (err) {
      if (err.code === 11000) {
        cart = await Cart.findOne({ userId, status: 'active' });
      } else {
        throw err;
      }
    }
  }
  return cart;
}

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const cart = await getOrCreateActiveCart(req.user._id);
    res.json(serializeCart(cart));
  } catch (err) {
    next(err);
  }
});

router.post('/items', async (req, res, next) => {
  try {
    const { pizzaId, quantity = 1 } = req.body;
    if (!mongoose.Types.ObjectId.isValid(pizzaId)) {
      return res.status(400).json({ message: 'Valid pizzaId is required' });
    }
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
      return res.status(400).json({ message: 'Quantity must be an integer between 1 and 50' });
    }

    const pizza = await Pizza.findById(pizzaId);
    if (!pizza) {
      return res.status(404).json({ message: 'Pizza not found' });
    }

    const cart = await getOrCreateActiveCart(req.user._id);
    const existingItem = cart.items.find(
      (item) => item.pizza.toString() === pizza._id.toString()
    );

    if (existingItem) {
      existingItem.quantity = Math.min(50, existingItem.quantity + qty);
      existingItem.price = pizza.price;
      existingItem.name = pizza.name;
      existingItem.type = pizza.type;
      existingItem.image = pizza.image;
    } else {
      cart.items.push({
        pizza: pizza._id,
        name: pizza.name,
        type: pizza.type,
        price: pizza.price,
        image: pizza.image,
        quantity: qty
      });
    }

    await cart.save();
    res.json(serializeCart(cart));
  } catch (err) {
    next(err);
  }
});

router.patch('/items/:pizzaId', async (req, res, next) => {
  try {
    const { pizzaId } = req.params;
    const qty = Number(req.body.quantity);

    if (!mongoose.Types.ObjectId.isValid(pizzaId)) {
      return res.status(400).json({ message: 'Invalid pizzaId' });
    }
    if (!Number.isInteger(qty) || qty < 0 || qty > 50) {
      return res.status(400).json({ message: 'Quantity must be an integer between 0 and 50' });
    }

    const cart = await getOrCreateActiveCart(req.user._id);
    const index = cart.items.findIndex((item) => item.pizza.toString() === pizzaId);
    if (index === -1) {
      return res.status(404).json({ message: 'Item not found in cart' });
    }

    if (qty === 0) {
      cart.items.splice(index, 1);
    } else {
      cart.items[index].quantity = qty;
    }

    await cart.save();
    res.json(serializeCart(cart));
  } catch (err) {
    next(err);
  }
});

router.delete('/items/:pizzaId', async (req, res, next) => {
  try {
    const { pizzaId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(pizzaId)) {
      return res.status(400).json({ message: 'Invalid pizzaId' });
    }

    const cart = await getOrCreateActiveCart(req.user._id);
    cart.items = cart.items.filter((item) => item.pizza.toString() !== pizzaId);
    await cart.save();
    res.json(serializeCart(cart));
  } catch (err) {
    next(err);
  }
});

router.post('/custom-ingredients', async (req, res, next) => {
  try {
    const { ingredientIds, replace = false } = req.body;
    if (!Array.isArray(ingredientIds)) {
      return res.status(400).json({ message: 'ingredientIds array is required' });
    }

    const validIds = ingredientIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
    if (validIds.length !== ingredientIds.length) {
      return res.status(400).json({ message: 'All ingredientIds must be valid IDs' });
    }

    const uniqueIds = [...new Set(validIds)];
    const ingredients = await Ingredient.find({ _id: { $in: uniqueIds } });
    if (ingredients.length !== uniqueIds.length) {
      return res.status(404).json({ message: 'One or more ingredients were not found' });
    }

    const cart = await getOrCreateActiveCart(req.user._id);
    const mapped = ingredients.map((ing) => ({
      ingredient: ing._id,
      name: ing.name,
      price: ing.price,
      image: ing.image
    }));

    if (replace) {
      cart.customIngredients = mapped;
    } else {
      const existingSet = new Set(
        cart.customIngredients.map((item) => item.ingredient.toString())
      );
      for (const item of mapped) {
        if (!existingSet.has(item.ingredient.toString())) {
          cart.customIngredients.push(item);
          existingSet.add(item.ingredient.toString());
        }
      }
    }

    await cart.save();
    res.json(serializeCart(cart));
  } catch (err) {
    next(err);
  }
});

router.delete('/custom-ingredients/:ingredientId', async (req, res, next) => {
  try {
    const { ingredientId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(ingredientId)) {
      return res.status(400).json({ message: 'Invalid ingredientId' });
    }

    const cart = await getOrCreateActiveCart(req.user._id);
    cart.customIngredients = cart.customIngredients.filter(
      (item) => item.ingredient.toString() !== ingredientId
    );
    await cart.save();
    res.json(serializeCart(cart));
  } catch (err) {
    next(err);
  }
});

router.post('/merge', async (req, res, next) => {
  try {
    const { items = [], customIngredientIds = [] } = req.body;
    const cart = await getOrCreateActiveCart(req.user._id);

    if (Array.isArray(items)) {
      for (const entry of items) {
        if (!mongoose.Types.ObjectId.isValid(entry.pizzaId)) {
          continue;
        }
        const qty = Math.max(1, Math.min(50, Number(entry.quantity) || 1));
        const pizza = await Pizza.findById(entry.pizzaId);
        if (!pizza) {
          continue;
        }
        const existingItem = cart.items.find(
          (item) => item.pizza.toString() === pizza._id.toString()
        );
        if (existingItem) {
          existingItem.quantity = Math.min(50, existingItem.quantity + qty);
        } else {
          cart.items.push({
            pizza: pizza._id,
            name: pizza.name,
            type: pizza.type,
            price: pizza.price,
            image: pizza.image,
            quantity: qty
          });
        }
      }
    }

    if (Array.isArray(customIngredientIds) && customIngredientIds.length > 0) {
      const validIds = customIngredientIds.filter((id) =>
        mongoose.Types.ObjectId.isValid(id)
      );
      const ingredients = await Ingredient.find({ _id: { $in: validIds } });
      const existingSet = new Set(
        cart.customIngredients.map((item) => item.ingredient.toString())
      );
      for (const ing of ingredients) {
        if (!existingSet.has(ing._id.toString())) {
          cart.customIngredients.push({
            ingredient: ing._id,
            name: ing.name,
            price: ing.price,
            image: ing.image
          });
          existingSet.add(ing._id.toString());
        }
      }
    }

    await cart.save();
    res.json(serializeCart(cart));
  } catch (err) {
    next(err);
  }
});

router.delete('/', async (req, res, next) => {
  try {
    const cart = await getOrCreateActiveCart(req.user._id);
    cart.items = [];
    cart.customIngredients = [];
    await cart.save();
    res.json(serializeCart(cart));
  } catch (err) {
    next(err);
  }
});

export default router;
