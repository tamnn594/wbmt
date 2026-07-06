const { DataTypes } = require('sequelize');
const { connect } = require('../config/index');

const productGifts = connect.define(
    'productGifts',
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        productId: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        giftId: {
            type: DataTypes.UUID,
            allowNull: false,
        },
    },
    {
        timestamps: true,
        freezeTableName: true,
    },
);

module.exports = productGifts;
