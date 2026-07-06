import classNames from 'classnames/bind';
import styles from './Header.module.scss';
import { useEffect, useState } from 'react';

import { requestGetCategory, requestGetProductSearch, requestLogout } from '../../config/request';
import logo from '../../assets/logo.png';

import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../../hooks/useStore';
import { Avatar, Dropdown } from 'antd';
import { UserOutlined, ShoppingOutlined, LogoutOutlined, WindowsOutlined, SearchOutlined } from '@ant-design/icons';

import useDebounce from '../../hooks/useDebounce';

const cx = classNames.bind(styles);

function Header() {
    const [category, setCategory] = useState([]);

    useEffect(() => {
        const fetchData = async () => {
            const res = await requestGetCategory();
            
            // --- BẮT ĐẦU ĐOẠN ĐẢO VỊ TRÍ CAMERA ---
            if (Array.isArray(res)) {
                // Tìm vị trí của mục Camera (quét chữ 'camera' không phân biệt hoa thường)
                const cameraIndex = res.findIndex(item => item.name.toLowerCase().includes('camera'));
                
                // Nếu tìm thấy Camera trong danh sách
                if (cameraIndex !== -1) {
                    // Cắt nó ra khỏi vị trí hiện tại
                    const cameraItem = res.splice(cameraIndex, 1)[0];
                    // Ném nó xuống cuối cùng của mảng (Cạnh PMBQ)
                    res.push(cameraItem); 
                }
            }
            // --- KẾT THÚC ĐOẠN ĐẢO VỊ TRÍ ---

            setCategory(res);
        };
        fetchData();
    }, []);

    const { dataUser, dataCart, fetchCart } = useStore();

    // Chèn thêm khối useEffect này để Header tự động tải giỏ hàng ngầm
    useEffect(() => {
        if (dataUser?.id) {
            fetchCart();
        }
    }, [dataUser?.id]);

    const Navigate = useNavigate();

    const items = [
        {
            key: '1',
            label: <Link to="/profile">Thông tin tài khoản</Link>,
            icon: <UserOutlined />,
        },
        {
            key: '2',
            label: <Link to="/orders">Đơn hàng của tôi</Link>,
            icon: <ShoppingOutlined />,
        },
        {
            key: '3',
            label: 'Đăng xuất',
            icon: <LogoutOutlined />,
            danger: true,
            onClick: async () => {
                await requestLogout();
                setTimeout(() => {
                    window.location.reload();
                }, 1000);
                Navigate('/');
            },
        },
    ];

    const [selectedCategory, setSelectedCategory] = useState('all');

    const [search, setSearch] = useState('');

    const debounceSearch = useDebounce(search, 500);
    const [productSearch, setProductSearch] = useState([]);

    useEffect(() => {
        const fetchData = async () => {
            const res = await requestGetProductSearch({ search: debounceSearch });
            setProductSearch(res.metadata);
        };
        if (debounceSearch) {
            fetchData();
        }
    }, [debounceSearch]);

    const handleNavigate = () => {
        if (search.trim() !== '') {
            Navigate(`/search/${selectedCategory}/${encodeURIComponent(search)}`);
            setSearch('');
            setProductSearch([]);
        } else {
            Navigate(`/category/${selectedCategory}`);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && search.trim() !== '') {
            handleNavigate();
        }
    };

    const handleSearchItemClick = (itemId) => {
        Navigate(`/products/${itemId}`);
        setSearch('');
        setProductSearch([]);
    };

    return (
        <div className={cx('wrapper')}>
            <div className={cx('inner')}>
                <Link to="/" style={{ textDecoration: 'none' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
                        {/* Dòng chữ NNT */}
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 3 }}>
                            <span
                                style={{
                                    fontSize: 32,
                                    fontWeight: 900,
                                    color: '#ffffff',
                                    letterSpacing: 4,
                                    fontFamily: "'Segoe UI Black', 'Arial Black', sans-serif",
                                    textShadow: '0 2px 12px rgba(0,0,0,0.2)',
                                    lineHeight: 1,
                                }}
                            >
                                NNT
                            </span>
                            {/* Dấu chấm accent vàng cam */}
                            <span
                                style={{
                                    width: 7,
                                    height: 7,
                                    borderRadius: '50%',
                                    background: '#fbbf24',
                                    display: 'inline-block',
                                    marginBottom: 4,
                                    boxShadow: '0 0 6px #fbbf24',
                                }}
                            />
                        </div>

                        {/* Đường kẻ + tagline */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                            <div style={{ width: 24, height: 2, background: '#fbbf24', borderRadius: 2 }} />
                            <span
                                style={{
                                    fontSize: 11,
                                    color: 'rgba(255,255,255,0.85)',
                                    fontWeight: 500,
                                    letterSpacing: 1.5,
                                    textTransform: 'uppercase',
                                    fontFamily: "'Segoe UI', Arial, sans-serif",
                                }}
                            >
                                Máy tính giá tốt
                            </span>
                        </div>
                    </div>
                </Link>


                <div className={cx('search-container')}>
                    <select name="" id="" onChange={(e) => setSelectedCategory(e.target.value)}>
                        <option value="all">Tất cả danh mục</option>
                        {category.map((item) => (
                            <option key={item.id} value={item.id}>
                                {item.name}
                            </option>
                        ))}
                    </select>
                    <input
                        type="text"
                        placeholder="Tìm kiếm sản phẩm..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onKeyDown={handleKeyDown}
                        onBlur={() => {
                            setTimeout(() => {
                                setProductSearch([]);
                            }, 200);
                        }}
                    />
                    <button onClick={handleNavigate}>
                        <SearchOutlined />
                    </button>
                    {debounceSearch && productSearch.length > 0 && (
                        <div className={cx('search-result')}>
                            <ul style={{ width: '100%' }}>
                                {productSearch.length === 0 ? (
                                    <li>Không tìm thấy sản phẩm</li>
                                ) : (
                                    productSearch.map((item) => (
                                        <li key={item.id} onClick={() => handleSearchItemClick(item.id)}>
                                            <img src={item.images.split(',')[0]} alt="" />
                                            <div>
                                                <h3>{item.name}</h3>
                                                <p>
                                                    {(item.discount
                                                        ? item.price - (item.price * item.discount) / 100
                                                        : item.price
                                                    ).toLocaleString('vi-VN')}{' '}
                                                    VNĐ
                                                </p>
                                            </div>
                                        </li>
                                    ))
                                )}
                            </ul>
                        </div>
                    )}
                </div>
                {!dataUser.id ? (
                    <div className={cx('auth-buttons')}>
                        <Link to="/login">
                            <button>Đăng nhập</button>
                        </Link>
                        <Link to="/register">
                            <button>Đăng ký</button>
                        </Link>
                    </div>
                ) : (
                    <div className={cx('user-menu')}>
                        <div>
                            <Link to="/contact" className={cx('cart-button')}>
                                <WindowsOutlined style={{ fontSize: '24px' }} />
                                Tư vấn build pc
                            </Link>
                        </div>
                        <div className={cx('cart-menu')}>
                            <Link to="/buildpc" className={cx('cart-button')}>
                                <WindowsOutlined style={{ fontSize: '24px' }} />
                                Xây dựng cấu hình
                            </Link>

                            <Link to="/cart" className={cx('cart-button')}>
                                <ShoppingOutlined style={{ fontSize: '24px' }} />
                                Giỏ hàng ({dataCart ? dataCart.reduce((total, item) => total + item.quantity, 0) : 0})
                            </Link>
                        </div>
                        <Dropdown menu={{ items }} placement="bottomRight" arrow>
                            <div className={cx('user-avatar')}>
                                {dataUser.avatar ? (
                                    <Avatar src={dataUser.avatar} size={40} />
                                ) : (
                                    <Avatar
                                        size={40}
                                        icon={<UserOutlined />}
                                        style={{
                                            backgroundColor: '#87d068',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                        }}
                                    />
                                )}
                                <span>{dataUser.fullName || 'Người dùng'}</span>
                            </div>
                        </Dropdown>
                    </div>
                )}
            </div>
            <div className={cx('category-list')}>
                {category.map((item) => (
                    <Link key={item.id} to={`/category/${item.id}`}>
                        <div className={cx('category-item')}>
                            <img src={item.image} alt="" />
                            <span>{item.name}</span>
                        </div>
                    </Link>
                ))}
            </div>
        </div>
    );
}

export default Header;
