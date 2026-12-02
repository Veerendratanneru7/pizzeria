import express from 'express';
import { Cart } from '../models/Cart.js';
import { Order } from '../models/Order.js';
import { Pizza } from '../models/Pizza.js';
import { Ingredient } from '../models/Ingredient.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

const PHONE_REGEX = /^[0-9]{10}$/;
const CARD_REGEX = /^[0-9]{16}$/;
const EXPIRY_REGEX = /^(0[1-9]|1[0-2])\/([0-9]{2})$/;
const CVV_REGEX = /^[0-9]{3,4}$/;
const UPI_REGEX = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/;

router.use(requireAuth);

router.post('/checkout', async (req, res, next) => {
  try {
    const deliveryAddress = String(req.body.deliveryAddress || '').trim();
    const phone = String(req.body.phone || '').trim();
    const paymentMethod = String(req.body.paymentMethod || '').trim();
    const cardNumber = String(req.body.cardNumber || '').replace(/\s+/g, '');
    const cardExpiry = String(req.body.cardExpiry || '').trim();
    const cardCvv = String(req.body.cardCvv || '').trim();
    const upiId = String(req.body.upiId || '').trim();

    if (deliveryAddress.length < 10) {
      return res.status(400).json({
        message: 'Delivery address must be at least 10 characters long'
      });
    }
    if (!PHONE_REGEX.test(phone)) {
      return res.status(400).json({
        message: 'Phone number must be a valid 10-digit number'
      });
    }
    if (!['card', 'upi', 'cod'].includes(paymentMethod)) {
      return res.status(400).json({ message: 'Valid payment method is required' });
    }

    if (paymentMethod === 'card') {
      if (!CARD_REGEX.test(cardNumber)) {
        return res.status(400).json({ message: 'Card number must be 16 digits' });
      }
      if (!EXPIRY_REGEX.test(cardExpiry)) {
        return res.status(400).json({ message: 'Card expiry must be in MM/YY format' });
      }
      if (!CVV_REGEX.test(cardCvv)) {
        return res.status(400).json({ message: 'Card CVV must be 3 or 4 digits' });
      }
    }

    if (paymentMethod === 'upi' && !UPI_REGEX.test(upiId)) {
      return res.status(400).json({ message: 'Please enter a valid UPI ID (e.g. name@bank)' });
    }

    const cart = await Cart.findOne({ userId: req.user._id, status: 'active' });
    if (!cart || (cart.items.length === 0 && cart.customIngredients.length === 0)) {
      return res.status(400).json({ message: 'Your shopping cart is empty' });
    }

    const pizzaIds = cart.items.map((i) => i.pizza);
    const dbPizzas = await Pizza.find({ _id: { $in: pizzaIds } });
    const pizzaMap = new Map(dbPizzas.map((p) => [p._id.toString(), p]));

    const orderItems = cart.items.map((item) => {
      const dbPizza = pizzaMap.get(item.pizza.toString());
      const unitPrice = dbPizza ? dbPizza.price : item.price;
      const lineTotal = Number((unitPrice * item.quantity).toFixed(2));
      return {
        pizza: item.pizza,
        name: dbPizza ? dbPizza.name : item.name,
        type: dbPizza ? dbPizza.type : item.type,
        price: unitPrice,
        image: dbPizza ? dbPizza.image : item.image,
        quantity: item.quantity,
        lineTotal
      };
    });

    const ingIds = cart.customIngredients.map((i) => i.ingredient);
    const dbIngredients = await Ingredient.find({ _id: { $in: ingIds } });
    const ingMap = new Map(dbIngredients.map((i) => [i._id.toString(), i]));

    const orderIngredients = cart.customIngredients.map((ing) => {
      const dbIng = ingMap.get(ing.ingredient.toString());
      return {
        ingredient: ing.ingredient,
        name: dbIng ? dbIng.name : ing.name,
        price: dbIng ? dbIng.price : ing.price,
        image: dbIng ? dbIng.image : ing.image
      };
    });

    const pizzaTotal = Number(
      orderItems.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2)
    );
    const ingredientsTotal = Number(
      orderIngredients.reduce((sum, ing) => sum + ing.price, 0).toFixed(2)
    );
    const totalAmount = Number((pizzaTotal + ingredientsTotal).toFixed(2));

    const orderNumber = `PIZ-${Date.now().toString().slice(-6)}-${Math.floor(
      100 + Math.random() * 900
    )}`;

    const order = await Order.create({
      userId: req.user._id,
      orderNumber,
      items: orderItems,
      customIngredients: orderIngredients,
      pizzaTotal,
      ingredientsTotal,
      totalAmount,
      deliveryAddress,
      phone,
      paymentMethod,
      status: 'confirmed',
      feedbackSubmitted: false
    });

    cart.status = 'checked_out';
    await cart.save();

    await Cart.create({
      userId: req.user._id,
      status: 'active',
      items: [],
      customIngredients: []
    });

    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

export default router;
