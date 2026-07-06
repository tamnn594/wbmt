import { Table, Button, Space, Modal, Form, Input, InputNumber, Upload, message, Tag } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, GiftOutlined } from '@ant-design/icons';
import { useEffect, useState } from 'react';
import {
    requestGetAllGifts,
    requestCreateGift,
    requestUpdateGift,
    requestDeleteGift,
    requestUploadImages,
} from '../../../../config/request';

function ManagerGifts() {
    const [gifts, setGifts] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingGift, setEditingGift] = useState(null);
    const [form] = Form.useForm();
    const [fileList, setFileList] = useState([]);

    const fetchGifts = async () => {
        try {
            const res = await requestGetAllGifts();
            setGifts(res.metadata || []);
        } catch (error) {
            console.error('Fetch gifts failed:', error);
        }
    };

    useEffect(() => {
        fetchGifts();
    }, []);

    const handleAdd = () => {
        setEditingGift(null);
        form.resetFields();
        setFileList([]);
        setIsModalOpen(true);
    };

    const handleEdit = (record) => {
        setEditingGift(record);
        form.setFieldsValue(record);
        if (record.image) {
            setFileList([
                {
                    uid: '-1',
                    name: 'image',
                    status: 'done',
                    url: record.image,
                },
            ]);
        } else {
            setFileList([]);
        }
        setIsModalOpen(true);
    };

    const handleDelete = (record) => {
        Modal.confirm({
            title: 'Xác nhận xóa',
            content: `Bạn có chắc chắn muốn xóa quà tặng "${record.name}"? Việc này có thể ảnh hưởng đến các sản phẩm đang sử dụng quà tặng này.`,
            okText: 'Xóa',
            okType: 'danger',
            cancelText: 'Hủy',
            onOk: async () => {
                await requestDeleteGift(record.id);
                message.success('Xóa quà tặng thành công');
                fetchGifts();
            },
        });
    };

    const handleModalOk = async () => {
        try {
            const values = await form.validateFields();
            let imageUrl = values.image || '';

            const newImage = fileList.find((file) => file.originFileObj);
            if (newImage) {
                const formData = new FormData();
                formData.append('images', newImage.originFileObj);
                const resImage = await requestUploadImages(formData);
                imageUrl = resImage.images[0];
            } else if (fileList.length > 0) {
                imageUrl = fileList[0].url;
            } else {
                imageUrl = '';
            }

            const dataToSave = { ...values, image: imageUrl };

            if (editingGift) {
                await requestUpdateGift({ ...dataToSave, id: editingGift.id });
                message.success('Cập nhật quà tặng thành công');
            } else {
                await requestCreateGift(dataToSave);
                message.success('Tạo quà tặng thành công');
            }
            setIsModalOpen(false);
            fetchGifts();
        } catch (error) {
            console.error('Validation Failed:', error);
        }
    };

    const uploadProps = {
        onRemove: () => {
            setFileList([]);
        },
        beforeUpload: (file) => {
            setFileList([{ ...file, originFileObj: file }]);
            return false;
        },
        fileList,
        maxCount: 1,
    };

    const columns = [
        {
            title: 'Ảnh',
            dataIndex: 'image',
            key: 'image',
            render: (img) =>
                img ? (
                    <img src={img} alt="gift" style={{ width: 50, height: 50, objectFit: 'cover', borderRadius: 4 }} />
                ) : (
                    <div style={{ width: 50, height: 50, background: '#f0f0f0', borderRadius: 4 }} />
                ),
        },
        {
            title: 'Tên quà tặng',
            dataIndex: 'name',
            key: 'name',
            render: (text) => <strong>{text}</strong>,
        },
        {
            title: 'Mô tả',
            dataIndex: 'description',
            key: 'description',
        },
        {
            title: 'Tồn kho',
            dataIndex: 'stock',
            key: 'stock',
            align: 'center',
            render: (stock) => {
                const count = stock ?? 0;
                let color = 'green';
                let label = `${count} cái`;
                if (count === 0) { color = 'red'; label = 'Hết hàng'; }
                else if (count <= 5) { color = 'orange'; }
                return <Tag color={color} style={{ fontWeight: 600, fontSize: 13 }}>{label}</Tag>;
            },
        },
        {
            title: 'Thao tác',
            key: 'action',
            render: (_, record) => (
                <Space>
                    <Button type="primary" icon={<EditOutlined />} onClick={() => handleEdit(record)}>
                        Sửa
                    </Button>
                    <Button danger icon={<DeleteOutlined />} onClick={() => handleDelete(record)}>
                        Xóa
                    </Button>
                </Space>
            ),
        },
    ];

    return (
        <div style={{ padding: 24, background: '#fff', borderRadius: 8, minHeight: '80vh' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                <h2>Thư viện Quà tặng</h2>
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
                    Thêm Quà Tặng Mới
                </Button>
            </div>

            <Table dataSource={gifts} columns={columns} rowKey="id" pagination={{ pageSize: 10 }} />

            <Modal
                title={editingGift ? 'Sửa Quà Tặng' : 'Thêm Quà Tặng Mới'}
                open={isModalOpen}
                onOk={handleModalOk}
                onCancel={() => setIsModalOpen(false)}
                okText="Lưu"
                cancelText="Hủy"
            >
                <Form form={form} layout="vertical">
                    <Form.Item label="Hình ảnh quà tặng">
                        <Upload {...uploadProps} listType="picture-card">
                            {fileList.length >= 1 ? null : (
                                <div>
                                    <PlusOutlined />
                                    <div style={{ marginTop: 8 }}>Tải ảnh</div>
                                </div>
                            )}
                        </Upload>
                    </Form.Item>

                    <Form.Item
                        name="name"
                        label="Tên quà tặng"
                        rules={[{ required: true, message: 'Vui lòng nhập tên quà tặng' }]}
                    >
                        <Input placeholder="VD: Balo Laptop Asus, Chuột Logitech..." />
                    </Form.Item>

                    <Form.Item
                        name="description"
                        label="Mô tả chi tiết"
                        rules={[{ required: true, message: 'Vui lòng nhập mô tả' }]}
                    >
                        <Input.TextArea rows={3} placeholder="Mô tả rõ ràng món quà..." />
                    </Form.Item>

                    <Form.Item
                        name="stock"
                        label="Số lượng tồn kho"
                        rules={[{ required: true, message: 'Vui lòng nhập số lượng' }]}
                        initialValue={0}
                    >
                        <InputNumber
                            min={0}
                            style={{ width: '100%' }}
                            placeholder="Nhập số lượng..."
                            addonAfter="cái"
                        />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
}

export default ManagerGifts;
