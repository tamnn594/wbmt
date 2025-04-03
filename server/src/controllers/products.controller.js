const { BadRequestError } = require('../core/error.response');
const { OK, Created } = require('../core/success.response');

const modelProducts = require('../models/products.model');
const modelCategory = require('../models/category.model');
const modelBuildPcCart = require('../models/buildPcCart.model');
const modelUserWatchProduct = require('../models/userWatchProduct.model');

class controllerProducts {
    async createProduct(req, res) {
        const {
            name,
            price,
            description,
            discount,
            images,
            category,
            stock,
            cpu,
            main,
            ram,
            storage,
            gpu,
            power,
            caseComputer,
            coolers,
            componentType,
        } = req.body;

        if (!name || !price || !description || !discount || !images || !category || !stock || !componentType) {
            throw new BadRequestError('Bạn đang thiếu thông tin');
        }
        if (componentType === 'pc') {
            const product = await modelProducts.create({
                name,
                price,
                description,
                discount,
                images,
                categoryId: category,
                stock,
                cpu,
                main,
                ram,
                storage,
                gpu,
                power,
                caseComputer,
                coolers,
                componentType,
            });

            new Created({
                message: 'Create product successfully',
                metadata: product,
            }).send(res);
        }
        if (componentType !== 'pc') {
            const product = await modelProducts.create({
                name,
                price,
                description,
                images,
                categoryId: category,
                stock,
                componentType,
                discount,
            });

            new Created({
                message: 'Create product successfully',
                metadata: product,
            }).send(res);
        }
    }

    async getProducts(req, res) {
        const products = await modelProducts.findAll();
        new OK({
            message: 'Get products successfully',
            metadata: products,
        }).send(res);
    }

    async updateProduct(req, res) {
        const {
            name,
            price,
            description,
            discount,
            images,
            category,
            stock,
            cpu,
            main,
            ram,
            storage,
            gpu,
            power,
            caseComputer,
            coolers,
            id,
        } = req.body;
        const product = await modelProducts.findByPk(id);
        if (!product) {
            throw new BadRequestError('Product not found');
        }

        await product.update({
            name,
            price,
            description,
            discount,
            images: images ? images : product.images,
            categoryId: category,
            stock,
            cpu,
            main,
            ram,
            storage,
            gpu,
            power,
            caseComputer,
            coolers,
        });

        new OK({
            message: 'Update product successfully',
            metadata: product,
        }).send(res);
    }

    async deleteProduct(req, res) {
        const { id } = req.query;
        const product = await modelProducts.findByPk(id);
        if (!product) {
            throw new BadRequestError('Product not found');
        }
        await product.destroy();
        new OK({
            message: 'Delete product successfully',
            metadata: product,
        }).send(res);
    }

    async getProductsByCategories(req, res) {
        // Lấy tất cả categories
        const categories = await modelCategory.findAll();

        // Tạo một object để lưu kết quả
        const result = await Promise.all(
            categories.map(async (category) => {
                const products = await modelProducts.findAll({
                    where: {
                        categoryId: category.id,
                    },
                });

                return {
                    category: {
                        id: category.id,
                        name: category.name,
                    },
                    products: products,
                };
            }),
        );

        new OK({
            message: 'Get all products grouped by categories successfully',
            metadata: result,
        }).send(res);
    }

    async getProductById(req, res) {
        const { id } = req.query;
        const product = await modelProducts.findOne({ where: { id } });

        if (!product) {
            throw new BadRequestError('Product not found');
        }
        new OK({
            message: 'Get product by id successfully',
            metadata: product,
        }).send(res);
    }

    async getProductByComponentType(req, res) {
        const { componentType } = req.query;
        const product = await modelProducts.findAll({ where: { componentType } });

        if (!product) {
            throw new BadRequestError('Product not found');
        }
        new OK({
            message: 'Get product by component type successfully',
            metadata: product,
        }).send(res);
    }

    async buildPcCart(req, res) {
        const { id } = req.user;
        const { productId, quantity } = req.body;

        if (!id || !productId) {
            throw new BadRequestError('Missing required fields');
        }
        const product = await modelProducts.findOne({ where: { id: productId } });
        if (!product) {
            throw new BadRequestError('Không tìm thấy sản phẩm');
        }

        const existingCartItem = await modelBuildPcCart.findOne({
            where: { userId: id, productId },
        });

        // Tính toán số lượng mới
        const newQuantity = existingCartItem ? existingCartItem.quantity + quantity : quantity;

        if (product.stock < newQuantity) {
            throw new BadRequestError('Số lượng trong kho không đủ');
        }
        const totalAmount = product.price * quantity;
        if (existingCartItem) {
            // Tính toán tổng giá
            const totalAmount = existingCartItem.price * newQuantity;
            await existingCartItem.update({ quantity: newQuantity, totalPrice: totalAmount });
        } else {
            await modelBuildPcCart.create({
                userId: id,
                productId,
                quantity,
                totalPrice: totalAmount,
                componentType: product.componentType,
            });
        }

        new OK({ message: 'The product has been added to the cart' }).send(res);
    }

    async getBuildPcCart(req, res) {
        const { id } = req.user;
        const buildPcCart = await modelBuildPcCart.findAll({ where: { userId: id } });
        const data = await Promise.all(
            buildPcCart.map(async (item) => {
                const product = await modelProducts.findOne({ where: { id: item.productId } });
                return {
                    id: item.id,
                    quantity: item.quantity,
                    totalPrice: item.totalPrice,
                    product: product,
                    componentType: item.componentType,
                    images: product.images,
                };
            }),
        );
        new OK({
            message: 'Get build pc cart successfully',
            metadata: data,
        }).send(res);
    }

    async updateQuantityCartBuildPc(req, res) {
        const { id } = req.user;
        const { productId, quantity } = req.body;
        const totalPrice = quantity * (await modelProducts.findOne({ where: { id: productId } })).price;
        await modelBuildPcCart.update({ quantity, totalPrice }, { where: { userId: id, productId } });
        new OK({ message: 'Cập nhật số lượng thành công' }).send(res);
    }

    async deleteCartBuildPc(req, res) {
        const { id } = req.user;
        const { productId } = req.body;
        await modelBuildPcCart.destroy({ where: { userId: id, productId } });
        new OK({ message: 'Xóa sản phẩm trong gio hàng' }).send(res);
    }

    async createProductWatch(req, res) {
        const { id } = req.user;
        const { productId } = req.body;

        const findProduct = await modelUserWatchProduct.findOne({ where: { userId: id, productId } });
        if (findProduct) {
            throw new BadRequestError('Product already exists in watch list');
        }

        const data = await modelUserWatchProduct.create({ userId: id, productId });

        new OK({
            message: 'Create product watch successfully',
            metadata: data,
        }).send(res);
    }

    async getProductWatch(req, res) {
        const { id } = req.user;
        const products = await modelUserWatchProduct.findAll({ where: { userId: id } });
        const data = await Promise.all(
            products.map(async (item) => {
                const product = await modelProducts.findOne({ where: { id: item.productId } });
                return product;
            }),
        );
        new OK({
            message: 'Get product watch successfully',
            metadata: data,
        }).send(res);
    }
}

module.exports = new controllerProducts();
