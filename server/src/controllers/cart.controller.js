const modelCart = require('../models/cart.model');

const modelProduct = require('../models/products.model');
const modelProductComponent = require('../models/productComponent.model');

const { BadRequestError } = require('../core/error.response');
const { Created, OK } = require('../core/success.response');

class controllerCart {
    async addToCart(req, res) {
        const { id } = req.user;
        const { productId, quantity } = req.body;

        if (!id || !productId) {
            throw new BadRequestError('Missing required fields');
        }

        let product = await modelProduct.findOne({ where: { id: productId } });
        let isComponent = false;

        if (!product) {
            product = await modelProductComponent.findOne({ where: { id: productId } });
            isComponent = true;
        }

        if (!product) {
            throw new BadRequestError('Không tìm thấy sản phẩm');
        }

        if (product.stock < quantity) {
            throw new BadRequestError('Số lượng trong kho không đủ');
        }

        let totalPrice = 0;
        if (!isComponent) {
            if (product.discount > 0) {
                totalPrice = product.price * (1 - product.discount / 100) * quantity;
            } else {
                totalPrice = product.price * quantity;
            }
        } else {
            totalPrice = product.price * quantity;
        }

        const cart = await modelCart.create({ userId: id, productId, quantity, totalPrice });
        new Created({ message: 'Add to cart successfully', metadata: cart }).send(res);
    }

    async getCart(req, res) {
        const { id } = req.user;
        const cart = await modelCart.findAll({
            where: { userId: id },
        });

        const data = await Promise.all(
            cart.map(async (item) => {
                const product = await modelProduct.findOne({
                    where: { id: item.productId },
                });

                const finalPrice = product.discount > 0 ? product.price * (1 - product.discount / 100) : product.price;

                return {
                    id: item.id,
                    quantity: item.quantity,
                    totalPrice: item.totalPrice,
                    product: {
                        ...product.dataValues,
                        price: finalPrice,
                    },
                };
            }),
        );

        new OK({ message: 'Lấy giỏ hàng thành công', metadata: data }).send(res);
    }

    async deleteCart(req, res) {
        const { id } = req.user;
        const { cartId } = req.body;

        if (!id || !cartId) {
            throw new BadRequestError('Missing required fields');
        }

        await modelCart.destroy({ where: { id: cartId } });

        new OK({ message: 'Xoá sản phẩm thành công' }).send(res);
    }
}

module.exports = new controllerCart();
