const { DataTypes } = require('sequelize');
const { connect } = require('../config/index');
const Category = require('./category.model');

const ProductComponent = connect.define(
    'product_component',
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        categoryId: {
            type: DataTypes.UUID,
            allowNull: false,
            references: {
                model: 'category',
                key: 'id',
            },
        },
        images: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        componentType: {
            type: DataTypes.ENUM(
                'cpu',
                'mainboard',
                'ram',
                'hdd',
                'ssd',
                'vga',
                'power',
                'cooler',
                'case',
                'monitor',
                'keyboard',
                'mouse',
                'headset',
            ),
            allowNull: false,
        },
        discount: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
        },
        price: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        stock: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
        },
    },
    {
        freezeTableName: true,
    },
);

// Định nghĩa quan hệ
Category.hasMany(ProductComponent, { foreignKey: 'categoryId' });
ProductComponent.belongsTo(Category, { foreignKey: 'categoryId' });

module.exports = ProductComponent;
