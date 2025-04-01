const express = require('express');
const router = express.Router();

const { authUser, authAdmin } = require('../auth/checkAuth');
const { asyncHandler } = require('../auth/checkAuth');

const controllerProducts = require('../controllers/products.controller');

router.post('/api/create-product', asyncHandler(controllerProducts.createProduct));
router.get('/api/get-products', asyncHandler(controllerProducts.getProducts));
router.post('/api/update-product', asyncHandler(controllerProducts.updateProduct));
router.delete('/api/delete-product', asyncHandler(controllerProducts.deleteProduct));

router.get('/api/get-products-by-categories', asyncHandler(controllerProducts.getProductsByCategories));
router.get('/api/get-product-by-id', asyncHandler(controllerProducts.getProductById));

module.exports = router;
