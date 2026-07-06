const express = require('express');
const router = express.Router();
const { authAdmin } = require('../auth/checkAuth');
const { asyncHandler } = require('../auth/checkAuth');
const controller = require('../controllers/gifts.controller');

router.get('/api/get-gifts', asyncHandler(controller.getAllGifts));
router.post('/api/create-gift', authAdmin, asyncHandler(controller.createGift));
router.post('/api/update-gift', authAdmin, asyncHandler(controller.updateGift));
router.delete('/api/delete-gift', authAdmin, asyncHandler(controller.deleteGift));

module.exports = router;
