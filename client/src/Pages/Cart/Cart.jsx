import classNames from 'classnames/bind';
import styles from './Cart.module.scss';
import Header from '../../Components/Header/Header';
import { Card, Table, Input, Form, Select, Button, Checkbox, Space, message } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';
import { useEffect, useMemo, useState } from 'react';
import { requestDeleteCart, requestGetCart } from '../../config/request';

const cx = classNames.bind(styles);

function Cart() {
    const [dataCart, setDataCart] = useState([]);
    const fetchData = async () => {
        const res = await requestGetCart();
        setDataCart(res.metadata);
    };

    const totalPrice = useMemo(() => {
        return dataCart.reduce((total, item) => total + item.totalPrice, 0);
    }, [dataCart]);

    useEffect(() => {
        fetchData();
    }, []);
    // Fake data for cart items

    const handleDeleteCart = async (id) => {
        try {
            const data = {
                cartId: id,
            };
            await requestDeleteCart(data);
            await fetchData();
            message.success('Xoá sản phẩm trong giỏ hàng thành công');
        } catch (error) {
            message.error(error.response.data.message);
        }
    };

    const columns = [
        {
            title: 'Sản phẩm',
            dataIndex: ['product', 'name'],
            key: 'name',
            render: (text, record) => (
                <Space>
                    <img
                        src={record.product.images.split(',')[0]}
                        alt={text}
                        style={{ width: 80, height: 80, objectFit: 'cover' }}
                    />
                    <span>{text}</span>
                </Space>
            ),
        },
        {
            title: 'Đơn giá',
            dataIndex: ['product', 'price'],
            key: 'price',
            render: (price) => `${price?.toLocaleString()} đ`,
        },
        {
            title: 'Số lượng',
            dataIndex: 'quantity',
            key: 'quantity',
            render: (quantity) => <Input type="number" defaultValue={quantity} style={{ width: 60 }} />,
        },
        {
            title: 'Thành tiền',
            dataIndex: 'totalPrice',
            key: 'total',
            render: (totalPrice) => `${totalPrice?.toLocaleString()} đ`,
        },
        {
            title: 'Hành động',
            key: 'action',
            width: 100,
            render: (record) => (
                <Button
                    onClick={() => handleDeleteCart(record.id)}
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    style={{ fontSize: '16px' }}
                />
            ),
        },
    ];

    return (
        <div className={cx('wrapper')}>
            <header>
                <Header />
            </header>

            <main className={cx('main')}>
                <div className={cx('container')}>
                    <Table dataSource={dataCart} columns={columns} pagination={false} />

                    <div className={cx('checkout-section')}>
                        <Card title="THÔNG TIN NGƯỜI MUA" style={{ marginBottom: 16 }}>
                            <Form layout="vertical">
                                <Form.Item label="Họ tên" required>
                                    <Input />
                                </Form.Item>
                                <Form.Item label="SĐT" required>
                                    <Input />
                                </Form.Item>
                                <Form.Item label="Email" required>
                                    <Input />
                                </Form.Item>
                                <Form.Item label="Địa chỉ" required>
                                    <Input.TextArea />
                                </Form.Item>
                                <Form.Item label="Tỉnh/Thành phố" required>
                                    <Select placeholder="Chọn Tỉnh/Thành phố" />
                                </Form.Item>
                                <Form.Item label="Quận/Huyện" required>
                                    <Select placeholder="Chọn Quận/Huyện" />
                                </Form.Item>
                                <Form.Item label="Ghi chú">
                                    <Input.TextArea />
                                </Form.Item>
                            </Form>
                        </Card>

                        <Card title="TỔNG TIỀN">
                            <Space direction="vertical" style={{ width: '100%' }}>
                                <div className={cx('total-section')}>
                                    <p>Tổng cộng: {totalPrice.toLocaleString()} đ</p>
                                    <p>Giảm giá Voucher: 0 đ</p>
                                    <p>Thành tiền: {totalPrice.toLocaleString()} đ</p>
                                    <p>(Giá đã bao gồm VAT)</p>
                                </div>

                                <Checkbox>Tôi đã đọc và đồng ý với các Điều kiện giao dịch chung của website</Checkbox>

                                <Space direction="vertical" style={{ width: '100%' }}>
                                    <Button type="primary" block>
                                        Thanh toán khi nhận hàng
                                    </Button>
                                    <Button type="default" block>
                                        Thanh toán qua MOMO
                                    </Button>
                                    <Button type="primary" block>
                                        Thanh toán qua VNPAY
                                    </Button>
                                </Space>
                            </Space>
                        </Card>
                    </div>
                </div>
            </main>
        </div>
    );
}

export default Cart;
