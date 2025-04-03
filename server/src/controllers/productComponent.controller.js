const { BadRequestError } = require('../core/error.response');
const { OK, Created } = require('../core/success.response');

const modelBuildPc = require('../models/buildPcCart.model');
const modelCart = require('../models/cart.model');
const productComponent = require('../models/productComponent.model');

class controllerProductComponent {
    async createProductComponent(req, res) {
        const { name, images, componentType, discount, price, stock } = req.body;

        const product = await productComponent.create({
            name,
            categoryId: 'fcfb91ec-34fc-4ee2-9a1e-08141f6c3f4c',
            images: images.join(','),
            componentType,
            discount,
            price,
            stock,
        });
        new Created({
            message: 'Create product component success',
            metadata: product,
        }).send(res);
    }

    async addToCartBuildPc(req, res) {
        const { id } = req.user;
        const { productId, quantity } = req.body;

        if (!id || !productId) {
            throw new BadRequestError('Missing required fields');
        }
        const product = await productComponent.findOne({ where: { id: productId } });
        if (!product) {
            throw new BadRequestError('Không tìm thấy sản phẩm');
        }

        const existingCartItem = await modelBuildPc.findOne({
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
            await modelBuildPc.create({
                userId: id,
                productId,
                quantity,
                totalPrice: totalAmount,
                componentType: product.componentType,
            });
        }

        new OK({ message: 'The product has been added to the cart' }).send(res);
    }

    async findProductComponent(req, res) {
        const { componentType } = req.query;
        const product = await productComponent.findAll({ where: { componentType } });
        new OK({ message: 'Get product component success', metadata: product }).send(res);
    }

    async getCartBuildPc(req, res) {
        const { id } = req.user;
        const cart = await modelBuildPc.findAll({
            where: { userId: id },
        });
        const data = await Promise.all(
            cart.map(async (item) => {
                const product = await productComponent.findOne({ where: { id: item.productId } });
                return {
                    id: item.id,
                    quantity: item.quantity,
                    totalPrice: item.totalPrice,
                    product: product,
                    componentType: item.componentType,
                };
            }),
        );
        new OK({ message: 'Lấy giỏ hàng mới', metadata: data }).send(res);
    }

    async deleteCartBuildPc(req, res) {
        const { id } = req.user;
        const { productId } = req.body;
        await modelBuildPc.destroy({ where: { userId: id, productId } });
        new OK({ message: 'Xóa sản phẩm khỏi giỏ hàng thành công' }).send(res);
    }

    async updateQuantityCartBuildPc(req, res) {
        const { id } = req.user;
        const { productId, quantity } = req.body;
        const totalPrice = quantity * (await productComponent.findOne({ where: { id: productId } })).price;
        await modelBuildPc.update({ quantity, totalPrice }, { where: { userId: id, productId } });
        new OK({ message: 'Cập nhật số lượng thành công' }).send(res);
    }

    async addToCart(req, res) {
        const { id } = req.user;
        const dataCart1 = await modelBuildPc.findAll({ where: { userId: id } });
        dataCart1.map((item) =>
            modelCart.create({
                userId: id,
                productId: item.productId,
                quantity: item.quantity,
                totalPrice: item.totalPrice,
            }),
        );
        await modelBuildPc.destroy({ where: { userId: id } });
        new OK({ message: 'The product has been added to the cart' }).send(res);
    }
}

module.exports = new controllerProductComponent();
