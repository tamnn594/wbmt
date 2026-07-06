import { useEffect, useState } from 'react';
import {
    Table, Tag, Button, Modal, Form, Select, Input,
    Upload, Space, Typography, message, Descriptions,
    Image, Divider, Empty, Timeline
} from 'antd';
import {
    PlusOutlined, EyeOutlined,
    CheckCircleOutlined, CloseCircleOutlined, SyncOutlined, ToolOutlined, HistoryOutlined
} from '@ant-design/icons';
import {
    requestCreateWarranty,
    requestGetMyWarranties,
    requestUploadImages,
} from '../../../../config/request';

const { Option } = Select;
const { TextArea } = Input;
const { Text, Title } = Typography;

const STATUS_CONFIG = {
    active:     { color: 'cyan',  label: 'Đang bảo hành',  icon: <CheckCircleOutlined /> },
    pending:    { color: 'gold',  label: 'Chờ xử lý',     icon: <SyncOutlined spin /> },
    processing: { color: 'blue',  label: 'Đang xử lý',    icon: <SyncOutlined /> },
    resolved:   { color: 'green', label: 'Đã giải quyết', icon: <CheckCircleOutlined /> },
    rejected:   { color: 'red',   label: 'Từ chối',       icon: <CloseCircleOutlined /> },
};

const REASONS = [
    { value: 'hardware_error',    label: 'Lỗi phần cứng' },
    { value: 'screen_error',      label: 'Lỗi màn hình' },
    { value: 'battery_error',     label: 'Lỗi pin/nguồn' },
    { value: 'performance_issue', label: 'Hiệu năng kém' },
    { value: 'other',             label: 'Khác' },
];

function ManagerWarrantyUser() {
    const [warranties, setWarranties] = useState([]);
    const [loading, setLoading] = useState(false);
    const [claimModal, setClaimModal] = useState({ open: false, record: null });
    const [detailModal, setDetailModal] = useState({ open: false, record: null });
    const [form] = Form.useForm();
    const [fileList, setFileList] = useState([]);
    const [submitting, setSubmitting] = useState(false);

    const fetchWarranties = async () => {
        setLoading(true);
        try {
            const res = await requestGetMyWarranties();
            const rawData = res.metadata || [];
            
            // THUẬT TOÁN GỘP DỮ LIỆU ĐỂ TẠO LỊCH SỬ BẢO HÀNH
            const groupedData = [];
            const map = new Map();

            rawData.forEach(item => {
                const key = `${item.paymentId}_${item.productId}`;
                if (!map.has(key)) {
                    // Bản ghi mới nhất (vì backend trả về DESC) -> Làm record chính hiển thị trên bảng
                    const newItem = { ...item, history: [] };
                    // Nếu bản thân record mới nhất cũng là 1 yêu cầu sửa, ném luôn vào lịch sử
                    if (item.reason) { 
                        newItem.history.push(item);
                    }
                    map.set(key, newItem);
                    groupedData.push(newItem);
                } else {
                    // Các bản ghi cũ hơn cùng sản phẩm -> Ném vào lịch sử
                    const existing = map.get(key);
                    if (item.reason) {
                        existing.history.push(item);
                    }
                }
            });

            setWarranties(groupedData);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchWarranties(); }, []);

    const handleOpenClaim = (record) => {
        setClaimModal({ open: true, record });
        form.resetFields();
        setFileList([]);
    };

    const handleSubmitClaim = async () => {
        try {
            const values = await form.validateFields();
            setSubmitting(true);

            let imageUrls = '';
            if (fileList.length > 0) {
                const formData = new FormData();
                fileList.forEach((f) => { if (f.originFileObj) formData.append('images', f.originFileObj); });
                if (formData.has('images')) {
                    const res = await requestUploadImages(formData);
                    imageUrls = res.images.join(',');
                }
            }

            await requestCreateWarranty({
                warrantyId: claimModal.record.id,
                reason: values.reason,
                description: values.description,
                images: imageUrls || undefined,
            });

            message.success('Đã gửi yêu cầu bảo hành thành công!');
            setClaimModal({ open: false, record: null });
            form.resetFields();
            setFileList([]);
            await fetchWarranties();
        } catch (err) {
            const msg = err?.response?.data?.message || err.message || 'Có lỗi xảy ra';
            message.error(msg);
        } finally {
            setSubmitting(false);
        }
    };

    const columns = [
        {
            title: 'Sản phẩm',
            key: 'product',
            render: (_, r) => (
                <Space>
                    {r.product?.images && (
                        <img
                            src={r.product.images.split(',')[0]}
                            alt=""
                            style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 6 }}
                        />
                    )}
                    <div>
                        <Text strong style={{ fontSize: 13 }}>{r.product?.name || '—'}</Text>
                        <br />
                        <Text type="secondary" style={{ fontSize: 12 }}>Mã đơn: {r.paymentId?.slice(0, 12)}...</Text>
                    </div>
                </Space>
            ),
        },
        {
            title: 'Ngày mua',
            dataIndex: 'purchasedAt',
            render: (v) => new Date(v).toLocaleDateString('vi-VN'),
        },
        {
            title: 'Hết hạn BH',
            dataIndex: 'warrantyExpiredAt',
            render: (v) => {
                const expired = new Date(v) < new Date();
                return (
                    <span style={{ color: expired ? '#ff4d4f' : '#389e0d', fontWeight: 600 }}>
                        {new Date(v).toLocaleDateString('vi-VN')}
                    </span>
                );
            },
        },
        {
            title: 'Trạng thái',
            dataIndex: 'status',
            render: (s, r) => {
                const isExpired = new Date(r.warrantyExpiredAt) < new Date();
                
                // Ý 1: Nếu hết hạn bảo hành -> Tự động chuyển Hết bảo hành
                if (isExpired) {
                    return <Tag color="default">Hết bảo hành</Tag>;
                }

                // Ý 2: Nếu vừa mua / Đã giải quyết xong về active -> Không hiện gì hết
                if (s === 'active') {
                    return <span style={{ color: '#bfbfbf' }}>—</span>;
                }

                // Ý 3: Nếu đang chờ sửa -> Hiện chờ xử lý, đang xử lý
                const cfg = STATUS_CONFIG[s] || {};
                return (
                    <div>
                        <Tag color={cfg.color} icon={cfg.icon}>{cfg.label}</Tag>
                        {s === 'resolved' && r.estimatedCompletedAt && (
                            <div style={{ fontSize: 11, color: '#1d4ed8', marginTop: 3 }}>
                                📅 Dự kiến: {new Date(r.estimatedCompletedAt).toLocaleDateString('vi-VN')}
                            </div>
                        )}
                    </div>
                );
            },
        },
        {
            title: 'Thao tác',
            key: 'action',
            render: (_, r) => {
                const expired = new Date(r.warrantyExpiredAt) < new Date();
                return (
                    <Space>
                        <Button icon={<EyeOutlined />} onClick={() => setDetailModal({ open: true, record: r })}>
                            Chi tiết
                        </Button>
                        {/* Chỉ hiện yêu cầu sửa khi còn hạn và đang ở trạng thái active ban đầu */}
                        {r.status === 'active' && !expired && (
                            <Button
                                type="primary"
                                icon={<ToolOutlined />}
                                onClick={() => handleOpenClaim(r)}
                            >
                                Yêu cầu sửa
                            </Button>
                        )}
                    </Space>
                );
            },
        },
    ];

    return (
        <div style={{ padding: '0 8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: 20 }}>
                <Title level={4} style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <ToolOutlined /> Bảo hành sản phẩm
                </Title>
            </div>

            {warranties.length === 0 && !loading ? (
                <Empty
                    description={
                        <span>
                            Chưa có sản phẩm nào trong bảo hành.
                            <br />
                            <Text type="secondary" style={{ fontSize: 12 }}>
                                Bảo hành sẽ được tự động kích hoạt khi đơn hàng được giao thành công.
                            </Text>
                        </span>
                    }
                />
            ) : (
                <Table
                    dataSource={warranties}
                    columns={columns}
                    rowKey="id"
                    loading={loading}
                    pagination={{ pageSize: 8 }}
                />
            )}

            {/* Modal Gửi yêu cầu bảo hành */}
            <Modal
                title={`Yêu cầu bảo hành: ${claimModal.record?.product?.name || ''}`}
                open={claimModal.open}
                onOk={handleSubmitClaim}
                onCancel={() => { setClaimModal({ open: false, record: null }); form.resetFields(); setFileList([]); }}
                okText="Gửi yêu cầu"
                cancelText="Hủy"
                confirmLoading={submitting}
                width={560}
            >
                {claimModal.record && (
                    <div style={{ marginBottom: 16, padding: '8px 12px', background: '#f0f9ff', borderRadius: 6, border: '1px solid #bae6fd' }}>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                            Hết hạn bảo hành:{' '}
                            <Text strong style={{ color: '#0ea5e9' }}>
                                {new Date(claimModal.record.warrantyExpiredAt).toLocaleDateString('vi-VN')}
                            </Text>
                        </Text>
                    </div>
                )}
                <Form form={form} layout="vertical">
                    <Form.Item
                        name="reason"
                        label="Lý do bảo hành"
                        rules={[{ required: true, message: 'Vui lòng chọn lý do' }]}
                    >
                        <Select placeholder="Chọn lý do...">
                            {REASONS.map((r) => (
                                <Option key={r.value} value={r.value}>{r.label}</Option>
                            ))}
                        </Select>
                    </Form.Item>

                    <Form.Item
                        name="description"
                        label="Mô tả lỗi chi tiết"
                        rules={[{ required: true, message: 'Vui lòng mô tả lỗi' }]}
                    >
                        <TextArea rows={4} placeholder="Mô tả chi tiết tình trạng lỗi của sản phẩm..." />
                    </Form.Item>

                    <Form.Item label="Hình ảnh lỗi (tùy chọn)">
                        <Upload
                            listType="picture-card"
                            fileList={fileList}
                            beforeUpload={() => false}
                            onChange={({ fileList: fl }) => setFileList(fl)}
                            multiple
                        >
                            {fileList.length < 5 && (
                                <div>
                                    <PlusOutlined />
                                    <div style={{ marginTop: 8 }}>Tải ảnh</div>
                                </div>
                            )}
                        </Upload>
                        <Text type="secondary" style={{ fontSize: 12 }}>Tối đa 5 ảnh</Text>
                    </Form.Item>
                </Form>
            </Modal>

            {/* Modal Chi tiết */}
            <Modal
                title="Chi tiết bảo hành"
                open={detailModal.open}
                onCancel={() => setDetailModal({ open: false, record: null })}
                footer={[
                    <Button key="close" onClick={() => setDetailModal({ open: false, record: null })}>Đóng</Button>,
                ]}
                width={700}
            >
                {detailModal.record && (
                    <div>
                        <Descriptions bordered column={2} size="small" style={{ marginBottom: 24 }}>
                            <Descriptions.Item label="Sản phẩm" span={2}>
                                <Text strong>{detailModal.record.product?.name}</Text>
                            </Descriptions.Item>
                            <Descriptions.Item label="Mã đơn hàng" span={2}>
                                <Text code>{detailModal.record.paymentId}</Text>
                            </Descriptions.Item>
                            <Descriptions.Item label="Trạng thái">
                                {new Date(detailModal.record.warrantyExpiredAt) < new Date() ? (
                                    <Tag color="default">Hết bảo hành</Tag>
                                ) : detailModal.record.status === 'active' ? (
                                    <span style={{ color: '#8c8c8c' }}>Bình thường</span>
                                ) : (
                                    <Tag color={STATUS_CONFIG[detailModal.record.status]?.color}>
                                        {STATUS_CONFIG[detailModal.record.status]?.label}
                                    </Tag>
                                )}
                            </Descriptions.Item>
                            <Descriptions.Item label="Hết hạn BH">
                                <span style={{
                                    color: new Date(detailModal.record.warrantyExpiredAt) < new Date() ? '#ff4d4f' : '#389e0d',
                                    fontWeight: 600,
                                }}>
                                    {new Date(detailModal.record.warrantyExpiredAt).toLocaleDateString('vi-VN')}
                                </span>
                            </Descriptions.Item>
                        </Descriptions>

                        {/* HIỂN THỊ LỊCH SỬ NHIỀU LẦN BẢO HÀNH CỦA SẢN PHẨM NÀY */}
                        <Divider orientation="left"><HistoryOutlined /> Lịch sử yêu cầu bảo hành</Divider>
                        
                        {(!detailModal.record.history || detailModal.record.history.length === 0) ? (
                            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có lịch sử bảo hành nào" />
                        ) : (
                            <div style={{ maxHeight: 300, overflowY: 'auto', padding: '10px 5px' }}>
                                <Timeline>
                                    {detailModal.record.history.map((hist, index) => (
                                        <Timeline.Item 
                                            key={hist.id} 
                                            color={STATUS_CONFIG[hist.status]?.color || 'blue'}
                                        >
                                            <div style={{ marginBottom: 5 }}>
                                                <Text strong>{new Date(hist.createdAt).toLocaleDateString('vi-VN')} - </Text>
                                                <Tag color={STATUS_CONFIG[hist.status]?.color}>{STATUS_CONFIG[hist.status]?.label}</Tag>
                                            </div>
                                            <div style={{ fontSize: 13, color: '#555' }}>
                                                <div><b>Lý do:</b> {hist.reasonLabel}</div>
                                                <div><b>Mô tả:</b> {hist.description}</div>
                                                {hist.adminNote && (
                                                    <div style={{ color: '#1677ff', marginTop: 4 }}>
                                                        <b>Shop phản hồi:</b> {hist.adminNote}
                                                    </div>
                                                )}
                                                {hist.images && (
                                                    <div style={{ marginTop: 8 }}>
                                                        <Image.PreviewGroup>
                                                            <Space wrap>
                                                                {hist.images.split(',').map((img, i) => (
                                                                    <Image key={i} src={img} width={50} height={50} style={{ objectFit: 'cover', borderRadius: 4 }} />
                                                                ))}
                                                            </Space>
                                                        </Image.PreviewGroup>
                                                    </div>
                                                )}
                                            </div>
                                        </Timeline.Item>
                                    ))}
                                </Timeline>
                            </div>
                        )}
                    </div>
                )}
            </Modal>
        </div>
    );
}

export default ManagerWarrantyUser;