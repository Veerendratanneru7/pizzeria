import mongoose from 'mongoose';

const pizzaSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    type: {
      type: String,
      enum: ['veg', 'nonveg'],
      required: true
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    description: {
      type: String,
      required: true
    },
    image: {
      type: String,
      required: true
    },
    ingredients: {
      type: [String],
      default: []
    },
    toppings: {
      type: [String],
      default: []
    }
  },
  { timestamps: true }
);

export const Pizza = mongoose.model('Pizza', pizzaSchema);
