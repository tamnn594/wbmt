const Category = require('../models/category.model');
const Product = require('../models/products.model');
const User = require('../models/users.model');
const apiKey = require('../models/apiKey.model');
const cart = require('./cart.model');
const payments = require('./payments.model');
const modelBuildPcCart = require('./buildPcCart.model');
const userWatchProduct = require('./userWatchProduct.model');

const syncDatabase = async () => {
    try {
        await User.sync({ alter: true }); // Tạo bảng users trước
        await apiKey.sync({ alter: true }); // Sau đó tạo bảng apiKey
        await Category.sync({ alter: true }); // Tạo bảng category trước
        await Product.sync({ alter: true }); // Sau đó tạo bảng products
        await cart.sync({ alter: true });
        await payments.sync({ alter: true });
        await modelBuildPcCart.sync({ alter: true });
        await userWatchProduct.sync({ alter: true });
        console.log('✅ Database synchronized successfully!');
    } catch (error) {
        console.error('❌ Sync error:', error);
    }
};

module.exports = syncDatabase;
