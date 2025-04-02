import classNames from 'classnames/bind';
import styles from './CardBody.module.scss';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCartPlus } from '@fortawesome/free-solid-svg-icons';
import { Link } from 'react-router-dom';
import { requestAddToCart } from '../../config/request';

import { message } from 'antd';

const cx = classNames.bind(styles);

function CardBody({ product }) {
    const onAddToCart = async () => {
        const data = {
            productId: product.id,
            quantity: 1,
        };
        try {
            await requestAddToCart(data);
            message.success('Thêm vào giỏ hàng thành công');
        } catch (error) {
            message.error(error.response.data.message);
        }
    };

    return (
        <div className={cx('wrapper')}>
            <Link to={`/products/${product.id}`}>
                <img src={product.images.split(',')[0]} alt="" />
            </Link>
            <div className={cx('info')}>
                <h3>{product.name}</h3>
                <div>
                    <div>
                        <p>{((product.price * (100 - product.discount)) / 100).toLocaleString()}</p>
                        <p>{product.price.toLocaleString()}</p>
                    </div>

                    <button onClick={onAddToCart}>
                        <FontAwesomeIcon icon={faCartPlus} />
                    </button>
                </div>
            </div>
        </div>
    );
}

export default CardBody;
