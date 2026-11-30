// Version revisada de las pruebas del modelo: mismos casos, oráculos más fuertes.
jest.mock('../../models/cart', () => ({ create: jest.fn(), findByPk: jest.fn() }));
jest.mock('../../models/cartItem', () => ({
  findOne: jest.fn(),
  findAll: jest.fn(),
  create: jest.fn(),
  findByPk: jest.fn()
}));
jest.mock('../../models/product', () => ({ findByPk: jest.fn() }));

const CartService = require('../../services/cartService');
const Cart = require('../../models/cart');
const CartItem = require('../../models/cartItem');
const Product = require('../../models/product');

describe('CartService - modelo revisado', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('agrega dos unidades y filtra por carrito y producto', async () => {
    const product = { id: 1, inventory: 10, price: 100 };
    const item = { cartId: 1, productId: 1, quantity: 2 };
    Product.findByPk.mockResolvedValue(product);
    CartItem.findOne.mockResolvedValue(null);
    CartItem.create.mockResolvedValue(item);

    const result = await CartService.addItemToCart(1, 1, 2);

    expect(CartItem.findOne).toHaveBeenCalledWith({ where: { cartId: 1, productId: 1 } });
    expect(CartItem.create).toHaveBeenCalledWith({ cartId: 1, productId: 1, quantity: 2 });
    expect(result).toEqual(item);
  });

  test('permite una cantidad exactamente igual al inventario', async () => {
    Product.findByPk.mockResolvedValue({ id: 1, inventory: 10, price: 100 });
    CartItem.findOne.mockResolvedValue(null);
    CartItem.create.mockResolvedValue({ cartId: 1, productId: 1, quantity: 10 });

    await CartService.addItemToCart(1, 1, 10);

    expect(CartItem.create).toHaveBeenCalledWith({ cartId: 1, productId: 1, quantity: 10 });
  });

  test('rechaza una cantidad mayor que el inventario', async () => {
    Product.findByPk.mockResolvedValue({ id: 1, inventory: 10, price: 100 });

    await expect(CartService.addItemToCart(1, 1, 15)).rejects.toThrow('Not enough inventory available');
    expect(CartItem.create).not.toHaveBeenCalled();
  });

  test('rechaza la suma de un item existente que supera el inventario', async () => {
    const item = { cartId: 1, productId: 1, quantity: 8, save: jest.fn().mockResolvedValue() };
    Product.findByPk.mockResolvedValue({ id: 1, inventory: 10, price: 100 });
    CartItem.findOne.mockResolvedValue(item);

    await expect(CartService.addItemToCart(1, 1, 3)).rejects.toThrow('Not enough inventory available');
    expect(item.save).not.toHaveBeenCalled();
    expect(item.quantity).toBe(8);
  });

  test('rechaza un producto inexistente', async () => {
    Product.findByPk.mockResolvedValue(null);

    await expect(CartService.addItemToCart(1, 999, 2)).rejects.toThrow('Product not found');
    expect(CartItem.create).not.toHaveBeenCalled();
  });

  test('calcula totales y devuelve subtotal e impuesto por linea', async () => {
    Cart.findByPk.mockResolvedValue({ id: 1 });
    const item = {
      id: 1,
      cartId: 1,
      productId: 1,
      quantity: 2,
      Product: { price: 100, taxRate: 0.07 },
      toJSON: () => ({ id: 1, cartId: 1, productId: 1, quantity: 2 })
    };
    CartItem.findAll.mockResolvedValue([item]);

    const result = await CartService.getCartItems(1);

    expect(CartItem.findAll).toHaveBeenCalledWith({ where: { cartId: 1 }, include: Product });
    expect(result.items[0].itemSubtotal).toBe(200);
    expect(result.items[0].itemTax).toBeCloseTo(14, 2);
    expect(result.summary.subtotal).toBe(200);
    expect(result.summary.totalTax).toBeCloseTo(14, 2);
    expect(result.summary.total).toBeCloseTo(214, 2);
  });

  test('rechaza un id de carrito no numerico', async () => {
    await expect(CartService.getCartItems('abc')).rejects.toThrow('Cart ID should be a number');
    expect(Cart.findByPk).not.toHaveBeenCalled();
    expect(CartItem.findAll).not.toHaveBeenCalled();
  });

  test('actualiza la cantidad e incluye el producto en la busqueda', async () => {
    const item = {
      id: 1,
      quantity: 2,
      Product: { inventory: 10 },
      save: jest.fn().mockResolvedValue()
    };
    CartItem.findByPk.mockResolvedValue(item);

    const result = await CartService.updateCartItem(1, 5);

    expect(CartItem.findByPk).toHaveBeenCalledWith(1, { include: Product });
    expect(result.quantity).toBe(5);
    expect(item.save).toHaveBeenCalled();
  });

  test('rechaza la actualizacion de un item inexistente', async () => {
    CartItem.findByPk.mockResolvedValue(null);

    await expect(CartService.updateCartItem(999, 1)).rejects.toThrow('Item not found');
  });

  test('elimina un item existente', async () => {
    const item = { id: 1, quantity: 2, destroy: jest.fn().mockResolvedValue() };
    CartItem.findByPk.mockResolvedValue(item);

    await CartService.removeCartItem(1);

    expect(item.destroy).toHaveBeenCalled();
  });
});
