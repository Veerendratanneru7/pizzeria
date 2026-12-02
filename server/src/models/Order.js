import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    pizza: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pizza',
      required: true
    },
    name: { type: String, required: true },
    type: { type: String, enum: ['veg', 'nonveg'], required: true },
    price: { type: Number, required: true },
    image: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true }
  },
  { _id: false }
);

const orderIngredientSchema = new mongoose.Schema(
  {
    ingredient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ingredient',
      required: true
    },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    image: { type: String, required: true }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    orderNumber: {
      type: String,
      required: true,
      unique: true
    },
    items: {
      type: [orderItemSchema],
      default: []
    },
    customIngredients: {
      type: [orderIngredientSchema],
      default: []
    },
    pizzaTotal: {
      type: Number,
      required: true,
      min: 0
    },
    ingredientsTotal: {
      type: Number,
      required: true,
      min: 0
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0
    },
    deliveryAddress: {
      type: String,
      required: true,
      trim: true
    },
    phone: {
      type: String,
      required: true,
      trim: true
    },
    paymentMethod: {
      type: String,
      enum: ['card', 'upi', 'cod'],
      required: true
    },
    status: {
      type: String,
      default: 'confirmed'
    },
    feedbackSubmitted: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

export const Order = mongoose.model('Order', orderSchema);
