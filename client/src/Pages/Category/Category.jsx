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
import styles from './Category.module.scss';
import Header from '../../Components/Header/Header';
import { useParams } from 'react-router-dom';
import { requestGetAllProducts, requestGetProductCategory } from '../../config/request';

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

// const QUICK_FILTERS = [
//     {
//         label: 'Dung lượng SSD/HDD',
//         values: ['128GB', '256GB', '512GB', '1TB', '2TB', '4TB'],
//     },
//     {
//         label: 'Dung lượng RAM',
//         values: ['8GB', '16GB', '32GB', '64GB', '128GB'],
//     },
//     {
//         label: 'Công suất Nguồn',
//         values: ['550W', '650W', '750W', '850W', '1000W'],
//     },
// ];

const SORT_OPTIONS = [
    { value: 'newest',     label: 'Mới nhất' },
    { value: 'price-asc',  label: 'Giá tăng dần' },
    { value: 'price-desc', label: 'Giá giảm dần' },
    { value: 'discount',   label: 'Khuyến mãi' },
];

function Category() {
    const [initialProducts, setInitialProducts] = useState([]);
    const [expandedFilters, setExpandedFilters] = useState({});
    const { id } = useParams();

    const [allProducts, setAllProducts] = useState([]);
    const [filters, setFilters] = useState({
        search: '',
        priceRange: [0, 100000000],
        componentIds: [],
        sort: 'newest',
        brand: '',
        attrValues: [],
    });
    const [loading, setLoading] = useState(false);
    const [availableFilters, setAvailableFilters] = useState([]);
    const [pagination, setPagination] = useState({ current: 1, pageSize: 12 });

    useEffect(() => {
        setFilters((prev) => ({
            ...prev,
            componentIds: [],
            brand: '',
            attrValues: [],
            search: '',
        }));
        setAvailableFilters([]);
        setPagination((prev) => ({ ...prev, current: 1 }));
        setInitialProducts([]); 
        setExpandedFilters({}); 
    }, [id]);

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
                    attrValue: filters.attrValues.length > 0 ? filters.attrValues.join(',') : undefined,
                };
                if (filters.componentIds.length > 0) {
                    params.productIds = filters.componentIds.join(',');
                }

                let fetchedProducts = [];
                if (id === 'all') {
                    const res = await requestGetAllProducts(params);
                    fetchedProducts = res.metadata.products || [];
                    if (res.metadata.filters) setAvailableFilters(res.metadata.filters);
                } else {
                    params.id = id;
                    const res = await requestGetProductCategory(params);
                    fetchedProducts = Array.isArray(res.metadata) ? res.metadata : res.metadata.products || [];
                }
                
                setAllProducts(fetchedProducts);

                // THUẬT TOÁN ĐẶC BIỆT: Nếu chưa dùng bộ lọc nào, lưu danh sách này làm gốc để vẽ thanh bộ lọc
                if (!filters.search && !filters.brand && filters.attrValues.length === 0 && filters.priceRange[0] === 0 && filters.priceRange[1] === 100000000) {
                    setInitialProducts(fetchedProducts);
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        const t = setTimeout(fetchData, 400);
        return () => clearTimeout(t);
    }, [id, filters]);

    const paginatedProducts = useMemo(() => {
        const start = (pagination.current - 1) * pagination.pageSize;
        return allProducts.slice(start, start + pagination.pageSize);
    }, [allProducts, pagination.current, pagination.pageSize]);

    const updateFilter = (key, value) => {
        setFilters((prev) => ({ ...prev, [key]: value }));
        setPagination((prev) => ({ ...prev, current: 1 }));
    };

    const clearAllAttrFilters = () => {
        setFilters((prev) => ({ ...prev, brand: '', attrValues: [] }));
        setPagination((prev) => ({ ...prev, current: 1 }));
    };

    // THUẬT TOÁN BÓC TÁCH THUỘC TÍNH ĐỘNG TỪ SẢN PHẨM
    const dynamicFilters = useMemo(() => {
        const filterMap = {};
        // Lấy danh sách gốc để các ô checkbox không bị biến mất khi khách đang click lọc
        const sourceProducts = initialProducts.length > 0 ? initialProducts : allProducts;

        sourceProducts.forEach(product => {
            if (product.attributes && Array.isArray(product.attributes)) {
                product.attributes.forEach(attr => {
                    const name = attr.name;
                    const value = attr.value;
                    if (!name || !value) return;

                    if (!filterMap[name]) filterMap[name] = new Set();
                    filterMap[name].add(value);
                });
            }
        });

        // Chuyển sang dạng mảng và sắp xếp thông số (VD: 8GB xếp trước 16GB)
        return Object.keys(filterMap).map(key => {
            const sortedValues = Array.from(filterMap[key]).sort((a, b) => {
                const numA = parseInt(a.replace(/\D/g, '')) || 0;
                const numB = parseInt(b.replace(/\D/g, '')) || 0;
                if (numA && numB) return numA - numB;
                return a.localeCompare(b);
            });
            return { label: key, values: sortedValues };
        });
    }, [initialProducts, allProducts]);

    // Active tag list
    const activeTags = [
        ...(filters.brand ? [{ label: filters.brand, key: 'brand' }] : []),
        ...filters.attrValues.map((v) => ({ label: v, key: `attrValues:${v}` })),
    ];

    const formatPrice = (v) =>
        v >= 1000000
            ? `${(v / 1000000).toFixed(0)}tr`
            : `${(v / 1000).toFixed(0)}k`;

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
                                        onChange={(value) => updateFilter('priceRange', value)}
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

                                {/* Hãng sản xuất */}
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

                                {/* Lọc nhanh theo thông số */}
                                <div className={cx('filter-section')}>
                                    <span className={cx('filter-label')}>
                                        <ThunderboltOutlined style={{ marginRight: 5 }} />Lọc theo thông số
                                    </span>

                                    {dynamicFilters.map((group) => {
                                        const isExpanded = expandedFilters[group.label];
                                        // Chỉ hiện 5 phần tử đầu tiên, phần còn lại ẩn sau nút Xem thêm
                                        const displayValues = isExpanded ? group.values : group.values.slice(0, 5);

                                        return (
                                            <div key={group.label} className={cx('quick-filter-group')}>
                                                <span className={cx('quick-filter-group-label')}>
                                                    {group.label} <span style={{fontSize: 12, fontWeight: 400, color: '#888'}}>({group.values.length})</span>
                                                </span>
                                                <div className={cx('quick-filter-tags')}>
                                                    {displayValues.map((val) => {
                                                        const isActive = filters.attrValues.includes(val);
                                                        return (
                                                            <span
                                                                key={val}
                                                                className={cx(isActive ? 'filter-tag-active' : 'filter-tag')}
                                                                onClick={() => {
                                                                    setFilters((prev) => ({
                                                                        ...prev,
                                                                        attrValues: isActive
                                                                            ? prev.attrValues.filter((v) => v !== val)
                                                                            : [...prev.attrValues, val],
                                                                    }));
                                                                    setPagination((prev) => ({ ...prev, current: 1 }));
                                                                }}
                                                            >
                                                                {val}
                                                            </span>
                                                        );
                                                    })}
                                                </div>
                                                {group.values.length > 5 && (
                                                    <div
                                                        style={{ fontSize: 13, color: '#1d4ed8', cursor: 'pointer', marginTop: 6, fontWeight: 500 }}
                                                        onClick={() => setExpandedFilters(prev => ({ ...prev, [group.label]: !isExpanded }))}
                                                    >
                                                        {isExpanded ? 'Thu gọn bớt' : `Xem thêm ${group.values.length - 5} lựa chọn...`}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}

                                    <div className={cx('manual-input')} style={{ marginTop: 8 }}>
                                        <Search
                                            placeholder="Nhập thủ công: DDR5, 512GB..."
                                            allowClear
                                            onSearch={(val) => {
                                                if (val && !filters.attrValues.includes(val)) {
                                                    setFilters((prev) => ({
                                                        ...prev,
                                                        attrValues: [...prev.attrValues, val],
                                                    }));
                                                    setPagination((prev) => ({ ...prev, current: 1 }));
                                                }
                                            }}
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
                                categoryId={id}
                                filters={availableFilters}
                                selectedIds={filters.componentIds}
                            />
                        </div>
                    </Col>

                    {/* ─── MAIN CONTENT ─── */}
                    <Col xs={24} md={17} lg={18}>
                        {/* Result bar */}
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
                                            onClose={() => {
                                                if (tag.key === 'brand') {
                                                    updateFilter('brand', '');
                                                } else {
                                                    const val = tag.key.replace('attrValues:', '');
                                                    setFilters((prev) => ({
                                                        ...prev,
                                                        attrValues: prev.attrValues.filter((v) => v !== val),
                                                    }));
                                                    setPagination((prev) => ({ ...prev, current: 1 }));
                                                }
                                            }}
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

                        {/* Products */}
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

export default Category;
