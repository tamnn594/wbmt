const { BadRequestError } = require('../core/error.response');
const { OK, Created } = require('../core/success.response');
const modelGifts = require('../models/gifts.model');

class GiftsController {
    // ---- Quản lý Thư viện Quà tặng (Master Data) ----
    
    // Lấy tất cả quà tặng trong thư viện
    async getAllGifts(req, res) {
        const gifts = await modelGifts.findAll();
        new OK({ message: 'Lấy thư viện quà tặng thành công', metadata: gifts }).send(res);
    }

    // Tạo quà tặng mới
    async createGift(req, res) {
        const { name, image, description, stock } = req.body;
        if (!name || !description) throw new BadRequestError('Tên và mô tả là bắt buộc');

        const gift = await modelGifts.create({
            name,
            image: image || null,
            description,
            stock: stock !== undefined ? parseInt(stock) : 0,
        });
        new Created({ message: 'Tạo quà tặng thành công', metadata: gift }).send(res);
    }

    // Cập nhật quà tặng
    async updateGift(req, res) {
        const { id, name, image, description, stock } = req.body;
        const gift = await modelGifts.findByPk(id);
        if (!gift) throw new BadRequestError('Không tìm thấy quà tặng');

        await gift.update({
            name,
            image,
            description,
            stock: stock !== undefined ? parseInt(stock) : gift.stock,
        });
        new OK({ message: 'Cập nhật quà tặng thành công', metadata: gift }).send(res);
    }

    // Xóa quà tặng
    async deleteGift(req, res) {
        const { id } = req.query;
        const gift = await modelGifts.findByPk(id);
        if (!gift) throw new BadRequestError('Không tìm thấy quà tặng');

        await gift.destroy(); // Lưu ý: khi xóa ở đây thì cascade delete ở bảng junction sẽ tự xóa mapping
        new OK({ message: 'Xóa quà tặng thành công' }).send(res);
    }
}

module.exports = new GiftsController();
