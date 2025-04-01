const { DataTypes } = require('sequelize');
const { connect } = require('../config/index');

const modelCategory = require('./category.model');

const products = connect.define(
    'products',
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false,
            validate: {
                notEmpty: true,
                len: [2, 100],
            },
        },
        price: {
            type: DataTypes.FLOAT,
            allowNull: false,
            validate: {
                min: 0,
            },
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: false,
            validate: {
                notEmpty: true,
            },
        },
        discount: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
            validate: {
                min: 0,
                max: 100,
            },
        },
        images: {
            type: DataTypes.STRING,
            allowNull: false,
            validate: {
                notEmpty: true,
            },
        },
        categoryId: {
            type: DataTypes.UUID,
            allowNull: false,
            references: {
                model: modelCategory,
                key: 'id',
            },
        },
        stock: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
            validate: {
                min: 0,
            },
        },
        cpu: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        main: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        ram: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        storage: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        gpu: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        power: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        caseComputer: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        coolers: {
            type: DataTypes.STRING,
            allowNull: false,
        },
    },
    {
        timestamps: true, // Adds createdAt and updatedAt
    },
);

products.belongsTo(modelCategory, { foreignKey: 'categoryId' });

products
    .sync({ alter: true })
    .then(() => {
        console.log('Products table has been synchronized');
    })
    .catch((err) => {
        console.error('Unable to synchronize table:', err);
    });

module.exports = products;
