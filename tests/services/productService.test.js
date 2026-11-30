
// Mock the models before requiring the service
jest.mock('../../models/product', () => ({
    findAll: jest.fn(),
    findByPk: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    destroy: jest.fn(),
    belongsTo: jest.fn()  // Mock the association method
  }));

  jest.mock('../../models/category', () => ({
    findAll: jest.fn(),
    findByPk: jest.fn(),
    create: jest.fn()
  }));

  // Now require the service after the mocks are set up
  const ProductService = require('../../services/productService');
  const Product = require('../../models/product');
  const Category = require('../../models/category');
  const { Op } = require('sequelize');

describe('ProductService', () => {
    // Clear all mocks before each test
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('getProductById', () => {
        it('Caso #8: Buscar producto existente con ID 1 - válida', async () => {
            //Preparamos un producto de ejemplo
            const mockProduct = { id: 1, name: 'Laptop', price: 500 };

            //Simulamos que encontramos el producto
            Product.findByPk.mockResolvedValue(mockProduct);

            //Buscamos el producto con ID 1
            const resultado = await ProductService.getProductById(1);

            //Oráculos
            //Verificamos que se buscó el producto correcto
            expect(Product.findByPk).toHaveBeenCalledWith(1);
            expect(resultado).toEqual(mockProduct);
        });

        it('Caso #9: Buscar producto inexistente con ID 999 - inválida', async () => {
            //Simulamos que el producto no existe
            Product.findByPk.mockResolvedValue(null);

            //Buscamos el producto con ID 999
            const resultado = await ProductService.getProductById(999);

            //Oráculos
            //Verificamos que se buscó el ID correcto
            expect(Product.findByPk).toHaveBeenCalledWith(999);
            expect(resultado).toBeNull();
        });
    });

    describe('createProduct', () => {
        it('Caso #10: Crear producto con categoría existente - válida', async () => {
            //Preparamos una categoría existente
            const mockCategory = { id: 1, name: 'Tecnología' };

            //Preparamos un producto nuevo
            const nuevoProducto = {
                name: 'Mouse',
                price: 25,
                inventory: 10,
                categoryId: 1
            };

            //Simulamos que encontramos la categoría
            Category.findByPk.mockResolvedValue(mockCategory);

            //Simulamos que se creó el producto
            Product.create.mockResolvedValue({ id: 2, ...nuevoProducto });

            //Creamos el producto
            const resultado = await ProductService.createProduct(nuevoProducto);

            //Oráculos
            //Verificamos que se buscó la categoría correcta
            expect(Category.findByPk).toHaveBeenCalledWith(1);
            expect(Product.create).toHaveBeenCalledWith(nuevoProducto);
            expect(resultado).toEqual({ id: 2, ...nuevoProducto });
        });

        it('Caso #11: Rechazar producto con categoría inexistente 999 - inválida', async () => {
            //Preparamos un producto con categoría inexistente
            const nuevoProducto = {
                name: 'Teclado',
                price: 40,
                inventory: 5,
                categoryId: 999
            };

            //Simulamos que la categoría no existe
            Category.findByPk.mockResolvedValue(null);

            //Intentamos crear el producto
            const resultado = ProductService.createProduct(nuevoProducto);

            //Oráculos
            //Verificamos que se muestra el error esperado
            await expect(resultado).rejects.toThrow(
                'Category with id 999 does not exist'
            );
            expect(Product.create).not.toHaveBeenCalled();
        });
    });

    describe('getProductsByCategories', () => {
        it('Caso #12: Rechazar consulta sin categorías - inválida', async () => {
            //Intentamos consultar sin indicar categorías
            const resultado = ProductService.getProductsByCategories('');

            //Oráculos
            //Verificamos que se muestra el error esperado
            await expect(resultado).rejects.toThrow(
                'Categories parameter is required'
            );
            expect(Product.findAll).not.toHaveBeenCalled();
        });

        it('Caso #18: Consultar varias categorías con filtros - válida', async () => {
            //Preparamos productos de dos categorías
            const productos = [
                { id: 1, name: 'Laptop', categoryId: 1 },
                { id: 2, name: 'Escritorio', categoryId: 2 }
            ];

            //Simulamos que encontramos los productos
            Product.findAll.mockResolvedValue(productos);

            //Consultamos categorías 1 y 2 con filtros
            const resultado = await ProductService.getProductsByCategories(
                '1,2',
                { sort: 'price,DESC', limit: '5', offset: '0' }
            );

            //Oráculos
            //Verificamos las categorías, el orden y la paginación
            expect(Product.findAll).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: {
                        categoryId: {
                            [Op.in]: [1, 2]
                        }
                    },
                    include: Category,
                    order: [['price', 'DESC']],
                    limit: 5,
                    offset: 0
                })
            );

            //Verificamos los productos encontrados
            expect(resultado).toEqual(productos);
        });
    });

    describe('updateProduct', () => {
        it('Caso #15: Rechazar actualización con categoría inexistente - inválida', async () => {
            //Preparamos una categoría que no existe
            const cambios = { categoryId: 999 };

            //Simulamos que la categoría no existe
            Category.findByPk.mockResolvedValue(null);

            //Intentamos actualizar el producto
            const resultado = ProductService.updateProduct(1, cambios);

            //Oráculos
            //Verificamos que se muestra el error esperado
            await expect(resultado).rejects.toThrow(
                'Category with id 999 does not exist'
            );

            //Verificamos que no se actualizó el producto
            expect(Product.update).not.toHaveBeenCalled();
        });


        it('Caso #16: Actualizar precio sin cambiar categoría - válida', async () => {
            //Preparamos el cambio de precio del producto
            const cambios = { price: 600 };

            //Simulamos que se actualizó un producto
            Product.update.mockResolvedValue([1]);

            //Actualizamos el precio del producto 1
            const resultado = await ProductService.updateProduct(1, cambios);

            //Oráculos
            //Verificamos que no se buscó una categoría
            expect(Category.findByPk).not.toHaveBeenCalled();

            //Verificamos que se actualizó el precio
            expect(Product.update).toHaveBeenCalledWith(
                { price: 600 },
                { where: { id: 1 } }
            );

            //Verificamos que se actualizó un producto
            expect(resultado).toEqual([1]);
        });

    });

    describe('getProductsByCategory', () => {
        it('Caso #17: Consultar productos con ordenamiento y paginación - válida', async () => {
            //Preparamos los productos de la categoría 1
            const productos = [
                { id: 1, name: 'Laptop', price: 500, categoryId: 1 },
                { id: 2, name: 'Mouse', price: 25, categoryId: 1 }
            ];

            //Simulamos que encontramos los productos
            Product.findAll.mockResolvedValue(productos);

            //Consultamos productos con orden y paginación
            const resultado = await ProductService.getProductsByCategory(
                1,
                { sort: 'price,DESC', limit: '5', offset: '2' }
            );

            //Oráculos
            //Verificamos que se aplicaron los filtros
            expect(Product.findAll).toHaveBeenCalledWith({
                where: { categoryId: 1 },
                include: Category,
                order: [['price', 'DESC']],
                limit: 5,
                offset: 2
            });

            //Verificamos los productos encontrados
            expect(resultado).toEqual(productos);
        });
    });
});
