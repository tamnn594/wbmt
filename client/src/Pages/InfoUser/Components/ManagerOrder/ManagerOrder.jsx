import { Table, Tag, Space, Typography, Image, Button, Popconfirm, message } from 'antd';
import styles from './ManagerOrder.module.scss';
import classNames from 'classnames/bind';
import { useEffect, useState } from 'react';
import { requestCancelOrder, requestGetPayments } from '../../../../config/request';

const { Text } = Typography;
const cx = classNames.bind(styles);

function ManagerOrder() {
    const [orders, setOrders] = useState([]);

    const fetchData = async () => {
        const res = await requestGetPayments();
        setOrders(res.metadata);
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleCancelOrder = async (orderId) => {
        try {
            // Thêm API call để hủy đơn hàng ở đây
            // const res = await requestCancelOrder(orderId);
            const data = {
                orderId: orderId,
            };

            await requestCancelOrder(data);
            await fetchData();
            message.success('Hủy đơn hàng thành công');
            // Refresh danh sách đơn hàng
        } catch (error) {
            message.error('Không thể hủy đơn hàng');
        }
    };

    const columns = [
        {
            title: 'Mã đơn hàng',
            dataIndex: 'orderId',
            key: 'orderId',
            render: (text) => <Text strong>{text}</Text>,
        },
        {
            title: 'Ngày mua',
            dataIndex: 'orderDate',
            key: 'orderDate',
            render: (date) => new Date(date).toLocaleDateString('vi-VN'),
        },
        {
            title: 'Sản phẩm',
            dataIndex: 'products',
            key: 'products',
            render: (products) => (
                <Space direction="vertical">
                    {products.map((item, index) => (
                        <Space key={index} align="start">
                            <Image
                                src={item.images.split(',')[0]}
                                width={50}
                                height={50}
                                style={{ objectFit: 'cover' }}
                            />
                            <Space direction="vertical" size={0}>
                                <Text>{item.product.name}</Text>
                                <Text type="secondary">Số lượng: {item.quantity}</Text>
                            </Space>
                        </Space>
                    ))}
                </Space>
            ),
        },
        {
            title: 'Tổng tiền',
            dataIndex: 'totalAmount',
            key: 'totalAmount',
            render: (amount) => (
                <Text strong type="danger">
                    {new Intl.NumberFormat('vi-VN', {
                        style: 'currency',
                        currency: 'VND',
                    }).format(amount)}
                </Text>
            ),
        },
        {
            title: 'Trạng thái',
            dataIndex: 'status',
            key: 'status',
            render: (status) => {
                let color = 'blue';
                switch (status.toLowerCase()) {
                    case 'pending':
                        color = 'gold';
                        break;
                    case 'completed':
                        color = 'green';
                        break;
                    case 'cancelled':
                        color = 'red';
                        break;
                    default:
                        color = 'blue';
                }
                return <Tag color={color}>{status}</Tag>;
            },
        },
        {
            title: 'Hình thức thanh toán',
            dataIndex: 'typePayment',
            key: 'typePayment',
            render: (type) => <Tag color="blue">{type}</Tag>,
        },
        {
            title: 'Thao tác',
            key: 'action',
            render: (_, record) =>
                record.status.toLowerCase() === 'pending' && (
                    <Popconfirm
                        title="Hủy đơn hàng"
                        description="Bạn có chắc chắn muốn hủy đơn hàng này?"
                        onConfirm={() => handleCancelOrder(record.orderId)}
                        okText="Đồng ý"
                        cancelText="Hủy"
                    >
                        <Button type="primary" danger>
                            Hủy đơn
                        </Button>
                    </Popconfirm>
                ),
        },
    ];

    return (
        <div className={cx('manager-order')}>
            <h1>Đơn hàng của tôi</h1>
            <Table columns={columns} dataSource={orders} rowKey="orderId" pagination={{ pageSize: 5 }} />
        </div>
    );
}

export default ManagerOrder;
