export function serializeCart(cartDoc) {
  const items = (cartDoc?.items || []).map((item) => {
    const lineTotal = Number((item.price * item.quantity).toFixed(2));
    return {
      _id: item._id,
      pizzaId: item.pizza,
      name: item.name,
      type: item.type,
      price: item.price,
      image: item.image,
      quantity: item.quantity,
      lineTotal
    };
  });

  const customIngredients = (cartDoc?.customIngredients || []).map((ing) => ({
    _id: ing._id,
    ingredientId: ing.ingredient,
    name: ing.name,
    price: ing.price,
    image: ing.image
  }));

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
    _id: cartDoc?._id || null,
    userId: cartDoc?.userId || null,
    status: cartDoc?.status || 'active',
    items,
    customIngredients,
    pizzaTotal,
    ingredientsTotal,
    totalAmount,
    pizzaCount,
    itemCount
  };
}
