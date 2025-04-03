const express = require('express');
const router = express.Router();

const { authUser, authAdmin } = require('../auth/checkAuth');
const { asyncHandler } = require('../auth/checkAuth');

const controllerProductComponent = require('../controllers/productComponent.controller');

router.post('/api/create-product-component', asyncHandler(controllerProductComponent.createProductComponent));
router.post('/api/add-to-cart-build-pc', authUser, asyncHandler(controllerProductComponent.addToCartBuildPc));
router.get('/api/find-product-component', asyncHandler(controllerProductComponent.findProductComponent));

router.get('/api/get-cart-build-pc', authUser, asyncHandler(controllerProductComponent.getCartBuildPc));
router.post('/api/delete-cart-build-pc', authUser, asyncHandler(controllerProductComponent.deleteCartBuildPc));
router.post(
    '/api/update-quantity-cart-build-pc',
    authUser,
    asyncHandler(controllerProductComponent.updateQuantityCartBuildPc),
);

router.post('/api/add-to-cart-build-pc-to-cart', authUser, asyncHandler(controllerProductComponent.addToCart));

module.exports = router;
