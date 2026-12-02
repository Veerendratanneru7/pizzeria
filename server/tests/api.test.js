import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { seedDatabase } from '../src/seed/seedData.js';
import { Cart } from '../src/models/Cart.js';

let authToken = '';
let userId = '';
let pizzas = [];
let ingredients = [];
let createdOrderId = '';

before(async () => {
  process.env.NODE_ENV = 'test';
  await connectDB();
  await Cart.syncIndexes();
  await seedDatabase();
});

after(async () => {
  await disconnectDB();
});

describe('Pizzeria API End-to-End Tests', () => {
  it('returns API health status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  });

  it('loads seeded pizzas and ingredients', async () => {
    const pizzasRes = await request(app).get('/api/pizzas');
    assert.equal(pizzasRes.status, 200);
    assert.equal(pizzasRes.body.length, 6);
    pizzas = pizzasRes.body;

    const ingRes = await request(app).get('/api/ingredients');
    assert.equal(ingRes.status, 200);
    assert.equal(ingRes.body.length, 13);
    ingredients = ingRes.body;
  });

  it('validates registration inputs and registers a new user with one active cart', async () => {
    const badRes = await request(app).post('/api/auth/register').send({
      username: 'ab',
      email: 'invalid-email',
      password: '123'
    });
    assert.equal(badRes.status, 400);

    const res = await request(app).post('/api/auth/register').send({
      username: 'alex_pizza',
      email: 'alex@example.com',
      password: 'secret123'
    });
    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.user.username, 'alex_pizza');
    authToken = res.body.token;
    userId = res.body.user.id;

    const activeCartCount = await Cart.countDocuments({
      userId,
      status: 'active'
    });
    assert.equal(activeCartCount, 1);

    const dupRes = await request(app).post('/api/auth/register').send({
      username: 'alex_pizza',
      email: 'alex@example.com',
      password: 'secret123'
    });
    assert.equal(dupRes.status, 409);
  });

  it('enforces one active cart per user at the database index level', async () => {
    await assert.rejects(
      async () => {
        await Cart.create({
          userId,
          status: 'active',
          items: [],
          customIngredients: []
        });
      },
      (err) => err.code === 11000
    );
  });

  it('authenticates existing user login and /me endpoint', async () => {
    const failRes = await request(app).post('/api/auth/login').send({
      email: 'alex@example.com',
      password: 'wrongpassword'
    });
    assert.equal(failRes.status, 401);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'alex@example.com',
      password: 'secret123'
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.token);
    authToken = loginRes.body.token;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${authToken}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user.username, 'alex_pizza');
  });

  it('manages pizzas, quantity updates, and custom ingredients accurately', async () => {
    const paneerTikka = pizzas.find((p) => p.name === 'Paneer Tikka');
    const chickenItaliaona = pizzas.find((p) => p.name === 'Chicken Italiaona');

    const add1 = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ pizzaId: paneerTikka._id, quantity: 1 });
    assert.equal(add1.status, 200);
    assert.equal(add1.body.pizzaTotal, 290);
    assert.equal(add1.body.itemCount, 1);

    const inc = await request(app)
      .patch(`/api/cart/items/${paneerTikka._id}`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({ quantity: 2 });
    assert.equal(inc.status, 200);
    assert.equal(inc.body.pizzaTotal, 580);
    assert.equal(inc.body.itemCount, 2);

    const add2 = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ pizzaId: chickenItaliaona._id, quantity: 1 });
    assert.equal(add2.status, 200);
    assert.equal(add2.body.pizzaTotal, 930);
    assert.equal(add2.body.itemCount, 3);

    const mushroom = ingredients.find((i) => i.name === 'Mushroom');
    const friedOnion = ingredients.find((i) => i.name === 'Fried Onion');

    const addIng = await request(app)
      .post('/api/cart/custom-ingredients')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ ingredientIds: [mushroom._id, friedOnion._id] });
    assert.equal(addIng.status, 200);
    assert.equal(addIng.body.ingredientsTotal, 53);
    assert.equal(addIng.body.totalAmount, 983);
    assert.equal(addIng.body.itemCount, 5);
  });

  it('validates checkout and creates order while keeping one active empty cart', async () => {
    const invalidRes = await request(app)
      .post('/api/orders/checkout')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        deliveryAddress: 'short',
        phone: '123',
        paymentMethod: 'cod'
      });
    assert.equal(invalidRes.status, 400);

    const checkoutRes = await request(app)
      .post('/api/orders/checkout')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        deliveryAddress: '221B Baker Street, Bengaluru 560001',
        phone: '9876543210',
        paymentMethod: 'cod'
      });
    assert.equal(checkoutRes.status, 201);
    assert.equal(checkoutRes.body.pizzaTotal, 930);
    assert.equal(checkoutRes.body.ingredientsTotal, 53);
    assert.equal(checkoutRes.body.totalAmount, 983);
    createdOrderId = checkoutRes.body._id;

    const cartRes = await request(app)
      .get('/api/cart')
      .set('Authorization', `Bearer ${authToken}`);
    assert.equal(cartRes.status, 200);
    assert.equal(cartRes.body.itemCount, 0);
    assert.equal(cartRes.body.totalAmount, 0);

    const activeCartCount = await Cart.countDocuments({
      userId,
      status: 'active'
    });
    assert.equal(activeCartCount, 1);
  });

  it('validates and stores post-purchase feedback', async () => {
    const badFeedback = await request(app)
      .post('/api/feedback')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        orderId: createdOrderId,
        rating: 6,
        comments: 'ok'
      });
    assert.equal(badFeedback.status, 400);

    const okFeedback = await request(app)
      .post('/api/feedback')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        orderId: createdOrderId,
        rating: 5,
        comments: 'Hot pizza and delivered within 35 minutes!'
      });
    assert.equal(okFeedback.status, 201);
    assert.equal(okFeedback.body.rating, 5);

    const dupFeedback = await request(app)
      .post('/api/feedback')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        orderId: createdOrderId,
        rating: 4,
        comments: 'Duplicate feedback test'
      });
    assert.equal(dupFeedback.status, 409);
  });
});
