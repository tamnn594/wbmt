const express = require('express');
const router = express.Router();
const { authAdmin } = require('../auth/checkAuth');
const { asyncHandler } = require('../auth/checkAuth');
const controller = require('../controllers/productGifts.controller');

router.post('/api/save-product-gifts', authAdmin, asyncHandler(controller.saveGiftsForProduct));

module.exports = router;
