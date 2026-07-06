const express = require('express');
const router = express.Router();
const { authUser, authAdmin, asyncHandler } = require('../auth/checkAuth');
const controller = require('../controllers/warranty.controller');

// User routes
router.post('/api/create-warranty', authUser, asyncHandler(controller.createWarranty));
router.get('/api/get-my-warranties', authUser, asyncHandler(controller.getUserWarranties));

// Admin routes
router.get('/api/get-all-warranties', authAdmin, asyncHandler(controller.getAllWarranties));
router.post('/api/update-warranty-status', authAdmin, asyncHandler(controller.updateWarrantyStatus));

module.exports = router;
