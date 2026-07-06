const { DataTypes } = require('sequelize');
const { connect } = require('../config/index');

const warranty = connect.define(
    'warranties',
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        userId: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        productId: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        paymentId: {
            type: DataTypes.STRING,
            allowNull: false,
            comment: 'Mã đơn hàng (idPayment)',
        },
        reason: {
            type: DataTypes.ENUM(
                'hardware_error',
                'screen_error',
                'battery_error',
                'performance_issue',
                'other',
            ),
            allowNull: true, // null khi tự tạo lúc giao hàng
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true, // null khi tự tạo lúc giao hàng
        },
        images: {
            type: DataTypes.TEXT,
            allowNull: true,
            comment: 'Nhiều ảnh, join bằng dấu phẩy',
        },
        status: {
            type: DataTypes.ENUM('active', 'pending', 'processing', 'resolved', 'rejected'),
            allowNull: false,
            defaultValue: 'active',
            comment: 'active = đang bảo hành; pending/processing/resolved/rejected = yêu cầu sửa chữa',
        },
        adminNote: {
            type: DataTypes.TEXT,
            allowNull: true,
            comment: 'Ghi chú xử lý từ admin',
        },
        purchasedAt: {
            type: DataTypes.DATE,
            allowNull: false,
            comment: 'Ngày mua hàng lấy từ payment.createdAt',
        },
        warrantyExpiredAt: {
            type: DataTypes.DATE,
            allowNull: false,
            comment: 'Ngày hết hạn bảo hành',
        },
        estimatedCompletedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            comment: 'Ngày dự kiến hoàn thành (tự tính khi admin chọn đã giải quyết + 14 ngày)',
        },
    },
    {
        timestamps: true,
        freezeTableName: true,
    },
);

module.exports = warranty;
