const Category = require('../models/category.model');
const Product = require('../models/products.model');
const ProductComponent = require('../models/productComponent.model');
const User = require('../models/users.model');
const apiKey = require('../models/apiKey.model');
const cart = require('./cart.model');
const payments = require('./payments.model');

const syncDatabase = async () => {
    try {
        await User.sync({ alter: false }); // Tạo bảng users trước
        await apiKey.sync({ alter: false }); // Sau đó tạo bảng apiKey
        await Category.sync({ alter: false }); // Tạo bảng category trước
        await Product.sync({ alter: false }); // Sau đó tạo bảng products
        await ProductComponent.sync({ alter: false }); // Cuối cùng tạo bảng productComponent
        await cart.sync({ alter: false });
        await payments.sync({ alter: true });
        console.log('✅ Database synchronized successfully!');
    } catch (error) {
        console.error('❌ Sync error:', error);
    }
};

module.exports = syncDatabase;
