const modelPayments = require('../models/payments.model');
const modelCart = require('../models/cart.model');
const modelUsers = require('../models/users.model');
const modelProducts = require('../models/products.model');
const modelGifts = require('../models/gifts.model');
const modelProductGifts = require('../models/productGifts.model');
const modelWarranty = require('../models/warranty.model');

const { BadRequestError } = require('../core/error.response');
const { OK, Created } = require('../core/success.response');

const axios = require('axios');
const crypto = require('crypto');

const { VNPay, ignoreLogger, ProductCode, VnpLocale, dateFormat } = require('vnpay');
const { log } = require('util');

function generatePayID() {
    const now = new Date();
    const timestamp = now.getTime();
    const seconds = now.getSeconds().toString().padStart(2, '0');
    const milliseconds = now.getMilliseconds().toString().padStart(3, '0');
    return `PAY${timestamp}${seconds}${milliseconds}`;
}

// Trừ tồn kho quà tặng cho danh sách sản phẩm trong đơn hàng
async function deductGiftStock(cartItems) {
    try {
        const productIds = [...new Set(cartItems.map((item) => item.productId))];
        const mappings = await modelProductGifts.findAll({ where: { productId: productIds } });
        const giftIds = [...new Set(mappings.map((m) => m.giftId))];
        if (giftIds.length === 0) return;

        const gifts = await modelGifts.findAll({ where: { id: giftIds } });
        await Promise.all(
            gifts.map(async (gift) => {
                const newStock = Math.max(0, gift.stock - 1);
                await gift.update({ stock: newStock });
            }),
        );
        console.log(`✅ Đã trừ tồn kho ${gifts.length} quà tặng`);
    } catch (err) {
        console.error('❌ Lỗi khi trừ tồn kho quà tặng:', err);
    }
}

function sortObject(obj) {
    let sorted = {};
    let str = [];
    let key;
    for (key in obj){
        if (obj.hasOwnProperty(key)) {
        str.push(encodeURIComponent(key));
        }
    }
    str.sort();
    for (key = 0; key < str.length; key++) {
        sorted[str[key]] = encodeURIComponent(obj[str[key]]).replace(/%20/g, "+");
    }
    return sorted;
}

class PaymentsController {
    async payments(req, res) {
        const { id } = req.user;
        const { typePayment, fullName, phone, address } = req.body;
        const findCart = await modelCart.findAll({ where: { userId: id } });
        if (!address || !phone || !fullName) {
            throw new BadRequestError('Vui lòng nhập thống tin giỏ hàng');
        }

        const totalPrice = findCart.reduce((total, item) => total + item.totalPrice, 0);
        // Tạo mã thanh toán mới cho mỗi yêu cầu thanh toán
        const paymentId = generatePayID();

        if (typePayment === 'COD') {
            const dataCart = await modelCart.findAll({
                where: { userId: id },
            });

            const paymentPromises = dataCart.map((cartItem) => {
                return modelPayments.create({
                    userId: id,
                    productId: cartItem.productId,
                    quantity: cartItem.quantity,
                    fullName: fullName,
                    phone: phone,
                    address:   address,
                    totalPrice: totalPrice,
                    status: 'pending',
                    typePayment: typePayment,
                    idPayment: paymentId, // Sử dụng paymentId thay vì singlePaymentId
                });
            });

            await Promise.all(paymentPromises);

            // Trừ tồn kho quà tặng
            await deductGiftStock(dataCart);

            // Clear the cart after successful payment creation
            await modelCart.destroy({ where: { userId: id } });

            return new OK({ message: 'Thanh toán thanh cong', metadata: paymentId }).send(res);
        }

        if (typePayment === 'MOMO') {
            // Sử dụng tài khoản Sandbox chuẩn của MoMo để không bị lỗi khóa Key
            var partnerCode = 'MOMO';
            var accessKey = 'F8BBA842ECF85';
            var secretkey = 'K951B6PE1waDMi640xX08PD3vg6EkVlz';
            
            // 1. Khai báo timestamp thời gian thực (BẮT BUỘC để không bị lỗi 1005)
            var timestamp = new Date().getTime(); 
            var requestId = partnerCode + timestamp;
            var orderId = requestId;
            var orderInfo = `thanh toan ${findCart[0]?.userId}`;
            var redirectUrl = 'http://localhost:3000/api/check-payment-momo';
            var ipnUrl = 'http://localhost:3000/api/check-payment-momo';
            var amount = totalPrice;
            var requestType = 'captureWallet';
            var extraData = '';

            // 2. XÓA BỎ tham số &timestamp ở cuối chuỗi này (Để khớp với log đối chiếu của MoMo)
            const rawSignature = `accessKey=${accessKey}&amount=${amount}&extraData=${extraData}&ipnUrl=${ipnUrl}&orderId=${orderId}&orderInfo=${orderInfo}&partnerCode=${partnerCode}&redirectUrl=${redirectUrl}&requestId=${requestId}&requestType=${requestType}`;

            // 3. Tạo chữ ký mã hóa từ chuỗi raw đã tinh chỉnh
            const signature = crypto.createHmac('sha256', secretkey).update(rawSignature).digest('hex');

            // 4. Đóng gói requestBody gửi đi (GIỮ NGUYÊN trường timestamp ở đây)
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
                timestamp: timestamp, // Giữ nguyên để MoMo xác thực thời gian thực của request
                lang: 'vi',
            });

            try {
                const response = await axios.post('https://test-payment.momo.vn/v2/gateway/api/create', requestBody, {
                    headers: {
                        'Content-Type': 'application/json',
                    },
                });
                
                // Nếu gọi MoMo thành công hoàn toàn
                return new OK({ message: 'Thanh toán thông báo', metadata: response.data }).send(res);
            } catch (momoError) {
                // Nếu MoMo trả về lỗi (Ví dụ: sai key, sai chữ ký, tài khoản chết)
                console.error("❌ LỖI CHI TIẾT TỪ PHÍA MOMO API:", momoError.response?.data || momoError.message);
                
                // Trả về lỗi chi tiết cho Frontend biết thay vì báo chung chung 400/500
                throw new BadRequestError(`MoMo API từ chối: ${momoError.response?.data?.message || 'Sai cấu hình tài khoản'}`);
            }
        }

        if (typePayment === 'VNPAY') {
            // Thay mã Sandbox TỰ TẠO của bạn vào 2 dòng này
            const tmnCode = 'H95ZSPLH'; 
            const secretKey = 'QIJQ9KP6CNBH78KMLOS47HMBDFEQ7YWG'; 
            
            let vnpUrl = 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
            const returnUrl = 'http://localhost:3000/api/check-payment-vnpay';

            // Format ngày giờ chuẩn VNPAY (YYYYMMDDHHmmss)
            const date = new Date();
            const createDate = date.getFullYear().toString() +
                (date.getMonth() + 1).toString().padStart(2, '0') +
                date.getDate().toString().padStart(2, '0') +
                date.getHours().toString().padStart(2, '0') +
                date.getMinutes().toString().padStart(2, '0') +
                date.getSeconds().toString().padStart(2, '0');

            // Các tham số cấu hình tĩnh
            const ipAddr = '127.0.0.1';
            const amount = totalPrice * 100; // BẮT BUỘC NHÂN 100 VỚI VNPAY
            const orderInfo = `Thanh_toan_don_hang_cho_user_${findCart[0]?.userId}`;

            // Tạo danh sách tham số
            let vnp_Params = {};
            vnp_Params['vnp_Version'] = '2.1.0';
            vnp_Params['vnp_Command'] = 'pay';
            vnp_Params['vnp_TmnCode'] = tmnCode;
            vnp_Params['vnp_Locale'] = 'vn';
            vnp_Params['vnp_CurrCode'] = 'VND';
            vnp_Params['vnp_TxnRef'] = paymentId;
            vnp_Params['vnp_OrderInfo'] = orderInfo;
            vnp_Params['vnp_OrderType'] = 'other';
            vnp_Params['vnp_Amount'] = amount;
            vnp_Params['vnp_ReturnUrl'] = returnUrl;
            vnp_Params['vnp_IpAddr'] = ipAddr;
            vnp_Params['vnp_CreateDate'] = createDate;

            // Sắp xếp dữ liệu theo thuật toán Alphabet
            vnp_Params = sortObject(vnp_Params);

            // Nối chuỗi bằng thư viện qs (querystring)
            const querystring = require('qs');
            const signData = querystring.stringify(vnp_Params, { encode: false });

            // Băm chữ ký điện tử SHA512
            const hmac = crypto.createHmac("sha512", secretKey);
            const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest("hex"); 
            vnp_Params['vnp_SecureHash'] = signed;

            // Tạo link cuối cùng
            vnpUrl += '?' + querystring.stringify(vnp_Params, { encode: false });

            // CHỐT HẠ: Trả về và return để dập tắt lỗi Headers Sent
            return new OK({ message: 'Thanh toán VNPAY', metadata: vnpUrl }).send(res);
        }

        throw new BadRequestError('Phương thức thanh toán không hợp lệ');
    }

    async checkPaymentMomo(req, res, next) {
        const { orderInfo, resultCode } = req.query;

        if (resultCode === '0') {
            const result = orderInfo.split(' ')[2];
            const findCart = await modelCart.findAll({ userId: result });
            const paymentId = generatePayID();

            await Promise.all(
                findCart.map((item) =>
                    modelPayments.create({
                        userId: item.userId,
                        productId: item.productId,
                        quantity: item.quantity,
                        fullName: item.fullName,
                        phone: item.phone,
                        address: item.address,
                        totalPrice: findCart.reduce((total, i) => total + i.totalPrice, 0),
                        status: 'pending',
                        typePayment: 'MOMO',
                        idPayment: paymentId,
                    }),
                ),
            );

            // Trừ tồn kho quà tặng
            await deductGiftStock(findCart);

            await modelCart.destroy({ where: { userId: result } });
            return res.redirect(`http://localhost:5173/payment/${paymentId}`);
        }
    }

    async checkPaymentVnpay(req, res) {
        const { vnp_ResponseCode, vnp_OrderInfo } = req.query;
        if (vnp_ResponseCode === '00') {
            // Cắt lấy cụm ID nằm ở cuối chuỗi "Thanh_toan_don_hang_cho_user_{ID}"
            const orderDescArr = vnp_OrderInfo.split('_'); 
            const idCart = orderDescArr[orderDescArr.length - 1];
            const paymentId = generatePayID();
            const findCart = await modelCart.findAll({ userId: idCart });

            await Promise.all(
                findCart.map((item) =>
                    modelPayments.create({
                        userId: item.userId,
                        productId: item.productId,
                        quantity: item.quantity,
                        fullName: item.fullName,
                        phone: item.phone,
                        address: item.address,
                        totalPrice: findCart.reduce((total, i) => total + i.totalPrice, 0),
                        status: 'pending',
                        typePayment: 'VNPAY',
                        idPayment: paymentId,
                    }),
                ),
            );

            // Trừ tồn kho quà tặng
            await deductGiftStock(findCart);

            await modelCart.destroy({ where: { userId: idCart } });
            return res.redirect(`http://localhost:5173/payment/${paymentId}`);
        }
    }

    async getPayments(req, res) {
        const { id } = req.user;
        const payments = await modelPayments.findAll({ where: { userId: id }, order: [['createdAt', 'DESC']] });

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
            item.status = 'cancelled';
            await item.save();
        });
        new OK({ message: 'Hủy đơn hàng thành công' }).send(res);
    }

    async getProductByIdPayment(req, res) {
        const { id } = req.user;
        const { idPayment } = req.query;
        console.log(idPayment);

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

    async getOrderAdmin(req, res) {
        try {
            // Lấy tất cả đơn hàng
            const orders = await modelPayments.findAll({
                order: [['createdAt', 'DESC']],
            });

            // Gom nhóm đơn hàng theo idPayment
            const groupedOrders = {};

            // Xử lý và gom nhóm đơn hàng
            for (const order of orders) {
                const orderData = order.get({ plain: true });
                const product = await modelProducts.findOne({
                    where: { id: orderData.productId },
                });

                if (!groupedOrders[orderData.idPayment]) {
                    const user = await modelUsers.findOne({
                        where: { id: orderData.userId },
                    });

                    groupedOrders[orderData.idPayment] = {
                        id: orderData.id,
                        idPayment: orderData.idPayment,
                        userId: orderData.userId,
                        fullName: orderData.fullName || user?.fullName,
                        phone: orderData.phone || user?.phone,
                        address: orderData.address || user?.address,
                        totalPrice: orderData.totalPrice,
                        status: orderData.status,
                        typePayment: orderData.typePayment,
                        createdAt: orderData.createdAt,
                        products: [],
                    };
                }

                if (product) {
                    groupedOrders[orderData.idPayment].products.push({
                        id: product.id,
                        name: product.name,
                        price: product.price,
                        image: product.images,
                        color: product.color,
                        size: product.size,
                        quantity: orderData.quantity,
                    });
                }
            }

            // Chuyển đổi object thành array để trả về
            const formattedOrders = Object.values(groupedOrders);

            new OK({
                message: 'Lấy danh sách đơn hàng thành công',
                metadata: formattedOrders,
            }).send(res);
        } catch (error) {
            console.error('Error in getOrderAdmin:', error);
            throw new BadRequestError('Lỗi khi lấy danh sách đơn hàng');
        }
    }

    async updateOrderStatus(req, res) {
        try {
            const { orderId, status } = req.body;

            // Kiểm tra trạng thái hợp lệ
            const validStatuses = ['pending', 'completed', 'delivered', 'cancelled'];
            if (!validStatuses.includes(status)) {
                throw new BadRequestError('Trạng thái không hợp lệ');
            }

            // Tìm đơn hàng gốc
            const order = await modelPayments.findOne({ where: { id: orderId } });
            if (!order) {
                throw new BadRequestError('Không tìm thấy đơn hàng');
            }

            // Cập nhật trạng thái cho tất cả đơn hàng có cùng idPayment
            await modelPayments.update({ status }, { where: { idPayment: order.idPayment } });

            // Nếu giao hàng thành công → tự tạo bảo hành cho từng sản phẩm
            if (status === 'delivered') {
                const allItems = await modelPayments.findAll({
                    where: { idPayment: order.idPayment },
                });

                for (const item of allItems) {
                    const product = await modelProducts.findByPk(item.productId);
                    if (!product || product.warrantyMonths <= 0) continue;

                    // Kiểm tra đã tạo bảo hành cho đơn này chưa
                    const existing = await modelWarranty.findOne({
                        where: { userId: item.userId, productId: item.productId, paymentId: order.idPayment },
                    });
                    if (existing) continue;

                    const purchasedAt = new Date(item.createdAt);
                    const warrantyExpiredAt = new Date(purchasedAt);
                    warrantyExpiredAt.setMonth(warrantyExpiredAt.getMonth() + product.warrantyMonths);

                    await modelWarranty.create({
                        userId: item.userId,
                        productId: item.productId,
                        paymentId: order.idPayment,
                        reason: null,
                        description: null,
                        status: 'active',
                        purchasedAt,
                        warrantyExpiredAt,
                    });
                    console.log(`✅ Đã tạo bảo hành: sản phẩm ${product.name} – ${product.warrantyMonths} tháng`);
                }
            }

            new OK({ message: 'Cập nhật trạng thái đơn hàng thành công' }).send(res);
        } catch (error) {
            console.error('Error in updateOrderStatus:', error);
            throw new BadRequestError('Lỗi khi cập nhật trạng thái đơn hàng');
        }
    }
}

module.exports = new PaymentsController();
