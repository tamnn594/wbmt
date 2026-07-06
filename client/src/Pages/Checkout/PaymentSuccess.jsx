import React, { useState, useEffect, useRef } from 'react';
import { Result, Button, Card, Tag, Divider, Spin, Modal } from 'antd';
import { CheckCircleOutlined, ShoppingCartOutlined, HomeOutlined, PrinterOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import styles from './PaymentSuccess.module.scss';
import classNames from 'classnames/bind';
import { requestGetProductByIdPayment } from '../../config/request';
import Header from '../../Components/Header/Header';

const cx = classNames.bind(styles);

function PaymentSuccess() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [orderData, setOrderData] = useState(null);
    const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
    const invoicePrintRef = useRef();

    const fetchData = async () => {
        try {
            const res = await requestGetProductByIdPayment(id);
            if (res.metadata) {
                setOrderData(res.metadata);
            }
        } catch (error) {
            console.error('Error fetching payment data:', error);
        }
    };

    useEffect(() => {
        fetchData();
    }, [id]);

    const getPaymentTypeText = (type) => {
        const types = {
            COD: 'Thanh toán khi nhận hàng',
            MOMO: 'Ví MoMo',
            VNPAY: 'Cổng VNPAY',
        };
        return types[type] || type;
    };

    const currentDate = new Date().toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });

    // Hàm xử lý in riêng biệt nội dung hóa đơn
    const handlePrintInvoice = () => {
        const printContent = invoicePrintRef.current.innerHTML;
        const originalContents = document.body.innerHTML;

        document.body.innerHTML = printContent;
        window.print();
        document.body.innerHTML = originalContents;

        // Tải lại trang để re-render lại React mượt mà
        window.location.reload();
    };

    if (!orderData)
        return (
            <div className={cx('loading-wrapper')}>
                <Spin size="large" />
            </div>
        );

    return (
        <div className={cx('wrapper')}>
            <header>
                <Header />
            </header>
            <div className={cx('content')}>
                <Result
                    icon={<CheckCircleOutlined style={{ color: '#52c41a', fontSize: '72px' }} />}
                    status="success"
                    title={<span style={{ fontSize: '24px', color: '#52c41a' }}>Đặt hàng thành công!</span>}
                    subTitle={
                        <span style={{ fontSize: '16px', color: '#8c8c8c' }}>
                            Mã đơn hàng: <strong>{id}</strong>
                        </span>
                    }
                />

                <Card
                    className={cx('order-card')}
                    bordered={false}
                    style={{
                        boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
                        borderRadius: '8px',
                        marginBottom: '24px',
                    }}
                >
                    <h2 style={{ borderBottom: '1px solid #f0f0f0', paddingBottom: '12px', marginBottom: '20px', color: '#262626' }}>
                        Thông tin đơn hàng
                    </h2>

                    <div className={cx('order-info')}>
                        <div className={cx('info-item')}>
                            <span className={cx('label')}>Người nhận:</span>
                            <span className={cx('value')}>{orderData.fullName}</span>
                        </div>
                        <div className={cx('info-item')}>
                            <span className={cx('label')}>Số điện thoại:</span>
                            <span className={cx('value')}>{orderData.phone}</span>
                        </div>
                        <div className={cx('info-item')}>
                            <span className={cx('label')}>Địa chỉ:</span>
                            <span className={cx('value')}>{orderData.address}</span>
                        </div>
                        <div className={cx('info-item')}>
                            <span className={cx('label')}>Phương thức thanh toán:</span>
                            <Tag color="blue">{getPaymentTypeText(orderData.typePayment)}</Tag>
                        </div>
                    </div>
                </Card>

                <Card
                    className={cx('products-card')}
                    bordered={false}
                    style={{ boxShadow: '0 1px 2px rgba(0,0,0,0.1)', borderRadius: '8px' }}
                >
                    <h2 style={{ borderBottom: '1px solid #f0f0f0', paddingBottom: '12px', marginBottom: '20px', color: '#262626' }}>
                        Chi tiết sản phẩm
                    </h2>

                    {orderData.products.map((product, index) => (
                        <div key={product.productId} className={cx('product-item')}>
                            <div className={cx('product-info')}>
                                <img
                                    src={product.images.split(',')[0]}
                                    alt={product.name}
                                    className={cx('product-image')}
                                />
                                <div className={cx('product-details')}>
                                    <h3>{product.name}</h3>
                                    <p>Số lượng: {product.quantity}</p>
                                </div>
                            </div>
                            {index < orderData.products.length - 1 && <Divider style={{ margin: '12px 0' }} />}
                        </div>
                    ))}

                    <div className={cx('total-price')}>
                        <span>Tổng tiền:</span>
                        <span className={cx('price')}>{orderData.totalPrice?.toLocaleString('vi-VN')}đ</span>
                    </div>
                </Card>

                {/* Khối nút hành động ở cuối trang */}
                <div className={cx('action-buttons')} style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginTop: '24px' }}>
                    <Button 
                        type="default"
                        icon={<ShoppingCartOutlined />} 
                        size="large" 
                        onClick={() => setIsInvoiceModalOpen(true)}
                    >
                        Xem hóa đơn
                    </Button>
                    <Button 
                        type="primary" 
                        icon={<HomeOutlined />} 
                        size="large" 
                        onClick={() => navigate('/')}
                    >
                        Về trang chủ
                    </Button>
                </div>
            </div>

            {/* MODAL GIAO DIỆN HÓA ĐƠN RIÊNG BIỆT VÀ CHUYÊN NGHIỆP */}
            <Modal
                title="Hóa đơn điện tử mua hàng"
                open={isInvoiceModalOpen}
                onCancel={() => setIsInvoiceModalOpen(false)}
                width={850}
                footer={[
                    <Button key="close" onClick={() => setIsInvoiceModalOpen(false)}>
                        Đóng lại
                    </Button>,
                    <Button key="print" type="primary" icon={<PrinterOutlined />} onClick={handlePrintInvoice}>
                        In hóa đơn này
                    </Button>
                ]}
            >
                {/* Khu vực bọc Ref để xuất lệnh in */}
                <div ref={invoicePrintRef} style={{ padding: '20px', fontFamily: '"Segoe UI", Roboto, Arial, sans-serif', color: '#000' }}>
                    
                    {/* Header Hóa đơn */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #1890ff', paddingBottom: '15px', marginBottom: '20px' }}>
                        <div>
                            <h2 style={{ margin: 0, color: '#1890ff', fontSize: '26px', fontWeight: 'bold', letterSpacing: '1px' }}>NNT STORE</h2>
                            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#555' }}>Công ty Cổ phần Đầu tư Công nghệ NNT</p>
                            <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: '#555' }}>Địa chỉ: 131 P. Lê Thanh Nghị, Bạch Mai, Hà Nội</p>
                            <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: '#555' }}>Hotline: 0988.123.456 | Website: www.nntstore.vn</p>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <h3 style={{ margin: 0, fontSize: '14px', color: '#333' }}>MÃ HÓA ĐƠN</h3>
                            <p style={{ margin: '2px 0 0 0', fontSize: '16px', fontWeight: 'bold', color: '#ff4d4f' }}>{id}</p>
                            <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#8c8c8c' }}>Thời gian: {currentDate}</p>
                        </div>
                    </div>

                    {/* Tiêu đề chính */}
                    <div style={{ textAlign: 'center', marginBottom: '25px' }}>
                        <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 'bold', color: '#222' }}>HÓA ĐƠN BÁN HÀNG CÔM BIÊN CHẾ</h1>
                        <p style={{ margin: '4px 0 0 0', fontStyle: 'italic', fontSize: '13px', color: '#666' }}>Liên giao cho người mua hàng</p>
                    </div>

                    {/* Thông tin khách hàng */}
                    <div style={{ background: '#fcfcfc', border: '1px dashed #d9d9d9', borderRadius: '6px', padding: '15px', marginBottom: '20px' }}>
                        <h3 style={{ margin: '0 0 10px 0', fontSize: '15px', color: '#1890ff', borderBottom: '1px solid #e8e8e8', paddingBottom: '5px' }}>Thông tin khách hàng</h3>
                        <table style={{ width: '100%', fontSize: '13px', borderCollapse: 'collapse' }}>
                            <tbody>
                                <tr>
                                    <td style={{ padding: '4px 0', width: '150px', color: '#666' }}>Họ tên người nhận:</td>
                                    <td style={{ padding: '4px 0', fontWeight: '600', color: '#333' }}>{orderData.fullName}</td>
                                </tr>
                                <tr>
                                    <td style={{ padding: '4px 0', color: '#666' }}>Số điện thoại:</td>
                                    <td style={{ padding: '4px 0', fontWeight: '600', color: '#333' }}>{orderData.phone}</td>
                                </tr>
                                <tr>
                                    <td style={{ padding: '4px 0', color: '#666' }}>Địa chỉ giao nhận:</td>
                                    <td style={{ padding: '4px 0', color: '#333' }}>{orderData.address}</td>
                                </tr>
                                <tr>
                                    <td style={{ padding: '4px 0', color: '#666' }}>Hình thức thanh toán:</td>
                                    <td style={{ padding: '4px 0', color: '#333' }}><span style={{ fontWeight: 'bold', color: '#1d3557' }}>{getPaymentTypeText(orderData.typePayment)}</span></td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    {/* Bảng danh sách sản phẩm mua lẻ */}
                    <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '10px', fontSize: '13px' }}>
                        <thead>
                            <tr style={{ backgroundColor: '#1890ff', color: '#ffffff', textAlign: 'left' }}>
                                <th style={{ border: '1px solid #d9d9d9', padding: '10px', width: '50px', textAlign: 'center' }}>STT</th>
                                <th style={{ border: '1px solid #d9d9d9', padding: '10px' }}>Tên sản phẩm linh kiện</th>
                                <th style={{ border: '1px solid #d9d9d9', padding: '10px', width: '90px', textAlign: 'center' }}>Số lượng</th>
                                <th style={{ border: '1px solid #d9d9d9', padding: '10px', width: '150px', textAlign: 'right' }}>Thành tiền</th>
                            </tr>
                        </thead>
                        <tbody>
                            {orderData.products.map((product, index) => {
                                // Tính toán giá bán thực tế (đã trừ % giảm giá nếu có)
                                const currentPrice = product.discount 
                                    ? product.price - (product.price * product.discount) / 100 
                                    : product.price;

                                return (
                                    <tr key={product.productId} style={{ backgroundColor: index % 2 === 0 ? '#fff' : '#fafafa' }}>
                                        <td style={{ border: '1px solid #d9d9d9', padding: '10px', textAlign: 'center' }}>{index + 1}</td>
                                        <td style={{ border: '1px solid #d9d9d9', padding: '10px', fontWeight: '500' }}>{product.name}</td>
                                        <td style={{ border: '1px solid #d9d9d9', padding: '10px', textAlign: 'center' }}>{product.quantity}</td>
                                        <td style={{ border: '1px solid #d9d9d9', padding: '10px', textAlign: 'right', fontWeight: '600' }}>
                                            {/* Hiển thị: Giá thực tế x Số lượng */}
                                            {(currentPrice * product.quantity).toLocaleString('vi-VN')} đ
                                        </td>
                                    </tr>
                                );
                            })}
                            {/* Dòng tổng tiền */}
                            <tr style={{ backgroundColor: '#fff3cd', fontWeight: 'bold', fontSize: '15px' }}>
                                <td colSpan="3" style={{ border: '1px solid #d9d9d9', padding: '12px', textAlign: 'right' }}>TỔNG TIỀN THANH TOÁN:</td>
                                <td style={{ border: '1px solid #d9d9d9', padding: '12px', textAlign: 'right', color: '#d32f2f' }}>
                                    {orderData.totalPrice?.toLocaleString('vi-VN')} đ
                                </td>
                            </tr>
                        </tbody>
                    </table>

                    {/* Phần chữ ký và cam kết dòng dưới cùng */}
                    <div style={{ marginTop: '40px', display: 'flex', justifyContent: 'space-between', textAlign: 'center' }}>
                        <div style={{ width: '200px' }}>
                            <p style={{ margin: 0, fontWeight: 'bold', fontSize: '13px' }}>NGƯỜI MUA HÀNG</p>
                            <p style={{ margin: '4px 0 0 0', fontSize: '12px', fontStyle: 'italic', color: '#666' }}>(Ký và ghi rõ họ tên)</p>
                            <div style={{ height: '60px' }}></div>
                            <p style={{ margin: 0, fontWeight: '500', color: '#555' }}>{orderData.fullName}</p>
                        </div>
                        <div style={{ width: '250px' }}>
                            <p style={{ margin: 0, fontWeight: 'bold', fontSize: '13px', color: '#1890ff' }}>NGƯỜI LẬP HÓA ĐƠN</p>
                            <p style={{ margin: '4px 0 0 0', fontSize: '12px', fontStyle: 'italic', color: '#666' }}>(Ký, đóng dấu điện tử)</p>
                            <div style={{ height: '40px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                                {/* Giả lập con dấu điện tử đỏ Verification cực uy tín cho đồ án */}
                                <div style={{ border: '2px solid #ef4444', color: '#ef4444', fontSize: '11px', fontWeight: 'bold', padding: '3px 8px', borderRadius: '4px', transform: 'rotate(-5deg)', textTransform: 'uppercase' }}>
                                    NNT STORE PAID
                                </div>
                            </div>
                            <p style={{ margin: 0, fontWeight: '500', color: '#555' }}>Hệ thống NNT Store</p>
                        </div>
                    </div>

                    {/* Lời cảm ơn */}
                    <div style={{ textAlign: 'center', marginTop: '40px', borderTop: '1px dashed #e8e8e8', paddingTop: '15px', fontSize: '12px', color: '#8c8c8c' }}>
                        Cảm ơn quý khách đã tin tưởng và mua sắm tại NNT Store!<br />
                        Sản phẩm được áp dụng chính sách bảo hành chính hãng lên đến 36 tháng.
                    </div>

                </div>
            </Modal>
        </div>
    );
}

export default PaymentSuccess;