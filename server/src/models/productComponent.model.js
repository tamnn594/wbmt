const { DataTypes } = require('sequelize');
const { connect } = require('../config/index'); // Import cấu hình database
const category = require('./category.model');

const productComponent = connect.define(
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

// Add association
productComponent.belongsTo(category, {
    foreignKey: 'categoryId',
    as: 'category',
});

productComponent
    .sync({ force: false })
    .then(() => {
        console.log('productComponent table has been created.');
    })
    .catch((err) => {
        console.error('Unable to create table:', err);
    });

module.exports = productComponent;
