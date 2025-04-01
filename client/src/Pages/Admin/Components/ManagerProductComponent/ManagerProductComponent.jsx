import React from 'react';
import classNames from 'classnames/bind';
import { Form, Input, Select, InputNumber, Upload, Button, message } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import styles from './ManagerProductComponent.module.scss';
import { requestCreateProductComponent, requestUploadImages } from '../../../../config/request';

const { Option } = Select;
const cx = classNames.bind(styles);

function ManagerProductComponent() {
    const [form] = Form.useForm();

    const componentTypes = [
        'cpu',
        'mainboard',
        'ram',
        'hdd',
        'ssd',
        'vga',
        'power',
        'cooler',
        'case',
        'monitor',
        'keyboard',
        'mouse',
        'headset',
    ];

    const onFinish = async (values) => {
        try {
            const formData = new FormData();
            values.images.fileList.forEach((file) => {
                formData.append('images', file.originFileObj);
            });

            const urlImages = await requestUploadImages(formData);

            const productData = {
                ...values,
                images: urlImages.images,
            };

            const res = await requestCreateProductComponent(productData);

            if (res) {
                message.success('Thêm linh kiện thành công!');
                form.resetFields();
            }
        } catch (error) {
            console.log(error);
            message.error('Có lỗi xảy ra khi thêm linh kiện!');
        }
    };

    return (
        <div className={cx('wrapper')}>
            <div className={cx('container')}>
                <h2 className={cx('title')}>Thêm Linh Kiện Mới</h2>
                <Form form={form} layout="vertical" onFinish={onFinish} className={cx('form')}>
                    <Form.Item
                        name="name"
                        label="Tên Linh Kiện"
                        rules={[{ required: true, message: 'Vui lòng nhập tên linh kiện!' }]}
                    >
                        <Input placeholder="Nhập tên linh kiện" />
                    </Form.Item>

                    <Form.Item
                        name="componentType"
                        label="Loại Linh Kiện"
                        rules={[{ required: true, message: 'Vui lòng chọn loại linh kiện!' }]}
                    >
                        <Select placeholder="Chọn loại linh kiện">
                            {componentTypes.map((type) => (
                                <Option key={type} value={type}>
                                    {type.toUpperCase()}
                                </Option>
                            ))}
                        </Select>
                    </Form.Item>

                    <Form.Item
                        name="images"
                        label="Hình Ảnh"
                        rules={[{ required: true, message: 'Vui lòng tải lên hình ảnh!' }]}
                    >
                        <Upload listType="picture" maxCount={5} multiple beforeUpload={() => false}>
                            <Button icon={<UploadOutlined />}>Tải lên hình ảnh</Button>
                        </Upload>
                    </Form.Item>

                    <Form.Item name="price" label="Giá" rules={[{ required: true, message: 'Vui lòng nhập giá!' }]}>
                        <InputNumber
                            style={{ width: '100%' }}
                            formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                            parser={(value) => value.replace(/\$\s?|(,*)/g, '')}
                            placeholder="Nhập giá"
                        />
                    </Form.Item>

                    <Form.Item name="discount" label="Giảm Giá (%)" initialValue={0}>
                        <InputNumber style={{ width: '100%' }} min={0} max={100} placeholder="Nhập % giảm giá" />
                    </Form.Item>

                    <Form.Item name="stock" label="Số Lượng Tồn Kho" initialValue={0}>
                        <InputNumber style={{ width: '100%' }} min={0} placeholder="Nhập số lượng tồn kho" />
                    </Form.Item>

                    <Form.Item>
                        <Button type="primary" htmlType="submit" className={cx('submit-btn')}>
                            Thêm Linh Kiện
                        </Button>
                    </Form.Item>
                </Form>
            </div>
        </div>
    );
}

export default ManagerProductComponent;
