import { useState, useEffect, useMemo } from 'react';
import classNames from 'classnames/bind';
import {
    Layout, Row, Col, Card, Input, Slider, Select,
    Empty, Spin, Pagination, Tag, Divider,
} from 'antd';
import {
    SearchOutlined, FilterOutlined, SortAscendingOutlined,
    CloseOutlined, ShopOutlined, ThunderboltOutlined,
} from '@ant-design/icons';
import styles from '../Category/Category.module.scss'; // dùng chung SCSS
import Header from '../../Components/Header/Header';
import { useParams } from 'react-router-dom';
import { requestGetProductSearch, requestGetProductSearchByCategory } from '../../config/request';

import CardBody from '../../Components/CardBody/CardBody';
import Footer from '../../Components/Footer/Footer';
import CategoryComponentFilter from '../../Components/CategoryComponentFilter/CategoryComponentFilter';

const { Content } = Layout;
const { Search } = Input;
const cx = classNames.bind(styles);

const BRANDS = [
    'Intel', 'AMD', 'NVIDIA', 'ASUS', 'MSI', 'Gigabyte', 'ASRock',
    'Samsung', 'Kingston', 'Corsair', 'GEIL', 'Apacer', 'PNY',
    'Seagate', 'Western Digital', 'OCPC', 'TeamGroup',
    'AIGO', 'ANTEC', 'Seasonic', 'Cooler Master',
    'Jonsbo', 'Thermalright', 'ID Cooling', 'Xigmatek', 'Lian Li',
];

const QUICK_FILTERS = [
    { label: 'Dung lượng SSD/HDD', values: ['128GB', '256GB', '512GB', '1TB', '2TB', '4TB'] },
    { label: 'Dung lượng RAM',      values: ['8GB', '16GB', '32GB', '64GB', '128GB'] },
    { label: 'Công suất Nguồn',     values: ['550W', '650W', '750W', '850W', '1000W'] },
];

const SORT_OPTIONS = [
    { value: 'newest',     label: 'Mới nhất' },
    { value: 'price-asc',  label: 'Giá tăng dần' },
    { value: 'price-desc', label: 'Giá giảm dần' },
    { value: 'discount',   label: 'Khuyến mãi' },
];

function SearchProduct() {
    const [allProducts, setAllProducts] = useState([]);
    const [filters, setFilters] = useState({
        search: '',
        priceRange: [0, 100000000],
        componentIds: [],
        sort: 'newest',
        brand: '',
        attrValue: '',
    });
    const [loading, setLoading] = useState(false);
    const [availableFilters, setAvailableFilters] = useState([]);
    const [pagination, setPagination] = useState({ current: 1, pageSize: 12 });

    const { category, nameProduct } = useParams();

    useEffect(() => {
        setFilters((prev) => ({
            ...prev,
            componentIds: [],
            search: nameProduct || '',
            brand: '',
            attrValue: '',
        }));
        setAvailableFilters([]);
        setPagination((prev) => ({ ...prev, current: 1 }));
    }, [category, nameProduct]);

    useEffect(() => {
        window.scrollTo(0, 0);
        const fetchData = async () => {
            setLoading(true);
            try {
                const params = {
                    search: filters.search,
                    minPrice: filters.priceRange[0],
                    maxPrice: filters.priceRange[1],
                    sort: filters.sort,
                    brand: filters.brand || undefined,
                    attrValue: filters.attrValue || undefined,
                };
                if (filters.componentIds.length > 0) params.productIds = filters.componentIds.join(',');

                let res;
                if (category) {
                    res = await requestGetProductSearchByCategory({
                        category,
                        ...params,
                        productIds: filters.componentIds.length > 0 ? filters.componentIds.join(',') : undefined,
                    });
                } else {
                    res = await requestGetProductSearch(params);
                }
                if (res?.metadata) setAllProducts(res.metadata);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        const t = setTimeout(fetchData, 400);
        return () => clearTimeout(t);
    }, [category, nameProduct, filters]);

    const paginatedProducts = useMemo(() => {
        const start = (pagination.current - 1) * pagination.pageSize;
        return allProducts.slice(start, start + pagination.pageSize);
    }, [allProducts, pagination.current, pagination.pageSize]);

    const updateFilter = (key, value) => {
        setFilters((prev) => ({ ...prev, [key]: value }));
        setPagination((prev) => ({ ...prev, current: 1 }));
    };

    const clearAllAttrFilters = () => {
        setFilters((prev) => ({ ...prev, brand: '', attrValue: '' }));
    };

    const activeTags = [
        ...(filters.brand     ? [{ label: filters.brand,     key: 'brand'     }] : []),
        ...(filters.attrValue ? [{ label: filters.attrValue, key: 'attrValue' }] : []),
    ];

    const formatPrice = (v) => v >= 1000000 ? `${(v / 1000000).toFixed(0)}tr` : `${(v / 1000).toFixed(0)}k`;

    return (
        <Layout className={cx('wrapper')}>
            <Header />
            <Content className={cx('content')}>
                <Row gutter={[20, 20]}>
                    {/* ─── SIDEBAR ─── */}
                    <Col xs={24} md={7} lg={6}>
                        <div className={cx('sidebar')}>
                            <Card
                                className={cx('filter-card')}
                                title={
                                    <span style={{ color: '#fff', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <FilterOutlined /> Bộ lọc sản phẩm
                                    </span>
                                }
                            >
                                {/* Tìm kiếm */}
                                <div className={cx('filter-section')}>
                                    <span className={cx('filter-label')}>
                                        <SearchOutlined style={{ marginRight: 5 }} />Tìm kiếm
                                    </span>
                                    <div className={cx('search-input')}>
                                        <Search
                                            placeholder="Nhập tên sản phẩm..."
                                            value={filters.search}
                                            onChange={(e) => updateFilter('search', e.target.value)}
                                            allowClear
                                        />
                                    </div>
                                </div>

                                <Divider className={cx('filter-divider')} />

                                {/* Khoảng giá */}
                                <div className={cx('filter-section')}>
                                    <span className={cx('filter-label')}>Khoảng giá</span>
                                    <Slider
                                        range
                                        min={0}
                                        max={100000000}
                                        step={500000}
                                        value={filters.priceRange}
                                        onChange={(v) => updateFilter('priceRange', v)}
                                        trackStyle={[{ background: 'linear-gradient(90deg,#6366f1,#8b5cf6)' }]}
                                        handleStyle={[
                                            { borderColor: '#6366f1', boxShadow: '0 0 0 3px rgba(99,102,241,0.2)' },
                                            { borderColor: '#6366f1', boxShadow: '0 0 0 3px rgba(99,102,241,0.2)' },
                                        ]}
                                        tooltip={{ formatter: (v) => `${Number(v).toLocaleString('vi-VN')}đ` }}
                                    />
                                    <div className={cx('price-range-display')}>
                                        <span className={cx('price-badge')}>{formatPrice(filters.priceRange[0])}</span>
                                        <span className={cx('price-badge')}>{formatPrice(filters.priceRange[1])}</span>
                                    </div>
                                </div>

                                <Divider className={cx('filter-divider')} />

                                {/* Sắp xếp */}
                                <div className={cx('filter-section')}>
                                    <span className={cx('filter-label')}>
                                        <SortAscendingOutlined style={{ marginRight: 5 }} />Sắp xếp
                                    </span>
                                    <div className={cx('sort-select')}>
                                        <Select
                                            style={{ width: '100%' }}
                                            options={SORT_OPTIONS}
                                            value={filters.sort}
                                            onChange={(v) => updateFilter('sort', v)}
                                        />
                                    </div>
                                </div>

                                <Divider className={cx('filter-divider')} />

                                {/* Hãng */}
                                <div className={cx('filter-section')}>
                                    <span className={cx('filter-label')}>
                                        <ShopOutlined style={{ marginRight: 5 }} />Hãng sản xuất
                                    </span>
                                    <div className={cx('brand-select')}>
                                        <Select
                                            style={{ width: '100%' }}
                                            placeholder="Chọn hãng..."
                                            allowClear
                                            showSearch
                                            value={filters.brand || undefined}
                                            onChange={(v) => updateFilter('brand', v || '')}
                                            options={BRANDS.map((b) => ({ label: b, value: b }))}
                                            filterOption={(input, opt) =>
                                                opt.label.toLowerCase().includes(input.toLowerCase())
                                            }
                                        />
                                    </div>
                                </div>

                                <Divider className={cx('filter-divider')} />

                                {/* Thông số */}
                                <div className={cx('filter-section')}>
                                    <span className={cx('filter-label')}>
                                        <ThunderboltOutlined style={{ marginRight: 5 }} />Lọc theo thông số
                                    </span>
                                    {QUICK_FILTERS.map((group) => (
                                        <div key={group.label} className={cx('quick-filter-group')}>
                                            <span className={cx('quick-filter-group-label')}>
                                                {group.icon} {group.label}
                                            </span>
                                            <div className={cx('quick-filter-tags')}>
                                                {group.values.map((val) => {
                                                    const isActive = filters.attrValue === val;
                                                    return (
                                                        <span
                                                            key={val}
                                                            className={cx(isActive ? 'filter-tag-active' : 'filter-tag')}
                                                            onClick={() => updateFilter('attrValue', isActive ? '' : val)}
                                                        >
                                                            {val}
                                                        </span>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    ))}
                                    <div className={cx('manual-input')} style={{ marginTop: 8 }}>
                                        <Search
                                            placeholder="Nhập thủ công: DDR5, 512GB..."
                                            allowClear
                                            value={filters.attrValue}
                                            onChange={(e) => updateFilter('attrValue', e.target.value)}
                                            size="small"
                                        />
                                    </div>
                                </div>
                            </Card>

                            <CategoryComponentFilter
                                onChange={(ids) => {
                                    setFilters((prev) => ({ ...prev, componentIds: ids }));
                                    setPagination((prev) => ({ ...prev, current: 1 }));
                                }}
                                categoryId={category}
                                filters={availableFilters}
                                selectedIds={filters.componentIds}
                            />
                        </div>
                    </Col>

                    {/* ─── MAIN CONTENT ─── */}
                    <Col xs={24} md={17} lg={18}>
                        <div className={cx('result-bar')}>
                            <span className={cx('result-count')}>
                                Tìm thấy <strong>{allProducts.length}</strong> sản phẩm
                            </span>
                            {activeTags.length > 0 && (
                                <div className={cx('active-filters')}>
                                    <span className={cx('active-filter-label')}>Lọc:</span>
                                    {activeTags.map((tag) => (
                                        <Tag
                                            key={tag.key}
                                            closable
                                            onClose={() => updateFilter(tag.key, '')}
                                            color="geekblue"
                                            style={{ borderRadius: 20, fontWeight: 500 }}
                                        >
                                            {tag.label}
                                        </Tag>
                                    ))}
                                    <span className={cx('clear-all-btn')} onClick={clearAllAttrFilters}>
                                        <CloseOutlined style={{ marginRight: 3 }} />Xóa lọc
                                    </span>
                                </div>
                            )}
                        </div>

                        {loading ? (
                            <div className={cx('loading')}>
                                <Spin size="large" tip="Đang tải sản phẩm..." />
                            </div>
                        ) : allProducts.length > 0 ? (
                            <>
                                <Row gutter={[16, 20]}>
                                    {paginatedProducts.map((product) => (
                                        <Col key={product.id} xs={24} sm={12} md={8} lg={6}>
                                            <CardBody product={product} />
                                        </Col>
                                    ))}
                                </Row>
                                <div className={cx('pagination-container')}>
                                    <Pagination
                                        current={pagination.current}
                                        pageSize={pagination.pageSize}
                                        total={allProducts.length}
                                        onChange={(page, size) => {
                                            setPagination({ current: page, pageSize: size });
                                            window.scrollTo(0, 0);
                                        }}
                                        showSizeChanger
                                        pageSizeOptions={['12', '24', '36', '48']}
                                        showTotal={(total) => `Tổng ${total} sản phẩm`}
                                    />
                                </div>
                            </>
                        ) : (
                            <div className={cx('empty-state')}>
                                <Empty
                                    description={
                                        <span style={{ color: '#94a3b8', fontSize: 15 }}>
                                            Không tìm thấy sản phẩm phù hợp
                                        </span>
                                    }
                                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                                />
                            </div>
                        )}
                    </Col>
                </Row>
            </Content>
            <footer>
                <Footer />
            </footer>
        </Layout>
    );
}

export default SearchProduct;
