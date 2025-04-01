import classNames from 'classnames/bind';
import styles from './HomePage.module.scss';
import SlideHome from './Components/SlideHome/SlideHome';

import CardBody from '../CardBody/CardBody';
import { useEffect, useState } from 'react';
import { requestGetProductsByCategories } from '../../config/request';

import Slider from 'react-slick';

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

    useEffect(() => {
        const fetchData = async () => {
            const res = await requestGetProductsByCategories();
            setCategory(res.metadata);
        };
        fetchData();
    }, []);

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
        </div>
    );
}

export default HomePage;
