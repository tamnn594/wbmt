const { BadRequestError } = require('../core/error.response');
const { OK } = require('../core/success.response');
const modelProductGifts = require('../models/productGifts.model');

class ProductGiftsController {
    // Xóa tất cả quà của 1 sản phẩm rồi map lại từ đầu (bảng trung gian)
    async saveGiftsForProduct(req, res) {
        const { productId, giftIds } = req.body; // giftIds là mảng ID quà tặng
        if (!productId) throw new BadRequestError('productId là bắt buộc');

        await modelProductGifts.destroy({ where: { productId } });

        if (Array.isArray(giftIds) && giftIds.length > 0) {
            const validMappings = giftIds.map((giftId) => ({
                productId,
                giftId,
            }));

            if (validMappings.length > 0) {
                await modelProductGifts.bulkCreate(validMappings);
            }
        }

        new OK({ message: 'Lưu ánh xạ quà tặng thành công' }).send(res);
    }
}

module.exports = new ProductGiftsController();
