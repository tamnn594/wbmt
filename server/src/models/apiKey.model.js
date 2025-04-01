const { DataTypes } = require('sequelize');
const { connect } = require('../config/index');

const modelUser = require('./users.model');

const apiKey = connect.define('apiKey', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
    },
    userId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: modelUser,
            key: 'id',
        },
    },
    publicKey: {
        type: DataTypes.TEXT,
        allowNull: false,
    },
    privateKey: {
        type: DataTypes.TEXT,
        allowNull: false,
    },
});

apiKey.associate = (models) => {
    apiKey.belongsTo(models.User, {
        foreignKey: 'userId',
        as: 'user',
    });
};

apiKey
    .sync({ force: false })
    .then(() => {
        console.log('apikey table has been created.');
    })
    .catch((err) => {
        console.error('Unable to create table:', err);
    });

module.exports = apiKey;
