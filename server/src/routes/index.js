const userRoutes = require('./users.routes');
const productRoutes = require('./products.routes');
const categoryRoutes = require('./category.routes');
const productComponentRoutes = require('./productComponent.routes');
const cartRoutes = require('./cart.routes');
const paymentsRoutes = require('./payments.routes');

const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'src/uploads/images');
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname));
    },
});

var upload = multer({ storage: storage });

function routes(app) {
    app.post('/api/register', userRoutes);
    app.post('/api/login', userRoutes);
    app.get('/api/auth', userRoutes);
    app.get('/api/refresh-token', userRoutes);

    app.get('/api/logout', userRoutes);

    ///// product
    app.post('/api/create-product', productRoutes);
    app.get('/api/get-products', productRoutes);
    app.post('/api/update-product', productRoutes);
    app.delete('/api/delete-product', productRoutes);
    app.get('/api/get-products-by-categories', productRoutes);
    app.get('/api/get-product-by-id', productRoutes);
    //// category
    app.post('/api/create-category', categoryRoutes);
    app.get('/api/get-all-category', categoryRoutes);
    app.delete('/api/delete-category', categoryRoutes);
    app.post('/api/update-category', categoryRoutes);

    //// product component
    app.post('/api/create-product-component', productComponentRoutes);
    app.post('/api/add-to-cart-build-pc', productComponentRoutes);
    app.get('/api/find-product-component', productComponentRoutes);

    app.get('/api/get-cart-build-pc', productComponentRoutes);
    app.post('/api/delete-cart-build-pc', productComponentRoutes);
    app.post('/api/update-quantity-cart-build-pc', productComponentRoutes);
    app.post('/api/add-to-cart-build-pc-to-cart', productComponentRoutes);
    //// cart
    app.post('/api/add-to-cart', cartRoutes);
    app.get('/api/get-cart', cartRoutes);
    app.post('/api/delete-cart', cartRoutes);
    app.post('/api/update-info-cart', cartRoutes);
    ///// payments
    app.post('/api/payments', paymentsRoutes);
    app.get('/api/check-payment-momo', paymentsRoutes);
    app.get('/api/check-payment-vnpay', paymentsRoutes);

    app.post('/api/upload', upload.single('image'), (req, res) => {
        const file = req.file;
        if (!file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }
        res.json({
            message: 'Uploaded successfully',
            image: `http://localhost:3000/uploads/images/${file.filename}`,
        });
    });

    app.post('/api/uploads', upload.array('images'), (req, res) => {
        const file = req.files;
        if (!file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }
        const images = file.map((file) => {
            return `http://localhost:3000/uploads/images/${file.filename}`;
        });
        res.json({
            message: 'Uploaded successfully',
            images,
        });
    });
}

module.exports = routes;
