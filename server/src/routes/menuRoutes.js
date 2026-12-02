import express from 'express';
import { Pizza } from '../models/Pizza.js';
import { Ingredient } from '../models/Ingredient.js';

const router = express.Router();

router.get('/pizzas', async (_req, res, next) => {
  try {
    const pizzas = await Pizza.find().sort({ createdAt: 1 });
    res.json(pizzas);
  } catch (err) {
    next(err);
  }
});

router.get('/ingredients', async (_req, res, next) => {
  try {
    const ingredients = await Ingredient.find().sort({ createdAt: 1 });
    res.json(ingredients);
  } catch (err) {
    next(err);
  }
});

export default router;
