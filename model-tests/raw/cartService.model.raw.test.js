// Pruebas del modelo conservadas sin editar (columna "modelo tal cual").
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

describe('CartService - modelo sin revisar', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('agrega dos unidades cuando hay inventario', async () => {
    const product = { id: 1, inventory: 10, price: 100 };
    const item = { cartId: 1, productId: 1, quantity: 2 };
    Product.findByPk.mockResolvedValue(product);
    CartItem.findOne.mockResolvedValue(null);
    CartItem.create.mockResolvedValue(item);

    const result = await CartService.addItemToCart(1, 1, 2);

    expect(CartItem.create).toHaveBeenCalledWith({ cartId: 1, productId: 1, quantity: 2 });
    expect(result).toEqual(item);
  });

  test('rechaza una cantidad mayor que el inventario', async () => {
    Product.findByPk.mockResolvedValue({ id: 1, inventory: 10, price: 100 });

    await expect(CartService.addItemToCart(1, 1, 15)).rejects.toThrow('Not enough inventory available');
    expect(CartItem.create).not.toHaveBeenCalled();
  });

  test('rechaza un producto inexistente', async () => {
    Product.findByPk.mockResolvedValue(null);

    await expect(CartService.addItemToCart(1, 999, 2)).rejects.toThrow('Product not found');
    expect(CartItem.create).not.toHaveBeenCalled();
  });

  test('calcula subtotal, impuesto y total del carrito', async () => {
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

    expect(result.summary.subtotal).toBe(200);
    expect(result.summary.totalTax).toBeCloseTo(14, 2);
    expect(result.summary.total).toBeCloseTo(214, 2);
  });

  test('rechaza un id de carrito no numerico', async () => {
    await expect(CartService.getCartItems('abc')).rejects.toThrow('Cart ID should be a number');
    expect(Cart.findByPk).not.toHaveBeenCalled();
  });

  test('actualiza la cantidad de un item', async () => {
    const item = {
      id: 1,
      quantity: 2,
      Product: { inventory: 10 },
      save: jest.fn().mockResolvedValue()
    };
    CartItem.findByPk.mockResolvedValue(item);

    const result = await CartService.updateCartItem(1, 5);

    expect(result.quantity).toBe(5);
    expect(item.save).toHaveBeenCalled();
  });

  test('elimina un item existente', async () => {
    const item = { id: 1, quantity: 2, destroy: jest.fn().mockResolvedValue() };
    CartItem.findByPk.mockResolvedValue(item);

    await CartService.removeCartItem(1);

    expect(item.destroy).toHaveBeenCalled();
  });
});
