import { Pizza } from '../models/Pizza.js';
import { Ingredient } from '../models/Ingredient.js';

export const PIZZAS_SEED = [
  {
    name: 'Paneer Tikka',
    type: 'veg',
    price: 290,
    description:
      'This is popular italian pizza flavoured with marinated tikka sauce and paneer',
    image: '/images/pizzas/paneer-tikka.svg',
    ingredients: [
      'dough/flour',
      'pizza sauce',
      'pizza sauce seasoning',
      'cheese'
    ],
    toppings: [
      'Paneer',
      'Fried Onion',
      'Green olive',
      'Capsicum',
      'Red peprika'
    ]
  },
  {
    name: 'Chicken Italiaona',
    type: 'nonveg',
    price: 350,
    description:
      'This is popular italian pizza flavoured with light sugary taste and creamy touch',
    image: '/images/pizzas/chicken-italiaona.svg',
    ingredients: [
      'deep dish pizza mix',
      'pizza sauce',
      'pizza sauce seasoning',
      'cheese',
      'sugar and cinnamon blend',
      'plain butter'
    ],
    toppings: [
      'Pepperoni',
      'Chicken Sausage',
      'Mushroom',
      'Capsicum',
      'Black beans'
    ]
  },
  {
    name: 'Veggie Supreme',
    type: 'veg',
    price: 310,
    description:
      'This is popular italian pizza flavoured with crushed garlic, with multiple herbs topped up with sweet corn',
    image: '/images/pizzas/veggie-supreme.svg',
    ingredients: [
      'deep dish pizza mix',
      'pizza sauce',
      'pizza sauce seasoning',
      'cheese',
      'garlic herbs',
      'flavored butter'
    ],
    toppings: [
      'Fried Onion',
      'Sweet corn',
      'Mushroom',
      'Capsicum',
      'Black olive'
    ]
  },
  {
    name: 'Tripple Chicken Feast',
    type: 'nonveg',
    price: 400,
    description:
      'This is popular italian pizza flavoured with unique greek dressing topped up with keema and meat ball',
    image: '/images/pizzas/tripple-chicken-feast.svg',
    ingredients: [
      'low carb pizza dough',
      'pizza sauce',
      'pizza sauce seasoning',
      'cheese',
      'greek dressing',
      'cajun'
    ],
    toppings: [
      'Chicken keema',
      'Fried Onion',
      'Chicken Meat ball',
      'Capsicum',
      'Sweet corn'
    ]
  },
  {
    name: 'Ultimate Chicken',
    type: 'nonveg',
    price: 625,
    description:
      'This is popular italian pizza flavoured with BBQ sauce, flavored butter. It has spongy base which gives unique taste with multiple toppings',
    image: '/images/pizzas/ultimate-chicken.svg',
    ingredients: [
      'deep dish pizza mix',
      'pizza sauce',
      'pizza sauce seasoning',
      'cheese',
      'BBQ'
    ],
    toppings: [
      'Pepperoni',
      'Fried Onion',
      'Chicken Meat ball',
      'Chicken Sausage',
      'Chicken keema'
    ]
  },
  {
    name: 'Margherita Classic',
    type: 'veg',
    price: 260,
    description:
      'Classic Italian hand-tossed crust layered with tangy tomato basil sauce and rich mozzarella cheese',
    image: '/images/pizzas/margherita-classic.svg',
    ingredients: [
      'dough/flour',
      'pizza sauce',
      'basil herbs',
      'mozzarella cheese'
    ],
    toppings: ['Tomato', 'Cheese', 'Green olive', 'Sweet corn']
  }
];

export const INGREDIENTS_SEED = [
  { name: 'Pepperoni', price: 110, image: '/images/ingredients/pepperoni.svg' },
  { name: 'Mushroom', price: 35, image: '/images/ingredients/mushroom.svg' },
  { name: 'Black beans', price: 45, image: '/images/ingredients/black-beans.svg' },
  { name: 'Black olive', price: 50, image: '/images/ingredients/black-olive.svg' },
  { name: 'Green olive', price: 50, image: '/images/ingredients/green-olive.svg' },
  { name: 'Jalapeno', price: 45, image: '/images/ingredients/jalapeno.svg' },
  { name: 'Chicken', price: 60, image: '/images/ingredients/chicken.svg' },
  { name: 'Tomato', price: 20, image: '/images/ingredients/tomato.svg' },
  { name: 'Red peprika', price: 30, image: '/images/ingredients/red-peprika.svg' },
  { name: 'Paneer', price: 45, image: '/images/ingredients/paneer.svg' },
  { name: 'Fried Onion', price: 18, image: '/images/ingredients/fried-onion.svg' },
  { name: 'Capsicum', price: 15, image: '/images/ingredients/capsicum.svg' },
  { name: 'Sweet corn', price: 38, image: '/images/ingredients/sweet-corn.svg' }
];

export async function seedDatabase() {
  const pizzaCount = await Pizza.countDocuments();
  if (pizzaCount === 0) {
    await Pizza.insertMany(PIZZAS_SEED);
  }

  const ingredientCount = await Ingredient.countDocuments();
  if (ingredientCount === 0) {
    await Ingredient.insertMany(INGREDIENTS_SEED);
  }
}
