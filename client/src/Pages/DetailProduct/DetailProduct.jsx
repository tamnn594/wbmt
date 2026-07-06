import styles from './DetailProduct.module.scss';
import classNames from 'classnames/bind';
import Header from '../../Components/Header/Header';
import { useEffect, useState, useRef } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { requestAddToCart, requestCreateUserWatchProduct, requestGetProductById } from '../../config/request';
import Footer from '../../Components/Footer/Footer';
import { message, Rate } from 'antd';
import { useStore } from '../../hooks/useStore';
import dayjs from 'dayjs';
import { socket } from '../../config/socket';

const cx = classNames.bind(styles);

function DetailProduct() {
    const [quantity, setQuantity] = useState(1);
    const [selectedImage, setSelectedImage] = useState(0);
    const [products, setProducts] = useState({});
    const [productPreview, setProductPreview] = useState([]);
    const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

    const ref = useRef(null);

    const { id } = useParams();

    const { fetchCart, dataUser } = useStore();

    useEffect(() => {
        const fetchData = async () => {
            const res = await requestGetProductById(id);
            setProducts(res.metadata.product);
            setProductPreview(res.metadata.dataPreview);
        };
        fetchData();
    }, [id]);

    useEffect(() => {
        ref.current.scrollIntoView({ behavior: 'smooth' });
    }, []);

    const handleIncrement = () => {
        if (products?.stock && quantity < products.stock) {
            setQuantity((prev) => prev + 1);
        } else {
            message.warning(`Kho chỉ còn ${products?.stock} sản phẩm`);
        }
    };

    const handleDecrement = () => {
        if (quantity > 1) {
            setQuantity((prev) => prev - 1);
        }
    };

    useEffect(() => {
        const handleInventoryUpdate = (data) => {
            console.log('Received inventory_updated event:', data);
            if (data.productId == id) {
                setProducts((prev) => {
                    const newStock = data.newStock;
                    console.log('Updating stock for product', id, 'to', newStock);
                    // Nếu quantity hiện tại lớn hơn tồn kho mới, cập nhật lại quantity
                    if (quantity > newStock) {
                        setQuantity(newStock > 0 ? newStock : 1);
                    }
                    return { ...prev, stock: newStock };
                });
            }
        };

        socket.on('inventory_updated', handleInventoryUpdate);

        return () => {
            socket.off('inventory_updated', handleInventoryUpdate);
        };
    }, [id, quantity]);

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
            quantity,
        };
        try {
            await requestAddToCart(data);
            await fetchCart();
            message.success('Thêm vào giỏ hàng thành công');
        } catch (error) {
            message.error(error.response.data.message);
        }
    };

    const navigate = useNavigate();

    const onBuyNow = async () => {
        const data = {
            productId: id,
            quantity,
        };
        try {
            await requestAddToCart(data);
            await fetchCart();
            navigate('/cart');
        } catch (error) {
            message.error(error.response.data.message);
        }
    };

    const toggleDescription = () => {
        setIsDescriptionExpanded(!isDescriptionExpanded);
    };

    return (
        <div className={cx('wrapper')} ref={ref}>
            <Header />
            <div className={cx('container')}>
                <div className={cx('product-images')}>
                    <div className={cx('main-image')}>
                        <img src={products?.images?.split(',')[selectedImage]} />
                    </div>
                    <div className={cx('thumbnail-list')}>
                        {products?.images?.split(',').map((image, index) => (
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
                    <div style={{ fontSize: '14px', color: '#666', marginBottom: '12px' }}>
                        Mã sản phẩm: <span style={{ fontWeight: 700, color: '#1d4ed8' }}>{products.productCode || 'Đang cập nhật'}</span>
                    </div>

                    <div className={cx('price-section')}>
                        <span className={cx('current-price')}>
                            {(products?.price - (products?.price * products?.discount) / 100)?.toLocaleString()} đ
                        </span>
                        <span className={cx('original-price')}>{products?.price?.toLocaleString()}đ</span>
                        <span className={cx('discount')}>
                            Tiết kiệm: {((products?.price * products?.discount) / 100)?.toLocaleString()}đ
                        </span>
                    </div>

                    {/* Quà tặng kèm */}
                    {products.gifts && products.gifts.length > 0 && (
                        <div
                            style={{
                                margin: '16px 0',
                                background: 'linear-gradient(135deg, #fff7e6 0%, #fff1cc 100%)',
                                border: '1.5px solid #ffc53d',
                                borderRadius: 10,
                                padding: '12px 16px',
                            }}
                        >
                            <div
                                style={{
                                    fontWeight: 700,
                                    color: '#d46b08',
                                    fontSize: 14,
                                    marginBottom: 8,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 6,
                                }}
                            >
                                <span style={{ fontSize: 16 }}>*</span> Quả tặng kèm khi mua sản phẩm
                            </div>
                            <ul style={{ margin: 0, paddingLeft: 18 }}>
                                {products.gifts.map((gift, i) => (
                                    <li
                                        key={i}
                                        style={{
                                            fontSize: 13,
                                            color: '#333',
                                            marginBottom: 8,
                                            lineHeight: 1.6,
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 8,
                                        }}
                                    >
                                        {gift.image && (
                                            <img
                                                src={gift.image}
                                                alt={gift.name}
                                                style={{ width: 30, height: 30, objectFit: 'cover', borderRadius: 4 }}
                                            />
                                        )}
                                        <div>
                                            <strong style={{ color: '#d46b08' }}>[Tặng kèm]</strong>{' '}
                                            <span style={{ fontWeight: 600 }}>{gift.name}</span> - {gift.description}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                    {/* Bảo hành */}
                    {products.warrantyMonths > 0 && (
                        <div
                            style={{
                                margin: '12px 0',
                                background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
                                border: '1.5px solid #86efac',
                                borderRadius: 10,
                                padding: '10px 16px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 10,
                            }}
                        >
                            <span style={{ fontSize: 22 }}>🛡️</span>
                            <div>
                                <span
                                    style={{
                                        fontWeight: 700,
                                        color: '#15803d',
                                        fontSize: 14,
                                    }}
                                >
                                    Bảo hành chính hãng {products.warrantyMonths} tháng
                                </span>
                                <div style={{ fontSize: 12, color: '#166534', marginTop: 2 }}>
                                    Bảo hành được kích hoạt tự động sau khi nhận hàng
                                </div>
                            </div>
                        </div>
                    )}

                    {products.attributes && products.attributes.length > 0 && (
                        <div className={cx('specifications')}>
                            <h3>Thông số kỹ thuật</h3>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <tbody>
                                    {products.attributes.map((attr, index) => (
                                        <tr
                                            key={index}
                                            style={{
                                                backgroundColor: index % 2 === 0 ? '#f9f9f9' : '#fff',
                                            }}
                                        >
                                            <td
                                                style={{
                                                    padding: '8px 12px',
                                                    fontWeight: 600,
                                                    width: '35%',
                                                    color: '#444',
                                                    borderBottom: '1px solid #eee',
                                                }}
                                            >
                                                {attr.key}
                                            </td>
                                            <td
                                                style={{
                                                    padding: '8px 12px',
                                                    color: '#222',
                                                    borderBottom: '1px solid #eee',
                                                }}
                                            >
                                                {attr.value}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    <div className={cx('quantity-section')}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                            <span>Số lượng:</span>
                            <span style={{ fontSize: 13, color: products?.stock > 0 ? '#52c41a' : '#cf1322', fontWeight: 600 }}>
                                {products?.stock > 0 ? `Kho: Còn ${products?.stock} sản phẩm` : 'Hết hàng'}
                            </span>
                        </div>
                        <div className={cx('quantity-controls')} style={{ opacity: products?.stock <= 0 ? 0.5 : 1 }}>
                            <button onClick={handleDecrement} disabled={products?.stock <= 0}>-</button>
                            <input type="number" value={products?.stock <= 0 ? 0 : quantity} readOnly />
                            <button onClick={handleIncrement} disabled={products?.stock <= 0}>+</button>
                        </div>
                    </div>
                    {dataUser.id ? (
                        <div className={cx('action-buttons')}>
                            <button 
                                onClick={onBuyNow} 
                                className={cx('buy-now')}
                                disabled={products?.stock <= 0 || quantity > products?.stock}
                                style={{ opacity: (products?.stock <= 0 || quantity > products?.stock) ? 0.6 : 1, cursor: (products?.stock <= 0 || quantity > products?.stock) ? 'not-allowed' : 'pointer' }}
                            >
                                {products?.stock <= 0 ? 'TẠM HẾT HÀNG' : 'ĐẶT HÀNG'}
                            </button>
                            <button 
                                onClick={onAddToCart} 
                                className={cx('add-to-cart')}
                                disabled={products?.stock <= 0 || quantity > products?.stock}
                                style={{ opacity: (products?.stock <= 0 || quantity > products?.stock) ? 0.6 : 1, cursor: (products?.stock <= 0 || quantity > products?.stock) ? 'not-allowed' : 'pointer' }}
                            >
                                THÊM VÀO GIỎ
                            </button>
                        </div>
                    ) : (
                        <div className={cx('action-buttons')}>
                            <Link style={{ textDecoration: 'none', width: '100%', color: 'white' }} to="/login">
                                <button className={cx('buy-now')}>Đăng nhập để mua hàng</button>
                            </Link>
                        </div>
                    )}
                </div>
            </div>
            <div className={cx('description')}>
                <div
                    className={cx('description-content')}
                    style={{
                        maxHeight: isDescriptionExpanded ? 'none' : '300px',
                        overflow: isDescriptionExpanded ? 'visible' : 'hidden',
                    }}
                >
                    <p dangerouslySetInnerHTML={{ __html: products.description }} />
                    {!isDescriptionExpanded && <div className={cx('fade-overlay')}></div>}
                </div>
                <button onClick={toggleDescription} className={cx('description-toggle-btn')}>
                    {isDescriptionExpanded ? 'Thu gọn' : 'Xem thêm mô tả'}
                </button>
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
