const { BadRequestError } = require('../core/error.response');
const { OK, Created } = require('../core/success.response');

const modelProducts = require('../models/products.model');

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
        } = req.body;

        if (
            !name ||
            !price ||
            !description ||
            !discount ||
            !images ||
            !category ||
            !stock ||
            !cpu ||
            !main ||
            !ram ||
            !storage ||
            !gpu ||
            !power ||
            !caseComputer ||
            !coolers
        ) {
            throw new BadRequestError('Bạn đang thiếu thông tin');
        }

        const product = await modelProducts.create({
            name,
            price,
            description,
            discount,
            images: images.join(','),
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

        new Created({
            message: 'Create product successfully',
            metadata: product,
        }).send(res);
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
}

module.exports = new controllerProducts();
