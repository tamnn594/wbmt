import classNames from 'classnames/bind';
import styles from './HomePage.module.scss';
import SlideHome from './Components/SlideHome/SlideHome';

import CardBody from '../CardBody/CardBody';
import { useEffect, useState } from 'react';
import { requestGetProductsByCategories } from '../../config/request';

import Slider from 'react-slick';
import { useNavigate } from 'react-router-dom';

const settings = {
    dots: true,
    infinite: true,
    speed: 500,
    slidesToShow: 6,
    slidesToScroll: 1,
};

const cx = classNames.bind(styles);

function HomePage() {
    const [category, setCategory] = useState([]);
    const [showBackToTop, setShowBackToTop] = useState(false);

    useEffect(() => {
        // Scroll to top when component mounts
        window.scrollTo(0, 0);

        const fetchData = async () => {
            const res = await requestGetProductsByCategories();
            setCategory(res.metadata);
        };
        fetchData();

        // Add scroll event listener
        const handleScroll = () => {
            if (window.scrollY > 300) {
                setShowBackToTop(true);
            } else {
                setShowBackToTop(false);
            }
        };

        window.addEventListener('scroll', handleScroll);

        // Clean up
        return () => {
            window.removeEventListener('scroll', handleScroll);
        };
    }, []);

    const scrollToTop = () => {
        window.scrollTo({
            top: 0,
            behavior: 'smooth',
        });
    };

    const navigate = useNavigate();

    return (
        <div className={cx('wrapper')}>
            <div className={cx('parent')}>
                <div className={cx('div1')}>
                    <SlideHome />
                </div>
                <div className={cx('div2')}>
                    <img src="https://pcmarket.vn/media/banner/banner3-new.jpg" alt="" />
                </div>
                <div className={cx('div3')}>
                    <img src="https://pcmarket.vn/media/banner/Banner4-new.jpg" alt="" />
                </div>
                <div className={cx('div4')}>
                    <img src="https://pcmarket.vn/media/banner/banner5.jpg" alt="" />
                </div>
            </div>

            <div className={cx('category-list')}>
                {category.map((item) => (
                    <div>
                        <div className={cx('category-item')} key={item.id}>
                            <h2>{item.category.name}</h2>
                            <button onClick={() => navigate(`/category/${item.category.id}`)}>Xem tất cả</button>
                        </div>
                        <div className={cx('slider-container')}>
                            <Slider {...settings}>
                                {item.products.map((product) => (
                                    <div>
                                        <CardBody product={product} />
                                    </div>
                                ))}
                            </Slider>
                        </div>
                    </div>
                ))}
            </div>

            {showBackToTop && (
                <button
                    className={cx('back-to-top')}
                    onClick={scrollToTop}
                    style={{
                        position: 'fixed',
                        bottom: '20px',
                        right: '20px',
                        zIndex: 999,
                        padding: '10px 15px',
                        backgroundColor: '#007bff',
                        color: 'white',
                        border: 'none',
                        borderRadius: '5px',
                        cursor: 'pointer',
                    }}
                >
                    ↑ Lên đầu trang
                </button>
            )}
        </div>
    );
}

export default HomePage;
