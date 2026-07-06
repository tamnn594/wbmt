const { BadRequestError } = require('../core/error.response');
const { OK, Created } = require('../core/success.response');

const modelWarranty = require('../models/warranty.model');
const modelProducts = require('../models/products.model');
const modelPayments = require('../models/payments.model');
const modelUsers = require('../models/users.model');

const REASON_LABELS = {
    hardware_error: 'Lỗi phần cứng',
    screen_error: 'Lỗi màn hình',
    battery_error: 'Lỗi pin/nguồn',
    performance_issue: 'Hiệu năng kém',
    other: 'Khác',
};

class WarrantyController {
    // User gửi yêu cầu bảo hành (chỉ khi đã có bản ghi active)
    async createWarranty(req, res) {
        const { id: userId } = req.user;
        const { warrantyId, reason, description, images } = req.body;

        if (!warrantyId || !reason || !description) {
            throw new BadRequestError('Thiếu thông tin bảo hành');
        }

        // Tìm bản ghi bảo hành active
        const activeWarranty = await modelWarranty.findOne({
            where: { id: warrantyId, userId, status: 'active' },
        });
        if (!activeWarranty) {
            throw new BadRequestError('Không tìm thấy bảo hành hợp lệ hoặc bảo hành không ở trạng thái active');
        }

        // Kiểm tra còn hạn không
        if (new Date() > new Date(activeWarranty.warrantyExpiredAt)) {
            throw new BadRequestError(
                `Sản phẩm đã hết hạn bảo hành (hết hạn: ${new Date(activeWarranty.warrantyExpiredAt).toLocaleDateString('vi-VN')})`,
            );
        }

        // Cập nhật bản ghi active thành yêu cầu bảo hành
        await activeWarranty.update({
            reason,
            description,
            images: images || activeWarranty.images,
            status: 'pending',
        });

        new Created({
            message: 'Gửi yêu cầu bảo hành thành công',
            metadata: activeWarranty,
        }).send(res);
    }

    // User xem danh sách yêu cầu bảo hành của mình
    async getUserWarranties(req, res) {
        const { id: userId } = req.user;

        const warranties = await modelWarranty.findAll({
            where: { userId },
            order: [['createdAt', 'DESC']],
        });

        const data = await Promise.all(
            warranties.map(async (item) => {
                const product = await modelProducts.findByPk(item.productId);
                return {
                    ...item.get({ plain: true }),
                    product: product
                        ? {
                              id: product.id,
                              name: product.name,
                              images: product.images,
                              warrantyMonths: product.warrantyMonths,
                          }
                        : null,
                    reasonLabel: REASON_LABELS[item.reason] || item.reason,
                };
            }),
        );

        new OK({ message: 'Lấy danh sách bảo hành thành công', metadata: data }).send(res);
    }

    // Admin xem toàn bộ yêu cầu bảo hành
    async getAllWarranties(req, res) {
        const warranties = await modelWarranty.findAll({
            order: [['createdAt', 'DESC']],
        });

        const data = await Promise.all(
            warranties.map(async (item) => {
                const [product, user] = await Promise.all([
                    modelProducts.findByPk(item.productId),
                    modelUsers.findByPk(item.userId),
                ]);
                return {
                    ...item.get({ plain: true }),
                    product: product
                        ? { id: product.id, name: product.name, images: product.images }
                        : null,
                    user: user
                        ? { id: user.id, fullName: user.fullName, email: user.email, phone: user.phone }
                        : null,
                    reasonLabel: REASON_LABELS[item.reason] || item.reason,
                };
            }),
        );

        new OK({ message: 'Lấy toàn bộ danh sách bảo hành thành công', metadata: data }).send(res);
    }

    // Admin cập nhật trạng thái yêu cầu bảo hành
    // Admin cập nhật trạng thái yêu cầu bảo hành
    async updateWarrantyStatus(req, res) {
        const { id, status, adminNote } = req.body;

        const validStatuses = ['active', 'pending', 'processing', 'resolved', 'rejected'];
        if (!validStatuses.includes(status)) {
            throw new BadRequestError('Trạng thái không hợp lệ');
        }

        const item = await modelWarranty.findByPk(id);
        if (!item) {
            throw new BadRequestError('Không tìm thấy yêu cầu bảo hành');
        }

        const updateData = {
            status,
            adminNote: adminNote || item.adminNote,
        };

        // Khi admin chọn "Đã giải quyết" → tự tính dự kiến hoàn thành = now + 14 ngày
        if (status === 'resolved') {
            const estimatedCompletedAt = new Date();
            estimatedCompletedAt.setDate(estimatedCompletedAt.getDate() + 14);
            updateData.estimatedCompletedAt = estimatedCompletedAt;
        }

        // Nếu đổi sang trạng thái khác sau khi đã resolved → xóa ngày dự kiến
        if (status !== 'resolved' && item.status === 'resolved') {
            updateData.estimatedCompletedAt = null;
        }

        await item.update(updateData);

        // [TÍNH NĂNG MỚI]: Nếu hoàn tất bảo hành -> Đóng băng lịch sử, sinh ra thẻ active mới cho lần bảo hành sau
        if (status === 'resolved' || status === 'rejected') {
            const isExpired = new Date() > new Date(item.warrantyExpiredAt);
            if (!isExpired) {
                await modelWarranty.create({
                    userId: item.userId,
                    productId: item.productId,
                    paymentId: item.paymentId,
                    status: 'active', // Trở về ban đầu
                    purchasedAt: item.purchasedAt,
                    warrantyExpiredAt: item.warrantyExpiredAt,
                    // reason, description, images sẽ bị bỏ trống để thành hàng mới
                });
            }
        }

        new OK({ message: 'Cập nhật trạng thái bảo hành thành công', metadata: item }).send(res);
    }
}

module.exports = new WarrantyController();
