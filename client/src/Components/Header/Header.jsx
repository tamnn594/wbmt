import classNames from 'classnames/bind';
import styles from './Header.module.scss';
import { useEffect, useState } from 'react';

import { requestGetCategory, requestLogout } from '../../config/request';

import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../../hooks/useStore';
import { Avatar, Dropdown } from 'antd';
import { UserOutlined, ShoppingOutlined, LogoutOutlined, WindowsOutlined } from '@ant-design/icons';

const cx = classNames.bind(styles);

function Header() {
    const [category, setCategory] = useState([]);

    useEffect(() => {
        const fetchData = async () => {
            const res = await requestGetCategory();
            setCategory(res);
        };
        fetchData();
    }, []);

    const { dataUser } = useStore();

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

    return (
        <div className={cx('wrapper')}>
            <div className={cx('inner')}>
                <Link to="/">
                    <div>
                        <img src="https://pcmarket.vn/static/assets/2021/images/logo-new.png" alt="" />
                    </div>
                </Link>

                <div>
                    <input type="text" placeholder="Tìm kiếm sản phẩm..." />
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
                        <div className={cx('cart-menu')}>
                            <Link to="/buildpc" className={cx('cart-button')}>
                                <WindowsOutlined style={{ fontSize: '24px' }} />
                                Xây dựng cấu hình
                            </Link>

                            <Link to="/cart" className={cx('cart-button')}>
                                <ShoppingOutlined style={{ fontSize: '24px' }} />
                                Giỏ hàng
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
                    <Link to={`/category/${item.id}`}>
                        <div className={cx('category-item')} key={item.id}>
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
