const modelPayments = require('../models/payments.model');
const modelCart = require('../models/cart.model');

const { BadRequestError } = require('../core/error.response');
const { OK, Created } = require('../core/success.response');

const modelProducts = require('../models/products.model');

const axios = require('axios');
const crypto = require('crypto');

const { VNPay, ignoreLogger, ProductCode, VnpLocale, dateFormat } = require('vnpay');

function generatePayID() {
    return `PAY${Date.now()}`;
}

const singlePaymentId = generatePayID();

class controllerPayments {
    async payments(req, res) {
        const { id } = req.user;
        const { typePayment } = req.body;
        const findCart = await modelCart.findAll({ where: { userId: id } });
        if (!findCart[0].address || !findCart[0].phone || !findCart[0].fullName) {
            throw new BadRequestError('Vui lòng nhập thống tin giỏ hàng');
        }

        const totalPrice = findCart.reduce((total, item) => total + item.totalPrice, 0);

        if (typePayment === 'COD') {
            const dataCart = await modelCart.findAll({
                where: { userId: id },
            });

            // Generate one payment ID for all items

            // Create payment records for each cart item
            const paymentPromises = dataCart.map((cartItem) => {
                return modelPayments.create({
                    userId: id,
                    productId: cartItem.productId,
                    quantity: cartItem.quantity,
                    fullName: cartItem.fullName,
                    phone: cartItem.phone,
                    address: cartItem.address,
                    totalPrice: totalPrice,
                    status: 'pending',
                    typePayment: typePayment,
                    idPayment: singlePaymentId, // Use the same payment ID for all items
                });
            });

            await Promise.all(paymentPromises);

            // Clear the cart after successful payment creation
            await modelCart.destroy({ where: { userId: id } });

            new OK({ message: 'Thanh toán thanh cong' }).send(res);
        }

        if (typePayment === 'MOMO') {
            var partnerCode = 'MOMO';
            var accessKey = 'F8BBA842ECF85';
            var secretkey = 'K951B6PE1waDMi640xX08PD3vg6EkVlz';
            var requestId = partnerCode + new Date().getTime();
            var orderId = requestId;
            var orderInfo = `thanh toan ${findCart[0]?.userId}`; // nội dung giao dịch thanh toán
            var redirectUrl = 'http://localhost:3000/api/check-payment-momo'; // 8080
            var ipnUrl = 'http://localhost:3000/api/check-payment-momo';
            var amount = totalPrice;
            var requestType = 'captureWallet';
            var extraData = ''; //pass empty value if your merchant does not have stores

            var rawSignature =
                'accessKey=' +
                accessKey +
                '&amount=' +
                amount +
                '&extraData=' +
                extraData +
                '&ipnUrl=' +
                ipnUrl +
                '&orderId=' +
                orderId +
                '&orderInfo=' +
                orderInfo +
                '&partnerCode=' +
                partnerCode +
                '&redirectUrl=' +
                redirectUrl +
                '&requestId=' +
                requestId +
                '&requestType=' +
                requestType;
            //puts raw signature

            //signature
            var signature = crypto.createHmac('sha256', secretkey).update(rawSignature).digest('hex');

            //json object send to MoMo endpoint
            const requestBody = JSON.stringify({
                partnerCode: partnerCode,
                accessKey: accessKey,
                requestId: requestId,
                amount: amount,
                orderId: orderId,
                orderInfo: orderInfo,
                redirectUrl: redirectUrl,
                ipnUrl: ipnUrl,
                extraData: extraData,
                requestType: requestType,
                signature: signature,
                lang: 'en',
            });

            const response = await axios.post('https://test-payment.momo.vn/v2/gateway/api/create', requestBody, {
                headers: {
                    'Content-Type': 'application/json',
                },
            });
            new OK({ message: 'Thanh toán thông báo', metadata: response.data }).send(res);
        }

        if (typePayment === 'VNPAY') {
            const vnpay = new VNPay({
                tmnCode: 'DH2F13SW',
                secureSecret: 'NXZM3DWFR0LC4R5VBK85OJZS1UE9KI6F',
                vnpayHost: 'https://sandbox.vnpayment.vn',
                testMode: true, // tùy chọn
                hashAlgorithm: 'SHA512', // tùy chọn
                loggerFn: ignoreLogger, // tùy chọn
            });
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            const vnpayResponse = await vnpay.buildPaymentUrl({
                vnp_Amount: totalPrice, //
                vnp_IpAddr: '127.0.0.1', //
                vnp_TxnRef: `${findCart[0]?.userId} + ${singlePaymentId}`, //
                vnp_OrderInfo: `${findCart[0]?.userId} `,
                vnp_OrderType: ProductCode.Other,
                vnp_ReturnUrl: `http://localhost:3000/api/check-payment-vnpay`, //
                vnp_Locale: VnpLocale.VN, // 'vn' hoặc 'en'
                vnp_CreateDate: dateFormat(new Date()), // tùy chọn, mặc định là hiện tại
                vnp_ExpireDate: dateFormat(tomorrow), // tùy chọn
            });
            new OK({ message: 'Thanh toán thông báo', metadata: vnpayResponse }).send(res);
        }

        throw new BadRequestError('Phương thức thanh toán không hợp lệ');
    }

    async checkPaymentMomo(req, res, next) {
        const { orderInfo, resultCode } = req.query;

        if (resultCode === '0') {
            const result = orderInfo.split(' ')[2];
            const findCart = await modelCart.findAll({ userId: result });
            findCart.map(async (item) => {
                return modelPayments.create({
                    userId: item.userId,
                    productId: item.productId,
                    quantity: item.quantity,
                    fullName: item.fullName,
                    phone: item.phone,
                    address: item.address,
                    totalPrice: findCart.reduce((total, item) => total + item.totalPrice, 0),
                    status: 'pending',
                    typePayment: 'MOMO',
                    idPayment: singlePaymentId,
                });
            });

            await modelCart.destroy({ where: { userId: result } });
            return res.redirect(`http://localhost:5173/payment/${singlePaymentId}`);
        }
    }

    async checkPaymentVnpay(req, res) {
        const { vnp_ResponseCode, vnp_OrderInfo } = req.query;
        if (vnp_ResponseCode === '00') {
            const idCart = vnp_OrderInfo.split(' ')[0];
            const findCart = await modelCart.findAll({ userId: idCart });
            findCart.map(async (item) => {
                return modelPayments.create({
                    userId: item.userId,
                    productId: item.productId,
                    quantity: item.quantity,
                    fullName: item.fullName,
                    phone: item.phone,
                    address: item.address,
                    totalPrice: findCart.reduce((total, item) => total + item.totalPrice, 0),
                    status: 'pending',
                    typePayment: 'VNPAY',
                    idPayment: singlePaymentId,
                });
            });

            await modelCart.destroy({ where: { userId: idCart } });
            return res.redirect(`http://localhost:5173/payment/${singlePaymentId}`);
        }
    }

    async getPayments(req, res) {
        const { id } = req.user;
        const payments = await modelPayments.findAll({ where: { userId: id } });

        // Tạo map để gom nhóm theo idPayment
        const paymentGroups = new Map();

        // Gom nhóm payments theo idPayment
        for (const payment of payments) {
            const product = await modelProducts.findOne({ where: { id: payment.productId } });

            if (!paymentGroups.has(payment.idPayment)) {
                paymentGroups.set(payment.idPayment, {
                    orderId: payment.idPayment,
                    orderDate: payment.createdAt,
                    totalAmount: payment.totalPrice,
                    status: payment.status,
                    typePayment: payment.typePayment,
                    products: [],
                });
            }

            const group = paymentGroups.get(payment.idPayment);
            group.products.push({
                id: payment.id,
                quantity: payment.quantity,
                product: product,
                images: product.images,
            });
        }

        // Chuyển Map thành array để trả về
        const data = Array.from(paymentGroups.values());

        new OK({
            message: 'Get payments successfully',
            metadata: data,
        }).send(res);
    }

    async cancelOrder(req, res) {
        const { id } = req.user;
        const { orderId } = req.body;
        const payment = await modelPayments.findAll({ where: { userId: id, idPayment: orderId } });
        payment.map(async (item) => {
            item.status = 'canceled';
            await item.save();
        });
        new OK({ message: 'Hủy đơn hàng thành công' }).send(res);
    }

    async getProductByIdPayment(req, res) {
        const { id } = req.user;
        const { idPayment } = req.query;

        // Lấy thông tin payment bao gồm cả thông tin giao hàng
        const payments = await modelPayments.findAll({
            where: { userId: id, idPayment },
        });

        if (!payments.length) {
            throw new BadRequestError('Không tìm thấy đơn hàng');
        }

        // Lấy thông tin chung của đơn hàng từ payment đầu tiên
        const orderInfo = {
            fullName: payments[0].fullName,
            phone: payments[0].phone,
            address: payments[0].address,
            typePayment: payments[0].typePayment,
            totalPrice: payments[0].totalPrice,
            status: payments[0].status,
            createdAt: payments[0].createdAt,
            products: [],
        };

        // Lấy thông tin chi tiết từng sản phẩm
        const productDetails = await Promise.all(
            payments.map(async (payment) => {
                const product = await modelProducts.findOne({
                    where: { id: payment.productId },
                });
                return {
                    productId: product.id,
                    name: product.name,
                    price: product.price,
                    quantity: payment.quantity,
                    images: product.images,
                };
            }),
        );

        orderInfo.products = productDetails;

        new OK({
            message: 'Get order details successfully',
            metadata: orderInfo,
        }).send(res);
    }
}

module.exports = new controllerPayments();
