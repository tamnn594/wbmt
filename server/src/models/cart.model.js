const { DataTypes } = require('sequelize');
const { connect } = require('../config/index');

const Product = require('./products.model');
const User = require('./users.model');
const ProductComponent = require('./productComponent.model');

const cart = connect.define(
    'cart',
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        userId: {
            type: DataTypes.UUID,
            allowNull: false,
            references: {
                model: 'users',
                key: 'id',
            },
        },
        productId: {
            type: DataTypes.UUID,
            allowNull: false,
            references: {
                model: 'products',
                key: 'id',
            },
        },
        quantity: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },
        fullName: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        phone: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        address: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        totalPrice: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
    },
    {
        freezeTableName: true,
    },
);

cart.belongsTo(Product, { foreignKey: 'productId' });
Product.hasMany(cart, { foreignKey: 'productId' });

cart.belongsTo(User, { foreignKey: 'userId' });
User.hasMany(cart, { foreignKey: 'userId' });

module.exports = cart;
