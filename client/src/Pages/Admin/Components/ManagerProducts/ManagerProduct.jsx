import { Table, Button, Space, Modal, Form, Input, InputNumber, Upload, Select, message } from 'antd';

import { PlusOutlined, EditOutlined, DeleteOutlined, MinusCircleOutlined } from '@ant-design/icons';
import { useEffect, useState } from 'react';

import { Editor } from '@tinymce/tinymce-react';

import styles from './ManagerProduct.module.scss';
import classNames from 'classnames/bind';
import {
    requestCreateProduct,
    requestGetCategory,
    requestGetProducts,
    requestUploadImages,
    requestUpdateProduct,
    requestDeleteProduct,
    requestGetAllGifts,
    requestSaveProductGifts,
} from '../../../../config/request';
import { socket } from '../../../../config/socket';

const cx = classNames.bind(styles);
const { Search } = Input;

// Gợi ý thuộc tính mặc định theo từng loại sản phẩm
const DEFAULT_ATTRIBUTES = {
    pc: [
        { key: 'CPU', value: '' },
        { key: 'Mainboard', value: '' },
        { key: 'RAM', value: '' },
        { key: 'Ổ cứng', value: '' },
        { key: 'Card đồ họa', value: '' },
        { key: 'Nguồn', value: '' },
        { key: 'Case', value: '' },
        { key: 'Tản nhiệt', value: '' },
    ],
    cpu: [
        { key: 'Socket', value: '' },
        { key: 'Số nhân', value: '' },
        { key: 'Số luồng', value: '' },
        { key: 'Xung nhịp cơ bản', value: '' },
        { key: 'Xung nhịp tối đa', value: '' },
        { key: 'Cache', value: '' },
        { key: 'TDP', value: '' },
    ],
    mainboard: [
        { key: 'Socket', value: '' },
        { key: 'Chipset', value: '' },
        { key: 'Form factor', value: '' },
        { key: 'Khe RAM', value: '' },
        { key: 'RAM tối đa', value: '' },
        { key: 'Khe M.2', value: '' },
    ],
    ram: [
        { key: 'Dung lượng', value: '' },
        { key: 'Loại RAM', value: '' },
        { key: 'Tốc độ', value: '' },
        { key: 'Độ trễ', value: '' },
    ],
    ssd: [
        { key: 'Dung lượng', value: '' },
        { key: 'Giao tiếp', value: '' },
        { key: 'Tốc độ đọc', value: '' },
        { key: 'Tốc độ ghi', value: '' },
        { key: 'Form factor', value: '' },
    ],
    hdd: [
        { key: 'Dung lượng', value: '' },
        { key: 'Tốc độ quay', value: '' },
        { key: 'Giao tiếp', value: '' },
        { key: 'Cache', value: '' },
    ],
    gpu: [
        { key: 'Chip GPU', value: '' },
        { key: 'VRAM', value: '' },
        { key: 'Loại VRAM', value: '' },
        { key: 'Tốc độ GPU', value: '' },
        { key: 'Kết nối', value: '' },
        { key: 'TDP', value: '' },
    ],
    vga: [
        { key: 'Chip GPU', value: '' },
        { key: 'VRAM', value: '' },
        { key: 'Loại VRAM', value: '' },
        { key: 'Tốc độ GPU', value: '' },
    ],
    power: [
        { key: 'Công suất', value: '' },
        { key: 'Chứng nhận', value: '' },
        { key: 'Modular', value: '' },
        { key: 'Kết nối', value: '' },
    ],
    cooler: [
        { key: 'Loại tản nhiệt', value: '' },
        { key: 'TDP hỗ trợ', value: '' },
        { key: 'Socket hỗ trợ', value: '' },
        { key: 'Kích thước quạt', value: '' },
    ],
    case: [
        { key: 'Form factor', value: '' },
        { key: 'Mainboard hỗ trợ', value: '' },
        { key: 'Kích thước', value: '' },
        { key: 'Vị trí quạt', value: '' },
    ],
    monitor: [
        { key: 'Kích thước', value: '' },
        { key: 'Độ phân giải', value: '' },
        { key: 'Tần số quét', value: '' },
        { key: 'Tấm nền', value: '' },
        { key: 'Thời gian phản hồi', value: '' },
        { key: 'Kết nối', value: '' },
    ],
    keyboard: [
        { key: 'Loại switch', value: '' },
        { key: 'Kết nối', value: '' },
        { key: 'Layout', value: '' },
        { key: 'Đèn nền', value: '' },
    ],
    mouse: [
        { key: 'DPI', value: '' },
        { key: 'Kết nối', value: '' },
        { key: 'Số nút', value: '' },
        { key: 'Cảm biến', value: '' },
    ],
    headset: [
        { key: 'Driver', value: '' },
        { key: 'Kết nối', value: '' },
        { key: 'Tần số đáp ứng', value: '' },
        { key: 'Micro', value: '' },
    ],
    laptop: [
        { key: 'Bộ vi xử lý (CPU)', value: '' },
        { key: 'Bộ nhớ RAM', value: '' },
        { key: 'Ổ cứng lưu trữ', value: '' },
        { key: 'Card đồ họa (VGA)', value: '' },
        { key: 'Màn hình', value: '' },
        { key: 'Dung lượng Pin', value: '' },
        { key: 'Trọng lượng', value: '' },
    ],
    camera: [
        { key: 'Độ phân giải', value: '' },
        { key: 'Cảm biến hình ảnh', value: '' },
        { key: 'Ống kính', value: '' },
        { key: 'Tầm nhìn ban đêm', value: '' },
        { key: 'Kết nối', value: '' },
        { key: 'Tiêu chuẩn chống nước', value: '' },
    ],
    pmbq: [
        { key: 'Thời hạn bản quyền', value: '' }, 
        { key: 'Số thiết bị hỗ trợ', value: '' }, 
        { key: 'Hình thức cấp phép', value: '' }, 
        { key: 'Hệ điều hành hỗ trợ', value: '' }, 
        { key: 'Loại người dùng', value: '' },
        { key: 'Phân loại phần mềm', value: '' }, 
    ],
};

function ManagerProduct() {
    const [form] = Form.useForm();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [fileList, setFileList] = useState([]);
    const [editorContent, setEditorContent] = useState('');
    const [productType, setProductType] = useState('pc');
    const [searchKeyword, setSearchKeyword] = useState('');
    const [attributes, setAttributes] = useState([]);
    const [gifts, setGifts] = useState([]); // danh sách giftIds đã chọn
    const [masterGifts, setMasterGifts] = useState([]);

    useEffect(() => {
        const fetchMasterGifts = async () => {
            try {
                const res = await requestGetAllGifts();
                setMasterGifts(res.metadata || []);
            } catch (error) {}
        };
        fetchMasterGifts();
    }, []);

    const [categories, setCategories] = useState([]);

    useEffect(() => {
        const fetchCategories = async () => {
            const categories = await requestGetCategory();
            setCategories(categories);
        };
        fetchCategories();
    }, []);

    const [products, setProducts] = useState([]);
    const fetchProducts = async () => {
        const products = await requestGetProducts();
        setProducts(products.metadata);
    };
    useEffect(() => {
        fetchProducts();
    }, []);

    // Lắng nghe sự kiện socket cập nhật tồn kho
    useEffect(() => {
        const handleInventoryUpdate = (data) => {
            setProducts((prev) =>
                prev.map((p) => (p.id == data.productId ? { ...p, stock: data.newStock } : p))
            );
        };

        socket.on('inventory_updated', handleInventoryUpdate);
        return () => {
            socket.off('inventory_updated', handleInventoryUpdate);
        };
    }, []);

    // Filter products based on search keyword
    const filteredProducts = products.filter(
        (product) =>
            product.name.toLowerCase().includes(searchKeyword.toLowerCase()) ||
            (product.description && product.description.toLowerCase().includes(searchKeyword.toLowerCase())),
    );

    const handleSearch = (value) => {
        setSearchKeyword(value);
    };

    // Khi chọn loại sản phẩm → tự động điền thuộc tính gợi ý
    const handleComponentTypeChange = (value) => {
        setProductType(value);
        const suggestions = DEFAULT_ATTRIBUTES[value] || [];
        setAttributes(suggestions.map((a) => ({ ...a })));
    };

    const handleAdd = () => {
        setEditingProduct(null);
        form.resetFields();
        setFileList([]);
        setEditorContent('');
        setProductType('pc');
        setAttributes(DEFAULT_ATTRIBUTES['pc'].map((a) => ({ ...a })));
        setGifts([]);
        setIsModalOpen(true);
    };

    const handleEdit = async (record) => {
        setEditingProduct(record);
        setProductType(record.componentType || 'pc');

        form.setFieldsValue({
            name: record.name,
            price: record.price,
            discount: record.discount || 0,
            stock: record.stock,
            warrantyMonths: record.warrantyMonths || 0,
            category: categories.find((item) => item.id === record.categoryId)?.id,
            description: record.description,
            componentType: record.componentType,
            id: record.id,
        });

        // Load attributes từ record
        const existingAttrs = record.attributes || [];
        setAttributes(
            existingAttrs.length > 0
                ? existingAttrs.map((a) => ({ key: a.key, value: a.value }))
                : (DEFAULT_ATTRIBUTES[record.componentType] || []).map((a) => ({ ...a })),
        );

        // Set images
        if (record.images) {
            const imageList = Array.isArray(record.images) ? record.images : record.images.split(',');
            setFileList(
                imageList.map((img, index) => ({
                    uid: `-${index}`,
                    name: `image-${index}`,
                    status: 'done',
                    url: img,
                })),
            );
        }

        // Load gifts nếu đang edit
        if (record.gifts) {
            setGifts(record.gifts.map((g) => g.id));
        } else {
            setGifts([]);
        }

        setEditorContent(record.description || '');
        setIsModalOpen(true);
    };

    const handleDelete = (record) => {
        Modal.confirm({
            title: 'Xác nhận xóa',
            content: `Bạn có chắc chắn muốn xóa sản phẩm "${record.name}"?`,
            okText: 'Xóa',
            okType: 'danger',
            cancelText: 'Hủy',
            onOk: async () => {
                await requestDeleteProduct(record.id);
                await fetchProducts();
                message.success('Đã xóa sản phẩm');
            },
        });
    };

    const handleModalOk = async () => {
        form.validateFields()
            .then(async (values) => {
                let imageUrls = [];

                const newImages = fileList.filter((file) => file.originFileObj);
                if (newImages.length > 0) {
                    const formData = new FormData();
                    newImages.forEach((file) => {
                        formData.append('images', file.originFileObj);
                    });
                    const resImages = await requestUploadImages(formData);
                    const existingImages = fileList.filter((file) => !file.originFileObj).map((file) => file.url);
                    imageUrls = [...existingImages, ...resImages.images];
                } else {
                    imageUrls = fileList.map((file) => file.url);
                }

                const data = {
                    ...values,
                    description: editorContent,
                    images: imageUrls.join(','),
                    componentType: productType,
                    attributes: attributes.filter((a) => a.key && a.value),
                    warrantyMonths: values.warrantyMonths || 0,
                };

                if (editingProduct) {
                    await requestUpdateProduct({
                        ...data,
                        category: values.category,
                        id: editingProduct.id,
                    });
                    // Lưu quà tặng
                    await requestSaveProductGifts({ productId: editingProduct.id, giftIds: gifts });
                } else {
                    const created = await requestCreateProduct(data);
                    // Lưu quà tặng cho sản phẩm mới
                    if (created?.metadata?.id) {
                        await requestSaveProductGifts({ productId: created.metadata.id, giftIds: gifts });
                    }
                }

                await fetchProducts();
                form.resetFields();
                setFileList([]);
                setEditorContent('');
                setAttributes([]);
                message.success(`${editingProduct ? 'Cập nhật' : 'Thêm'} sản phẩm thành công`);
                setIsModalOpen(false);
            })
            .catch((info) => {
                console.log('Validate Failed:', info);
                message.error(info?.response?.data?.message || 'Có lỗi xảy ra');
            });
    };

    // Thêm một thuộc tính mới rỗng
    const addAttribute = () => {
        setAttributes([...attributes, { key: '', value: '' }]);
    };

    // Xóa thuộc tính theo index
    const removeAttribute = (index) => {
        const updated = attributes.filter((_, i) => i !== index);
        setAttributes(updated);
    };

    // Cập nhật key hoặc value của thuộc tính
    const updateAttribute = (index, field, val) => {
        const updated = [...attributes];
        updated[index][field] = val;
        setAttributes(updated);
    };

    const columns = [
        {
            title: 'Ảnh sản phẩm',
            dataIndex: 'images',
            key: 'images',
            render: (images) => (
                <img
                    src={images.split(',')[0]}
                    alt="product"
                    style={{ width: '100px', height: '100px', borderRadius: '10px', objectFit: 'cover' }}
                />
            ),
        },
        {
            title: 'Tên sản phẩm',
            dataIndex: 'name',
            key: 'name',
        },
        {
            title: 'Giá',
            dataIndex: 'price',
            key: 'price',
            render: (price) => `${price.toLocaleString('vi-VN')} VNĐ`,
        },
        {
            title: 'Loại',
            dataIndex: 'componentType',
            key: 'componentType',
            render: (type) => type?.toUpperCase(),
        },
        {
            title: 'Kho',
            dataIndex: 'stock',
            key: 'stock',
        },
        {
            title: 'Bảo hành',
            dataIndex: 'warrantyMonths',
            key: 'warrantyMonths',
            render: (months) =>
                months > 0 ? (
                    <span style={{ color: '#389e0d', fontWeight: 600 }}>{months} tháng</span>
                ) : (
                    <span style={{ color: '#bfbfbf' }}>Không</span>
                ),
        },
        {
            title: 'Quà tặng',
            key: 'gifts',
            render: (_, record) => {
                const count = record.gifts ? record.gifts.length : 0;
                return count > 0 ? (
                    <span style={{ color: '#d46b08', fontWeight: 600 }}>{count} quà tặng</span>
                ) : (
                    <span style={{ color: '#bfbfbf' }}>Không</span>
                );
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

    const uploadProps = {
        onRemove: (file) => {
            const index = fileList.indexOf(file);
            const newFileList = fileList.slice();
            newFileList.splice(index, 1);
            setFileList(newFileList);
        },
        beforeUpload: () => false,
        onChange: (info) => {
            setFileList(info.fileList);
        },
        fileList,
        multiple: true,
    };

    return (
        <div className={cx('wrapper')}>
            <div className={cx('header')}>
                <h2>Quản lý sản phẩm</h2>
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
                    Thêm sản phẩm
                </Button>
            </div>

            <div className={cx('search-container')} style={{ marginBottom: '20px' }}>
                <Search
                    placeholder="Tìm kiếm sản phẩm..."
                    allowClear
                    enterButton
                    size="large"
                    onSearch={handleSearch}
                    onChange={(e) => handleSearch(e.target.value)}
                    style={{ maxWidth: '500px' }}
                />
            </div>

            <Table columns={columns} dataSource={filteredProducts} rowKey="id" />

            <Modal
                title={editingProduct ? 'Sửa sản phẩm' : 'Thêm sản phẩm mới'}
                open={isModalOpen}
                onOk={handleModalOk}
                onCancel={() => setIsModalOpen(false)}
                width={800}
                okText={editingProduct ? 'Cập nhật' : 'Thêm mới'}
                cancelText="Hủy"
            >
                <Form form={form} layout="vertical" className={cx('form')}>
                    <Form.Item
                        name="componentType"
                        label="Loại sản phẩm"
                        rules={[{ required: true, message: 'Vui lòng chọn loại sản phẩm!' }]}
                        initialValue="pc"
                    >
                        <Select onChange={handleComponentTypeChange}>
                            <Select.Option value="pc">PC</Select.Option>
                            <Select.Option value="cpu">CPU</Select.Option>
                            <Select.Option value="mainboard">Main</Select.Option>
                            <Select.Option value="ram">RAM</Select.Option>
                            <Select.Option value="hdd">Ổ cứng HDD</Select.Option>
                            <Select.Option value="ssd">Ổ cứng SSD</Select.Option>
                            <Select.Option value="gpu">GPU</Select.Option>
                            <Select.Option value="vga">VGA</Select.Option>
                            <Select.Option value="power">Nguồn</Select.Option>
                            <Select.Option value="case">Case</Select.Option>
                            <Select.Option value="cooler">Tản nhiệt</Select.Option>
                            <Select.Option value="monitor">Màn hình</Select.Option>
                            <Select.Option value="keyboard">Bàn phím</Select.Option>
                            <Select.Option value="mouse">Chuột</Select.Option>
                            <Select.Option value="headset">Tai nghe</Select.Option>
                            <Select.Option value="laptop">Laptop</Select.Option>
                            <Select.Option value="camera">Camera</Select.Option>
                            <Select.Option value="pmbq">PMBQ</Select.Option>
                        </Select>
                    </Form.Item>

                    <div className={cx('form-row')}>
                        <Form.Item
                            name="name"
                            label="Tên sản phẩm"
                            rules={[{ required: true, message: 'Vui lòng nhập tên sản phẩm!' }]}
                        >
                            <Input />
                        </Form.Item>

                        <Form.Item label="Mã sản phẩm" name="productCode" rules={[{ required: true, message: 'Vui lòng nhập mã sản phẩm!' }]}>
                            <Input placeholder="VD: LAP-MSI-01, CPU-I5..." style={{ textTransform: 'uppercase' }} />
                        </Form.Item>

                        <Form.Item name="price" label="Giá" rules={[{ required: true, message: 'Vui lòng nhập giá!' }]}>
                            <InputNumber
                                style={{ width: '100%' }}
                                formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                                parser={(value) => value.replace(/,/g, '')}
                                addonAfter="VNĐ"
                            />
                        </Form.Item>

                        <Form.Item
                            name="discount"
                            label="Giảm giá (%)"
                            rules={[{ required: true, message: 'Vui lòng nhập % giảm giá!' }]}
                            initialValue={0}
                        >
                            <InputNumber
                                style={{ width: '100%' }}
                                min={0}
                                max={100}
                                formatter={(value) => `${value}%`}
                                parser={(value) => value.replace('%', '')}
                            />
                        </Form.Item>
                    </div>

                    <div className={cx('form-row')}>
                        <Form.Item
                            name="category"
                            label="Danh mục"
                            rules={[{ required: true, message: 'Vui lòng chọn danh mục!' }]}
                        >
                            <Select>
                                {categories.map((item) => (
                                    <Select.Option key={item.id} value={item.id}>
                                        {item.name}
                                    </Select.Option>
                                ))}
                            </Select>
                        </Form.Item>

                        <Form.Item
                            name="stock"
                            label="Số lượng trong kho"
                            rules={[{ required: true, message: 'Vui lòng nhập số lượng!' }]}
                        >
                            <InputNumber style={{ width: '100%' }} min={0} />
                        </Form.Item>

                        <Form.Item
                            name="warrantyMonths"
                            label="Bảo hành (tháng)"
                            initialValue={0}
                            rules={[{ required: true, message: 'Vui lòng nhập thời gian bảo hành!' }]}
                        >
                            <InputNumber style={{ width: '100%' }} min={0} addonAfter="tháng" />
                        </Form.Item>
                    </div>

                    <Form.Item
                        name="description"
                        label="Mô tả"
                        rules={[{ required: true, message: 'Vui lòng nhập mô tả!' }]}
                    >
                        <Editor
                            apiKey="hfm046cu8943idr5fja0r5l2vzk9l8vkj5cp3hx2ka26l84x"
                            init={{
                                plugins:
                                    'anchor autolink charmap codesample emoticons image link lists media searchreplace table visualblocks wordcount',
                                toolbar:
                                    'undo redo | blocks fontfamily fontsize | bold italic underline strikethrough | link image media table | align lineheight | numlist bullist indent outdent | emoticons charmap | removeformat',
                            }}
                            initialValue={editorContent || ''}
                            onEditorChange={(content) => {
                                setEditorContent(content);
                                form.setFieldsValue({ description: content });
                            }}
                        />
                    </Form.Item>

                    <Form.Item
                        name="images"
                        label="Hình ảnh"
                        rules={[
                            {
                                required: !editingProduct,
                                message: 'Vui lòng tải lên ít nhất 1 hình ảnh!',
                            },
                        ]}
                    >
                        <Upload {...uploadProps} listType="picture-card">
                            <div>
                                <PlusOutlined />
                                <div style={{ marginTop: 8 }}>Tải ảnh</div>
                            </div>
                        </Upload>
                    </Form.Item>

                    {/* Thông số kỹ thuật - Dynamic Attributes */}
                    <div style={{ marginBottom: 16 }}>
                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                marginBottom: 12,
                            }}
                        >
                            <label style={{ fontWeight: 600, fontSize: 14 }}>
                                Thông số kỹ thuật
                                <span style={{ color: '#999', fontWeight: 400, marginLeft: 8, fontSize: 12 }}>
                                    (đã gợi ý theo loại sản phẩm)
                                </span>
                            </label>
                            <Button
                                type="dashed"
                                icon={<PlusOutlined />}
                                onClick={addAttribute}
                                size="small"
                            >
                                Thêm thuộc tính
                            </Button>
                        </div>

                        {attributes.length === 0 && (
                            <div
                                style={{
                                    color: '#999',
                                    fontSize: 13,
                                    textAlign: 'center',
                                    padding: '12px',
                                    border: '1px dashed #d9d9d9',
                                    borderRadius: 6,
                                }}
                            >
                                Chưa có thuộc tính nào. Nhấn "Thêm thuộc tính" để thêm.
                            </div>
                        )}

                        {attributes.map((attr, index) => (
                            <div
                                key={index}
                                style={{
                                    display: 'flex',
                                    gap: 8,
                                    marginBottom: 8,
                                    alignItems: 'center',
                                }}
                            >
                                <Input
                                    placeholder="Tên thuộc tính (VD: CPU, RAM...)"
                                    value={attr.key}
                                    onChange={(e) => updateAttribute(index, 'key', e.target.value)}
                                    style={{ flex: 1 }}
                                />
                                <Input
                                    placeholder="Giá trị (VD: Intel i9-14900K)"
                                    value={attr.value}
                                    onChange={(e) => updateAttribute(index, 'value', e.target.value)}
                                    style={{ flex: 2 }}
                                />
                                <Button
                                    type="text"
                                    danger
                                    icon={<MinusCircleOutlined />}
                                    onClick={() => removeAttribute(index)}
                                />
                            </div>
                        ))}
                    </div>

                    {/* Quà tặng kèm */}
                    <div style={{ marginBottom: 16 }}>
                        <label style={{ fontWeight: 600, fontSize: 14, display: 'block', marginBottom: 8 }}>
                            Quà tặng kèm
                        </label>
                        <Select
                            mode="multiple"
                            allowClear
                            placeholder="Chọn quà tặng kèm cho sản phẩm"
                            value={gifts}
                            onChange={(vals) => setGifts(vals)}
                            style={{ width: '100%' }}
                            options={masterGifts.map((g) => ({
                                value: g.id,
                                label: `[Tặng kèm] ${g.name} - ${g.description}`
                            }))}
                        />
                    </div>
                </Form>

            </Modal>
        </div>
    );
}

export default ManagerProduct;
