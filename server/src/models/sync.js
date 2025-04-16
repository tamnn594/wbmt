const Category = require('../models/category.model');
const Product = require('../models/products.model');
const User = require('../models/users.model');
const apiKey = require('../models/apiKey.model');
const cart = require('./cart.model');
const payments = require('./payments.model');
const modelBuildPcCart = require('./buildPcCart.model');
const userWatchProduct = require('./userWatchProduct.model');
const productPreview = require('./productPreview');
const syncDatabase = async () => {
    try {
        await User.sync({ alter: true }); // Tạo bảng users trước
        await apiKey.sync({ alter: false }); // Sau đó tạo bảng apiKey
        await Category.sync({ alter: false }); // Tạo bảng category trước
        await Product.sync({ alter: false }); // Sau đó tạo bảng products
        await cart.sync({ alter: false });
        await payments.sync({ alter: false });
        await modelBuildPcCart.sync({ alter: false });
        await userWatchProduct.sync({ alter: false });
        await productPreview.sync({ alter: false });
        console.log('✅ Database synchronized successfully!');
    } catch (error) {
        console.error('❌ Sync error:', error);
    }
};

module.exports = syncDatabase;
