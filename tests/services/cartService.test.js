
 // Mock the models
jest.mock('../../models/cart', () => ({
  create: jest.fn(),
  findByPk: jest.fn()
}));

jest.mock('../../models/cartItem', () => ({
  findOne: jest.fn(),
  findAll: jest.fn(),
  create: jest.fn(),
  findByPk: jest.fn()
}));

jest.mock('../../models/product', () => ({
  findByPk: jest.fn()
}));

const CartService = require('../../services/cartService');
const Cart = require('../../models/cart');
const CartItem = require('../../models/cartItem');
const Product = require('../../models/product');

describe('CartService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createCart', () => {

    it('Caso #1: Crear carrito para usuario 15 - válida', async () => {
      //Preparamos un carrito de ejemplo
      const mockCart = { id: 1, userId: 15 };
      //Simulamos la creación del carrito
      Cart.create.mockResolvedValue(mockCart);
      //Ejecutamos la función
      const resultado = await CartService.createCart(15);
      //Oráculos
      //Verificamos que se usó el usuario correcto
      expect(Cart.create).toHaveBeenCalledWith({ userId: 15 });
      //Verificamos que se devolvió el carrito creado
      expect(resultado).toEqual(mockCart);
    });
  });

  describe('addItemToCart', () => {

    it('Caso #2: Agregar 2 unidades con inventario de 10 - válida', async () => {
      //Preparamos un producto con 10 unidades disponibles
      const mockProduct = { id: 1, inventory: 10, price: 100 };
      //Preparamos el producto que se agregará al carrito
      const mockCartItem = { cartId: 1, productId: 1, quantity: 2 };
      //Simulamos que el producto existe
      Product.findByPk.mockResolvedValue(mockProduct);
      //Simulamos que el producto todavía no está en el carrito
      CartItem.findOne.mockResolvedValue(null);
      //Simulamos que se agregó el producto al carrito
      CartItem.create.mockResolvedValue(mockCartItem);
      //Agregamos 2 unidades del producto al carrito
      const resultado = await CartService.addItemToCart(1, 1, 2);
      //Oráculos
      //Verificamos que se buscó el producto correcto
      expect(Product.findByPk).toHaveBeenCalledWith(1);
      //Verificamos que se agregaron las 2 unidades
      expect(CartItem.create).toHaveBeenCalledWith({
        cartId: 1,
        productId: 1,
        quantity: 2
      });
      //Verificamos que se devolvió el producto agregado
      expect(resultado).toEqual(mockCartItem);
    });

    it('Caso #3: Rechazar 15 unidades con inventario de 10 - inválida', async () => {
      //Preparamos un producto con 10 unidades disponibles
      const mockProduct = { id: 1, inventory: 10, price: 100 };
      //Simulamos que el producto existe
      Product.findByPk.mockResolvedValue(mockProduct);
      //Intentamos agregar 15 unidades al carrito
      const resultado = CartService.addItemToCart(1, 1, 15);
      //Oráculos
      //Verificamos que se muestra el error por falta de inventario
      await expect(resultado).rejects.toThrow('Not enough inventory available');
      //Verificamos que no se agregó el producto al carrito
      expect(CartItem.create).not.toHaveBeenCalled();
    });

    it('Caso #4: Rechazar producto inexistente 999 - inválida', async () => {
      //Simulamos que el producto no existe
      Product.findByPk.mockResolvedValue(null);
      //Intentamos agregar el producto 999 al carrito
      const resultado = CartService.addItemToCart(1, 999, 2);
      //Oráculos
      //Verificamos que se muestra el error esperado
      await expect(resultado).rejects.toThrow('Product not found');
      //Verificamos que no se agregó ningún producto
      expect(CartItem.create).not.toHaveBeenCalled();
    });

    it('Caso #13: Agregar unidades a un producto existente en el carrito - válida', async () => {
      //Preparamos un producto con 10 unidades disponibles
      const mockProduct = { id: 1, inventory: 10, price: 100 };

      //Preparamos un artículo que ya tiene 2 unidades
      const mockItem = {
        cartId: 1,
        productId: 1,
        quantity: 2,
        save: jest.fn().mockResolvedValue()
      };

      //Simulamos que el producto existe
      Product.findByPk.mockResolvedValue(mockProduct);

      //Simulamos que el producto ya está en el carrito
      CartItem.findOne.mockResolvedValue(mockItem);

      //Agregamos 3 unidades más
      const resultado = await CartService.addItemToCart(1, 1, 3);

      //Oráculos
      //Verificamos que la cantidad aumentó de 2 a 5
      expect(resultado.quantity).toBe(5);

      //Verificamos que se guardó el cambio
      expect(mockItem.save).toHaveBeenCalled();

      //Verificamos que no se creó otro artículo
      expect(CartItem.create).not.toHaveBeenCalled();
    });

    it('Caso #20: Rechazar suma que supera inventario en item existente - inválida', async () => {
      //El carrito ya tiene 8 unidades y solo quedan 10 en inventario
      const mockProduct = { id: 1, inventory: 10, price: 100 };
      const mockItem = {
        cartId: 1,
        productId: 1,
        quantity: 8,
        save: jest.fn().mockResolvedValue()
      };

      Product.findByPk.mockResolvedValue(mockProduct);
      CartItem.findOne.mockResolvedValue(mockItem);

      //Intentamos agregar 3 unidades mas: la suma seria 13
      const resultado = CartService.addItemToCart(1, 1, 3);

      //Oraculo: se rechaza y no se guarda una cantidad sobre el inventario
      await expect(resultado).rejects.toThrow('Not enough inventory available');
      expect(mockItem.save).not.toHaveBeenCalled();
      expect(mockItem.quantity).toBe(8);
    });


  });

  describe('getCartItems', () => {

    it('Caso #5: Calcular subtotal e impuesto del carrito - válida', async () => {
      //Preparamos un carrito de ejemplo
      Cart.findByPk.mockResolvedValue({ id: 1 });
      //Preparamos un producto con precio de 100 e impuesto del 7%
      const mockItem = {
        id: 1,
        cartId: 1,
        productId: 1,
        quantity: 2,
        Product: { price: 100, taxRate: 0.07 },
        toJSON: () => ({
          id: 1,
          cartId: 1,
          productId: 1,
          quantity: 2
        })
      };
      //Simulamos que el carrito contiene ese producto
      CartItem.findAll.mockResolvedValue([mockItem]);
      //Consultamos los productos del carrito
      const resultado = await CartService.getCartItems(1);
      //Oráculos
      //Verificamos el subtotal
      expect(resultado.summary.subtotal).toBe(200);
      //Verificamos el impuesto
      expect(resultado.summary.totalTax).toBeCloseTo(14, 2);
      //Verificamos el total
      expect(resultado.summary.total).toBeCloseTo(214, 2);
      //Verificamos que el carrito contiene un producto
      expect(resultado.items).toHaveLength(1);

      //Verificamos que se consultaron solo los items del carrito pedido
      expect(CartItem.findAll).toHaveBeenCalledWith({
        where: { cartId: 1 },
        include: Product
      });
    });

    
    it('Caso #19: Rechazar consulta con ID de carrito no numérico - inválida', async () => {
      //Intentamos consultar un carrito con un ID incorrecto
      const resultado = CartService.getCartItems('abc');

      //Oráculos
      //Verificamos que se muestra el error esperado
      await expect(resultado).rejects.toThrow('Cart ID should be a number');

      //Verificamos que no se buscó ningún carrito
      expect(Cart.findByPk).not.toHaveBeenCalled();

      //Verificamos que no se consultaron artículos
      expect(CartItem.findAll).not.toHaveBeenCalled();
    });

  });

  describe('updateCartItem', () => {

    it('Caso #6: Actualizar cantidad de 2 a 5 con inventario suficiente - válida', async () => {
      //Preparamos un producto del carrito con 2 unidades
      const mockItem = {
        id: 1,
        quantity: 2,
        Product: { inventory: 10 },
        save: jest.fn().mockResolvedValue()
      };
      //Simulamos que encontramos el producto en el carrito
      CartItem.findByPk.mockResolvedValue(mockItem);
      //Cambiamos la cantidad de 2 a 5
      const resultado = await CartService.updateCartItem(1, 5);
      //Oráculos
      //Verificamos que la cantidad cambió a 5
      expect(resultado.quantity).toBe(5);
      //Verificamos que se guardó el cambio
      expect(mockItem.save).toHaveBeenCalled();
    });

    it('Caso #14: Rechazar actualización de 15 unidades con inventario de 10 - inválida', async () => {
      //Preparamos un artículo con 10 unidades disponibles
      const mockItem = {
        id: 1,
        quantity: 2,
        Product: { inventory: 10 },
        save: jest.fn().mockResolvedValue()
      };

      //Simulamos que encontramos el artículo
      CartItem.findByPk.mockResolvedValue(mockItem);

      //Intentamos actualizar la cantidad a 15
      const resultado = CartService.updateCartItem(1, 15);

      //Oráculos
      //Verificamos que se muestra el error esperado
      await expect(resultado).rejects.toThrow('Not enough inventory available');

      //Verificamos que la cantidad no cambió
      expect(mockItem.quantity).toBe(2);

      //Verificamos que no se guardó el cambio
      expect(mockItem.save).not.toHaveBeenCalled();
    });

    it('Caso #21: Rechazar actualización de item inexistente - inválida', async () => {
      //Simulamos que el item 999 no existe
      CartItem.findByPk.mockResolvedValue(null);

      //Intentamos actualizarlo
      const resultado = CartService.updateCartItem(999, 1);

      //Oráculo: el error esperado es el del servicio, no un TypeError
      await expect(resultado).rejects.toThrow('Item not found');
    });

  });

  describe('removeCartItem', () => {

    it('Caso #7: Eliminar artículo existente del carrito - válida', async () => {
      //Preparamos un producto del carrito
      const mockItem = {
        id: 1,
        quantity: 2,
        destroy: jest.fn().mockResolvedValue()
      };
      //Simulamos que encontramos el producto
      CartItem.findByPk.mockResolvedValue(mockItem);
      //Eliminamos el producto del carrito
      await CartService.removeCartItem(1);
      //Oráculos
      //Verificamos que se buscó el producto correcto
      expect(CartItem.findByPk).toHaveBeenCalledWith(1);
      //Verificamos que se ejecutó la eliminación
      expect(mockItem.destroy).toHaveBeenCalled();
    });
  });

});
