const { BadRequestError } = require('../core/error.response');
const { OK, Created } = require('../core/success.response');
const { Op } = require('sequelize');

const modelProducts = require('../models/products.model');
const modelProductAttributes = require('../models/productAttributes.model');
const modelCategory = require('../models/category.model');
const modelBuildPcCart = require('../models/buildPcCart.model');
const modelUserWatchProduct = require('../models/userWatchProduct.model');
const modelProductPreview = require('../models/productPreview');
const modelUser = require('../models/users.model');
const modelGifts = require('../models/gifts.model');

class controllerProducts {
    async createProduct(req, res) {
        const { name, productCode, price, description, images, category, stock, componentType, discount, attributes, warrantyMonths } = req.body;

        if (!name || !productCode || !price || !description || !images || !category || !stock || !componentType) {
            throw new BadRequestError('Bạn đang thiếu thông tin');
        }

        const product = await modelProducts.create({
            name,
            productCode,
            price,
            description,
            discount: discount || 0,
            images,
            categoryId: category,
            stock,
            componentType,
            warrantyMonths: warrantyMonths || 0,
        });

        // Lưu thuộc tính nếu có
        if (attributes && Array.isArray(attributes) && attributes.length > 0) {
            const attrData = attributes
                .filter((a) => a.key && a.value)
                .map((a) => ({ productId: product.id, key: a.key, value: a.value }));
            if (attrData.length > 0) {
                await modelProductAttributes.bulkCreate(attrData);
            }
        }

        const productWithAttrs = await modelProducts.findOne({
            where: { id: product.id },
            include: [{ model: modelProductAttributes, as: 'attributes' }],
        });

        new Created({
            message: 'Create product successfully',
            metadata: productWithAttrs,
        }).send(res);
    }

    async getProducts(req, res) {
        const products = await modelProducts.findAll({
            order: [['createdAt', 'DESC']],
            include: [
                { model: modelProductAttributes, as: 'attributes' },
                { model: modelGifts, as: 'gifts', through: { attributes: [] } },
            ],
        });
        new OK({
            message: 'Get products successfully',
            metadata: products,
        }).send(res);
    }

    async updateProduct(req, res) {
        const { name, productCode, price, description, discount, images, category, stock, componentType, attributes, id, warrantyMonths } = req.body;
        const product = await modelProducts.findOne({ where: { id } });

        if (!product) {
            throw new BadRequestError('Product not found');
        }

        await product.update({
            name,
            productCode,
            price,
            description,
            discount,
            images: images ?? product.images,
            categoryId: category,
            stock,
            componentType,
            warrantyMonths: warrantyMonths !== undefined ? warrantyMonths : product.warrantyMonths,
        });

        // Xóa attributes cũ và tạo lại
        await modelProductAttributes.destroy({ where: { productId: id } });
        if (attributes && Array.isArray(attributes) && attributes.length > 0) {
            const attrData = attributes
                .filter((a) => a.key && a.value)
                .map((a) => ({ productId: id, key: a.key, value: a.value }));
            if (attrData.length > 0) {
                await modelProductAttributes.bulkCreate(attrData);
            }
        }

        const updatedProduct = await modelProducts.findOne({
            where: { id },
            include: [{ model: modelProductAttributes, as: 'attributes' }],
        });

        new OK({
            message: 'Update product successfully',
            metadata: updatedProduct,
        }).send(res);

        // Phát sự kiện cập nhật tồn kho real-time
        const io = req.app.get('io');
        if (io && stock !== undefined) {
            io.emit('inventory_updated', { productId: id, newStock: stock });
        }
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
        const product = await modelProducts.findOne({
            where: { id },
            include: [
                { model: modelProductAttributes, as: 'attributes' },
                { model: modelGifts, as: 'gifts', through: { attributes: [] } },
            ],
        });
        if (!product) {
            throw new BadRequestError('Product not found');
        }
        const dataPreview = await modelProductPreview.findAll({ where: { productId: id } });
        const data = await Promise.all(
            dataPreview.map(async (item) => {
                const user = await modelUser.findOne({ where: { id: item.userId } });
                return {
                    ...item,
                    user: {
                        id: user.id,
                        name: user.fullName,
                    },
                };
            }),
        );
        new OK({
            message: 'Get product by id successfully',
            metadata: { product, dataPreview: data },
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

    async getProductByIdCategory(req, res) {
        const { id, search, minPrice, maxPrice, sort, productIds, brand, attrValue } = req.query;

        let whereClause = { categoryId: id };
        let order = [];
        let includeClause = [{ model: modelProductAttributes, as: 'attributes' }];

        switch (sort) {
            case 'price-asc': order.push(['price', 'ASC']); break;
            case 'price-desc': order.push(['price', 'DESC']); break;
            case 'discount': order.push(['discount', 'DESC']); break;
            default: order.push(['createdAt', 'DESC']);
        }

        if (search && search.trim() !== '') {
            whereClause[Op.or] = [
                { name: { [Op.like]: `%${search}%` } },
                { productCode: { [Op.like]: `%${search}%` } }
            ];
        }

        if (minPrice || maxPrice) {
            whereClause.price = {};
            if (minPrice) whereClause.price[Op.gte] = Number(minPrice);
            if (maxPrice) whereClause.price[Op.lte] = Number(maxPrice);
        }

        if (productIds) {
            whereClause.id = { [Op.in]: productIds.split(',') };
        }

        // Lọc theo hãng hoặc giá trị attribute
        const attrFilter = brand || attrValue;
        if (attrFilter && attrFilter.trim() !== '') {
            includeClause = [{
                model: modelProductAttributes,
                as: 'attributes',
                required: true,
                where: { value: { [Op.like]: `%${attrFilter}%` } },
            }];
        }

        let products = await modelProducts.findAll({
            where: whereClause,
            include: includeClause,
            order,
            distinct: true,
        });

        // Fetch lại full attributes sau khi filter join
        if (attrFilter) {
            const ids = products.map(p => p.id);
            products = ids.length > 0
                ? await modelProducts.findAll({
                    where: { ...whereClause, id: { [Op.in]: ids } },
                    include: [{ model: modelProductAttributes, as: 'attributes' }],
                    order,
                })
                : [];
        }

        if (sort === 'price-asc' || sort === 'price-desc') {
            products.sort((a, b) => {
                const priceA = a.price * (1 - a.discount / 100);
                const priceB = b.price * (1 - b.discount / 100);
                return sort === 'price-asc' ? priceA - priceB : priceB - priceA;
            });
        }

        new OK({
            message: 'Get product by id category successfully',
            metadata: products,
        }).send(res);
    }


    async getProductHotSale(req, res) {
        const products = await modelProducts.findAll({ where: { discount: { [Op.gt]: 20 } } });
        new OK({
            message: 'Get product hot sale successfully',
            metadata: products,
        }).send(res);
    }

    async getProductSearch(req, res) {
        const { search, minPrice, maxPrice, sort, productIds, brand, attrValue } = req.query;

        let whereClause = {};
        let order = [];
        let includeClause = [{ model: modelProductAttributes, as: 'attributes' }];

        // Xử lý sắp xếp
        switch (sort) {
            case 'price-asc':
                order.push(['price', 'ASC']);
                break;
            case 'price-desc':
                order.push(['price', 'DESC']);
                break;
            case 'discount':
                order.push(['discount', 'DESC']);
                break;
            default:
                order.push(['createdAt', 'DESC']);
        }

        if (search && search.trim() !== '') {
            whereClause[Op.or] = [
                { name: { [Op.like]: `%${search}%` } },
                { productCode: { [Op.like]: `%${search}%` } }
            ];
        }

        if (minPrice || maxPrice) {
            whereClause.price = {};
            if (minPrice) whereClause.price[Op.gte] = Number(minPrice);
            if (maxPrice) whereClause.price[Op.lte] = Number(maxPrice);
        }

        if (productIds) {
            whereClause.id = { [Op.in]: productIds.split(',') };
        }

        // Lọc theo hãng sản xuất (tìm trong value của bất kỳ attribute nào)
        if (brand && brand.trim() !== '') {
            includeClause = [{
                model: modelProductAttributes,
                as: 'attributes',
                required: true,
                where: { value: { [Op.like]: `%${brand}%` } },
            }];
        }

        // Lọc theo giá trị attribute cụ thể (VD: dung lượng 512GB)
        if (attrValue && attrValue.trim() !== '') {
            includeClause = [{
                model: modelProductAttributes,
                as: 'attributes',
                required: true,
                where: { value: { [Op.like]: `%${attrValue}%` } },
            }];
        }

        let products = await modelProducts.findAll({
            where: whereClause,
            include: includeClause,
            order,
            distinct: true,
        });

        // Nếu lọc brand/attrValue đã join required, vẫn cần trả đủ attributes
        if (brand || attrValue) {
            const ids = products.map(p => p.id);
            products = await modelProducts.findAll({
                where: { ...whereClause, id: { [Op.in]: ids } },
                include: [{ model: modelProductAttributes, as: 'attributes' }],
                order,
            });
        }

        if (sort === 'price-asc' || sort === 'price-desc') {
            products.sort((a, b) => {
                const priceA = a.price * (1 - a.discount / 100);
                const priceB = b.price * (1 - b.discount / 100);
                return sort === 'price-asc' ? priceA - priceB : priceB - priceA;
            });
        }

        new OK({
            message: 'Get product search successfully',
            metadata: products,
        }).send(res);
    }

    async getProductSearchByCategory(req, res) {
        const { category, search, minPrice, maxPrice, sort, productIds, componentType, brand, attrValue } = req.query;

        let whereClause = {};
        let order = [];
        let includeClause = [{ model: modelProductAttributes, as: 'attributes' }];

        if (category !== 'all') {
            whereClause.categoryId = category;
        }

        if (componentType) {
            whereClause.componentType = componentType;
        }

        switch (sort) {
            case 'price-asc':
                order.push(['price', 'ASC']);
                break;
            case 'price-desc':
                order.push(['price', 'DESC']);
                break;
            case 'discount':
                order.push(['discount', 'DESC']);
                break;
            default:
                order.push(['createdAt', 'DESC']);
        }

        if (search && search.trim() !== '') {
            whereClause[Op.or] = [
                { name: { [Op.like]: `%${search}%` } },
                { productCode: { [Op.like]: `%${search}%` } }
            ];
        }

        if (minPrice || maxPrice) {
            whereClause.price = {};
            if (minPrice) whereClause.price[Op.gte] = Number(minPrice);
            if (maxPrice) whereClause.price[Op.lte] = Number(maxPrice);
        }

        if (productIds) {
            whereClause.id = { [Op.in]: productIds.split(',') };
        }

        // Lọc theo hãng (tìm trong value của bất kỳ attribute)
        if (brand && brand.trim() !== '') {
            includeClause = [{
                model: modelProductAttributes,
                as: 'attributes',
                required: true,
                where: { value: { [Op.like]: `%${brand}%` } },
            }];
        }

        // Lọc theo giá trị attribute cụ thể
        if (attrValue && attrValue.trim() !== '') {
            includeClause = [{
                model: modelProductAttributes,
                as: 'attributes',
                required: true,
                where: { value: { [Op.like]: `%${attrValue}%` } },
            }];
        }

        let products = await modelProducts.findAll({
            where: whereClause,
            include: includeClause,
            order,
            distinct: true,
        });

        // Fetch full attributes after brand/attrValue filter
        if (brand || attrValue) {
            const ids = products.map(p => p.id);
            products = await modelProducts.findAll({
                where: { ...whereClause, id: { [Op.in]: ids } },
                include: [{ model: modelProductAttributes, as: 'attributes' }],
                order,
            });
        }

        if (sort === 'price-asc' || sort === 'price-desc') {
            products.sort((a, b) => {
                const priceA = a.price * (1 - a.discount / 100);
                const priceB = b.price * (1 - b.discount / 100);
                return sort === 'price-asc' ? priceA - priceB : priceB - priceA;
            });
        }

        new OK({
            message: 'Get product search by category successfully',
            metadata: products,
        }).send(res);
    }
}

module.exports = new controllerProducts();
