const express = require('express');
const router = express.Router();

const { authUser, authAdmin } = require('../auth/checkAuth');
const { asyncHandler } = require('../auth/checkAuth');

const controllerPayments = require('../controllers/payments.controller');

router.post('/api/payments', authUser, asyncHandler(controllerPayments.payments));
router.get('/api/check-payment-momo', asyncHandler(controllerPayments.checkPaymentMomo));
router.get('/api/check-payment-vnpay', asyncHandler(controllerPayments.checkPaymentVnpay));

module.exports = router;
