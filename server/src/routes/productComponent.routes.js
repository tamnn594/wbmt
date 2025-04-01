const express = require('express');
const router = express.Router();

const { authUser, authAdmin } = require('../auth/checkAuth');
const { asyncHandler } = require('../auth/checkAuth');

const controllerProductComponent = require('../controllers/productComponent.controller');

router.post('/api/create-product-component', asyncHandler(controllerProductComponent.createProductComponent));

module.exports = router;
