import styles from './DetailProduct.module.scss';
import classNames from 'classnames/bind';
import Header from '../../Components/Header/Header';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { requestAddToCart, requestCreateUserWatchProduct, requestGetProductById } from '../../config/request';
import Footer from '../../Components/Footer/Footer';
import { message, Rate } from 'antd';

import dayjs from 'dayjs';

const cx = classNames.bind(styles);

function DetailProduct() {
    const [quantity, setQuantity] = useState(1);
    const [selectedImage, setSelectedImage] = useState(0);
    const [products, setProducts] = useState({});
    const [productPreview, setProductPreview] = useState([]);

    const { id } = useParams();

    useEffect(() => {
        const fetchData = async () => {
            const res = await requestGetProductById(id);
            setProducts(res.metadata.product);
            setProductPreview(res.metadata.dataPreview);
        };
        fetchData();
    }, [id]);

    // Fake data
    const product = {
        id: '11661',
        name: 'PC Gaming Hiệu Suất Cao ASL RTX 3060 12GB - i5 12400F ( All new - Bảo hành 36 tháng)',
        price: 14880000,
        originalPrice: 17990000,
        discount: 3110000,
        images: [
            'https://pcmarket.vn/media/product/11661_dsc08240.jpg',
            'https://pcmarket.vn/media/product/11661_dsc08300.jpg',
            'https://pcmarket.vn/media/product/250_11661_dsc00797.jpg',
        ],
        specs: {
            cpu: 'Intel Core i5-12400F (Upto 4.4Ghz, 6 nhân 12 luồng, 18MB Cache, 65W)',
            mainboard: 'ASUS B760M-K PRIME D4',
            ram: 'GEIL SPEAR EVO 16GB Bus 3200Mhz DDR4',
            storage: 'OCPC MFL 300 512GB NVMe Gen 3x4',
            gpu: 'ASL RTX 3060 LHR 12GB GDDR6',
            case: 'XIGMATEK CUBI M BLACK',
            power: 'AIGO VK650 - 650W (80 PLUS/ ACTIVE PFC/ SINGLE RAIL)',
            cooler: 'JONSBO CR-1000 BLACK',
        },
        warranty: '36 Tháng',
        upgradeOptions: {
            cpu: ['i5 12400F', 'i5 13400F', 'i5 13500', 'i5 14500'],
            ram: ['Ram 16GB', 'Ram 32GB( 16GB×2)'],
            ssd: ['SSD 500GB', 'SSD 1TB'],
            cooling: ['Tản nhiệt khí', 'Tản nhiệt nước AIO 240'],
        },
    };

    const handleIncrement = () => {
        setQuantity((prev) => prev + 1);
    };

    const handleDecrement = () => {
        if (quantity > 1) {
            setQuantity((prev) => prev - 1);
        }
    };

    useEffect(() => {
        const fetchData = async () => {
            const data = {
                productId: id,
            };
            await requestCreateUserWatchProduct(data);
        };
        fetchData();
    }, []);

    const onAddToCart = async () => {
        const data = {
            productId: id,
            quantity: 1,
        };
        try {
            await requestAddToCart(data);
            message.success('Thêm vào giỏ hàng thành công');
        } catch (error) {
            message.error(error.response.data.message);
        }
    };

    const navigate = useNavigate();

    const onBuyNow = async () => {
        const data = {
            productId: id,
            quantity: 1,
        };
        try {
            await requestAddToCart(data);
            navigate('/cart');
        } catch (error) {
            message.error(error.response.data.message);
        }
    };

    return (
        <div className={cx('wrapper')}>
            <Header />
            <div className={cx('container')}>
                <div className={cx('product-images')}>
                    <div className={cx('main-image')}>
                        <img src={products?.images?.split(',')[selectedImage]} alt={product.name} />
                    </div>
                    <div className={cx('thumbnail-list')}>
                        {product.images.map((image, index) => (
                            <img
                                key={index}
                                src={image}
                                alt={`Thumbnail ${index + 1}`}
                                onClick={() => setSelectedImage(index)}
                                className={cx({ active: selectedImage === index })}
                            />
                        ))}
                    </div>
                </div>

                <div className={cx('product-info')}>
                    <h1 className={cx('product-title')}>{products.name}</h1>

                    <div className={cx('price-section')}>
                        <span className={cx('current-price')}>
                            {(products?.price - (products?.price * products?.discount) / 100)?.toLocaleString()} đ
                        </span>
                        <span className={cx('original-price')}>{products?.price?.toLocaleString()}đ</span>
                        <span className={cx('discount')}>
                            Tiết kiệm: {((products?.price * products?.discount) / 100)?.toLocaleString()}đ
                        </span>
                    </div>

                    <div className={cx('warranty')}>
                        <span>Bảo hành: {product.warranty}</span>
                    </div>

                    {products.componentType === 'pc' && (
                        <div className={cx('specifications')}>
                            <h3>Mô tả sản phẩm</h3>
                            <ul>
                                <li>CPU: {products.cpu}</li>
                                <li>Mainboard: {products.main}</li>
                                <li>RAM: {products.ram}</li>
                                <li>SSD: {products.storage}</li>
                                <li>GPU: {products.gpu}</li>
                                <li>Case: {products.caseComputer}</li>
                                <li>PSU: {products.power}</li>
                                <li>Tản nhiệt: {products.coolers}</li>
                            </ul>
                        </div>
                    )}

                    <div className={cx('quantity-section')}>
                        <span>Số lượng:</span>
                        <div className={cx('quantity-controls')}>
                            <button onClick={handleDecrement}>-</button>
                            <input type="number" value={quantity} readOnly />
                            <button onClick={handleIncrement}>+</button>
                        </div>
                    </div>

                    <div className={cx('action-buttons')}>
                        <button onClick={onBuyNow} className={cx('buy-now')}>
                            ĐẶT HÀNG
                        </button>
                        <button onClick={onAddToCart} className={cx('add-to-cart')}>
                            THÊM VÀO GIỎ
                        </button>
                    </div>
                </div>
            </div>
            <div className={cx('description')}>
                <p dangerouslySetInnerHTML={{ __html: products.description }} />
            </div>

            <div className={cx('product-preview')}>
                <h3>Đánh giá sản phẩm</h3>
                <div>
                    {productPreview.map((item) => (
                        <div className={cx('product-preview-item')}>
                            <img src="https://doanwebsite.com/assets/userNotFound-DUSu2NMF.png" alt="" />
                            <div>
                                <Rate disabled value={item.dataValues.rating} />
                                <h4>{item.user.name}</h4>
                                <p>{item.dataValues.content}</p>
                                <span>{dayjs(item.dataValues.createdAt).format('HH:MM DD/MM/YYYY')}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            <footer>
                <Footer />
            </footer>
        </div>
    );
}

export default DetailProduct;
