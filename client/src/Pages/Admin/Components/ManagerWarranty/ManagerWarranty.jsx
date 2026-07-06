import { useEffect, useState } from 'react';
import {
    Table, Tag, Button, Select, Modal, Image, Space,
    Input, Typography, Divider, Badge, Descriptions,
} from 'antd';
import { EyeOutlined, CheckCircleOutlined, CloseCircleOutlined, SyncOutlined } from '@ant-design/icons';
import { requestGetAllWarranties, requestUpdateWarrantyStatus } from '../../../../config/request';

const { Option } = Select;
const { TextArea } = Input;
const { Text, Title } = Typography;

const STATUS_CONFIG = {
    active:     { color: 'cyan',  label: 'Đang bảo hành',  icon: <CheckCircleOutlined /> },
    pending:    { color: 'gold',   label: 'Chờ xử lý',    icon: <SyncOutlined spin /> },
    processing: { color: 'blue',   label: 'Đang xử lý',   icon: <SyncOutlined /> },
    resolved:   { color: 'green',  label: 'Đã giải quyết', icon: <CheckCircleOutlined /> },
    rejected:   { color: 'red',    label: 'Từ chối',       icon: <CloseCircleOutlined /> },
};

const REASON_LABELS = {
    hardware_error:    'Lỗi phần cứng',
    screen_error:      'Lỗi màn hình',
    battery_error:     'Lỗi pin/nguồn',
    performance_issue: 'Hiệu năng kém',
    other:             'Khác',
};

function ManagerWarranty() {
    const [warranties, setWarranties] = useState([]);
    const [loading, setLoading] = useState(false);
    const [filterStatus, setFilterStatus] = useState('all');
    const [detailModal, setDetailModal] = useState({ open: false, record: null });
    const [updateModal, setUpdateModal] = useState({ open: false, record: null });
    const [newStatus, setNewStatus] = useState('');
    const [adminNote, setAdminNote] = useState('');
    const [updating, setUpdating] = useState(false);

    const fetchWarranties = async () => {
        setLoading(true);
        try {
            const res = await requestGetAllWarranties();
            setWarranties(res.metadata || []);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchWarranties(); }, []);

    const filtered = filterStatus === 'all'
        ? warranties
        : warranties.filter((w) => w.status === filterStatus);

    const handleOpenUpdate = (record) => {
        setUpdateModal({ open: true, record });
        setNewStatus(record.status);
        setAdminNote(record.adminNote || '');
    };

    const handleUpdateStatus = async () => {
        if (!newStatus) return;
        setUpdating(true);
        try {
            await requestUpdateWarrantyStatus({
                id: updateModal.record.id,
                status: newStatus,
                adminNote,
            });
            await fetchWarranties();
            setUpdateModal({ open: false, record: null });
        } catch (e) {
            console.error(e);
        } finally {
            setUpdating(false);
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
                    <Text strong style={{ fontSize: 13 }}>{r.product?.name || '—'}</Text>
                </Space>
            ),
        },
        {
            title: 'Khách hàng',
            key: 'user',
            render: (_, r) => (
                <div>
                    <Text strong>{r.user?.fullName || '—'}</Text>
                    <br />
                    <Text type="secondary" style={{ fontSize: 12 }}>{r.user?.phone || r.user?.email}</Text>
                </div>
            ),
        },
        {
            title: 'Lý do',
            dataIndex: 'reason',
            render: (v) => REASON_LABELS[v] || v,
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
            render: (s) => {
                const cfg = STATUS_CONFIG[s] || {};
                return <Tag color={cfg.color} icon={cfg.icon}>{cfg.label}</Tag>;
            },
        },
        {
            title: 'Dự kiến hoàn thành',
            dataIndex: 'estimatedCompletedAt',
            render: (v) => {
                if (!v) return <Text type="secondary" style={{ fontSize: 12 }}>Chưa xác định</Text>;
                const isPast = new Date(v) < new Date();
                return (
                    <div>
                        <span style={{ color: isPast ? '#ff4d4f' : '#1677ff', fontWeight: 600 }}>
                            {new Date(v).toLocaleDateString('vi-VN')}
                        </span>
                        {isPast && <div style={{ fontSize: 11, color: '#ff4d4f' }}>Đã quá hạn</div>}
                    </div>
                );
            },
        },
        {
            title: 'Thao tác',
            key: 'action',
            render: (_, r) => (
                <Space>
                    <Button
                        icon={<EyeOutlined />}
                        onClick={() => setDetailModal({ open: true, record: r })}
                    >
                        Chi tiết
                    </Button>
                    <Button
                        type="primary"
                        onClick={() => handleOpenUpdate(r)}
                    >
                        Cập nhật
                    </Button>
                </Space>
            ),
        },
    ];

    return (
        <div style={{ padding: 24, background: '#fff', borderRadius: 8, minHeight: '80vh' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <Title level={4} style={{ margin: 0 }}>Quản lý Bảo hành</Title>
                <Space>
                    <span>Lọc trạng thái:</span>
                    <Select value={filterStatus} onChange={setFilterStatus} style={{ width: 180 }}>
                        <Option value="all">Tất cả</Option>
                        <Option value="active">Đang bảo hành</Option>
                        <Option value="pending">Chờ xử lý</Option>
                        <Option value="processing">Đang xử lý</Option>
                        <Option value="resolved">Đã giải quyết</Option>
                        <Option value="rejected">Từ chối</Option>
                    </Select>
                    <Badge count={warranties.filter((w) => w.status === 'pending').length} showZero={false}>
                        <Button onClick={fetchWarranties}>Làm mới</Button>
                    </Badge>
                </Space>
            </div>

            <Table
                dataSource={filtered}
                columns={columns}
                rowKey="id"
                loading={loading}
                pagination={{ pageSize: 10 }}
            />

            {/* Modal Chi tiết */}
            <Modal
                title="Chi tiết yêu cầu bảo hành"
                open={detailModal.open}
                onCancel={() => setDetailModal({ open: false, record: null })}
                footer={null}
                width={700}
            >
                {detailModal.record && (
                    <div>
                        <Descriptions bordered column={2} size="small">
                            <Descriptions.Item label="Sản phẩm" span={2}>
                                <Text strong>{detailModal.record.product?.name}</Text>
                            </Descriptions.Item>
                            <Descriptions.Item label="Khách hàng">
                                {detailModal.record.user?.fullName}
                            </Descriptions.Item>
                            <Descriptions.Item label="SĐT/Email">
                                {detailModal.record.user?.phone || detailModal.record.user?.email}
                            </Descriptions.Item>
                            <Descriptions.Item label="Mã đơn hàng">
                                <Text code>{detailModal.record.paymentId}</Text>
                            </Descriptions.Item>
                            <Descriptions.Item label="Lý do">
                                {REASON_LABELS[detailModal.record.reason] || detailModal.record.reason}
                            </Descriptions.Item>
                            <Descriptions.Item label="Ngày mua">
                                {new Date(detailModal.record.purchasedAt).toLocaleDateString('vi-VN')}
                            </Descriptions.Item>
                            <Descriptions.Item label="Hết hạn BH">
                                {new Date(detailModal.record.warrantyExpiredAt).toLocaleDateString('vi-VN')}
                            </Descriptions.Item>
                            <Descriptions.Item label="Trạng thái">
                                <Tag color={STATUS_CONFIG[detailModal.record.status]?.color}>
                                    {STATUS_CONFIG[detailModal.record.status]?.label}
                                </Tag>
                            </Descriptions.Item>
                            <Descriptions.Item label="Ghi chú admin" span={2}>
                                {detailModal.record.adminNote || <Text type="secondary">Chưa có ghi chú</Text>}
                            </Descriptions.Item>
                            {detailModal.record.estimatedCompletedAt && (
                                <Descriptions.Item label="Dự kiến hoàn thành" span={2}>
                                    <div style={{
                                        display: 'inline-flex', alignItems: 'center', gap: 8,
                                        background: '#eff6ff', border: '1px solid #bfdbfe',
                                        borderRadius: 6, padding: '4px 12px',
                                    }}>
                                        <span style={{ fontSize: 16 }}>📅</span>
                                        <span style={{ color: '#1d4ed8', fontWeight: 700 }}>
                                            {new Date(detailModal.record.estimatedCompletedAt).toLocaleDateString('vi-VN')}
                                        </span>
                                        <span style={{ color: '#6b7280', fontSize: 12 }}>(14 ngày kể từ ngày giải quyết)</span>
                                    </div>
                                </Descriptions.Item>
                            )}
                            <Descriptions.Item label="Mô tả lỗi" span={2}>
                                {detailModal.record.description}
                            </Descriptions.Item>
                        </Descriptions>

                        {detailModal.record.images && (
                            <>
                                <Divider orientation="left">Hình ảnh lỗi</Divider>
                                <Image.PreviewGroup>
                                    <Space wrap>
                                        {detailModal.record.images.split(',').map((img, i) => (
                                            <Image key={i} src={img} width={120} height={120} style={{ objectFit: 'cover', borderRadius: 6 }} />
                                        ))}
                                    </Space>
                                </Image.PreviewGroup>
                            </>
                        )}
                    </div>
                )}
            </Modal>

            {/* Modal Cập nhật trạng thái */}
            <Modal
                title="Cập nhật trạng thái bảo hành"
                open={updateModal.open}
                onOk={handleUpdateStatus}
                onCancel={() => setUpdateModal({ open: false, record: null })}
                okText="Lưu"
                cancelText="Hủy"
                confirmLoading={updating}
            >
                <div style={{ marginBottom: 16 }}>
                    <label style={{ fontWeight: 600, display: 'block', marginBottom: 8 }}>Trạng thái</label>
                    <Select value={newStatus} onChange={setNewStatus} style={{ width: '100%' }}>
                        <Option value="active">Đang bảo hành</Option>
                        <Option value="pending">Chờ xử lý</Option>
                        <Option value="processing">Đang xử lý</Option>
                        <Option value="resolved">Đã giải quyết</Option>
                        <Option value="rejected">Từ chối</Option>
                    </Select>
                </div>
                <div>
                    <label style={{ fontWeight: 600, display: 'block', marginBottom: 8 }}>Ghi chú xử lý</label>
                    <TextArea
                        rows={4}
                        value={adminNote}
                        onChange={(e) => setAdminNote(e.target.value)}
                        placeholder="Nhập ghi chú cho khách hàng..."
                    />
                </div>
                {newStatus === 'resolved' && (
                    <div style={{
                        marginTop: 12, padding: '8px 12px',
                        background: '#eff6ff', border: '1px solid #bfdbfe',
                        borderRadius: 6, display: 'flex', alignItems: 'center', gap: 8,
                    }}>
                        <span style={{ fontSize: 16 }}>📅</span>
                        <span style={{ fontSize: 13, color: '#1d4ed8' }}>
                            Dự kiến hoàn thành:{' '}
                            <strong>
                                {(() => {
                                    const d = new Date();
                                    d.setDate(d.getDate() + 14);
                                    return d.toLocaleDateString('vi-VN');
                                })()}
                            </strong>
                            {' '}(14 ngày kể từ hôm nay)
                        </span>
                    </div>
                )}
            </Modal>
        </div>
    );
}

export default ManagerWarranty;
