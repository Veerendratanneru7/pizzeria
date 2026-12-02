import express from 'express';
import mongoose from 'mongoose';
import { Feedback } from '../models/Feedback.js';
import { Order } from '../models/Order.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', async (_req, res, next) => {
  try {
    const feedbacks = await Feedback.find().sort({ createdAt: -1 }).limit(20);
    res.json(feedbacks);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { orderId } = req.body;
    const rating = Number(req.body.rating);
    const comments = String(req.body.comments || '').trim();

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ message: 'Valid orderId is required' });
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }
    if (comments.length < 3 || comments.length > 1000) {
      return res.status(400).json({
        message: 'Feedback comments must be between 3 and 1000 characters'
      });
    }

    const order = await Order.findOne({ _id: orderId, userId: req.user._id });
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const existing = await Feedback.findOne({ orderId: order._id });
    if (existing) {
      return res.status(409).json({ message: 'Feedback already submitted for this order' });
    }

    const feedback = await Feedback.create({
      userId: req.user._id,
      orderId: order._id,
      username: req.user.username,
      rating,
      comments
    });

    order.feedbackSubmitted = true;
    await order.save();

    res.status(201).json(feedback);
  } catch (err) {
    next(err);
  }
});

export default router;
