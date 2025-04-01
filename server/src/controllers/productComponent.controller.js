const { BadRequestError } = require('../core/error.response');
const { OK, Created } = require('../core/success.response');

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
}

module.exports = new controllerProductComponent();
