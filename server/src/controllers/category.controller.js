const { BadRequestError } = require('../core/error.response');
const { OK, Created, InternalServerError } = require('../core/success.response');
const modelCategory = require('../models/category.model');
const modelProduct = require('../models/products.model');
const modelProductAttributes = require('../models/productAttributes.model');
const { Op } = require('sequelize');

class controllerCategory {
    async createCategory(req, res) {
        const { name, image } = req.body;
        if (!name || !image) {
            throw new BadRequestError('Tên và ảnh là bắt buộc');
        }
        const category = await modelCategory.create({ name, image });
        new Created({
            message: 'Create category successfully',
            metadata: category,
        }).send(res);
    }

    async getAllCategory(req, res) {
        const categories = await modelCategory.findAll({});
        new OK({
            message: 'Get all category successfully',
            metadata: categories,
        }).send(res);
    }

    async deleteCategory(req, res) {
        const { id } = req.query;
        const category = await modelCategory.findByPk(id);
        if (!category) {
            throw new BadRequestError('Category not found');
        }
        const result = await category.destroy();
        new OK({
            message: 'Delete category successfully',
            metadata: result,
        }).send(res);
    }

    async updateCategory(req, res) {
        const { name, image, id } = req.body;
        const category = await modelCategory.findByPk(id);
        if (!category) {
            throw new BadRequestError('Category not found');
        }
        const result = await category.update({ name, image });
        new OK({ message: 'Thành công', metadata: result }).send(res);
    }

    // Lọc bộ lọc linh kiện từ productAttributes (không còn dùng cột cpu/ram cũ)
    async getCategoryByComponentTypes(req, res) {
        const { categoryId } = req.query;

        let whereClause = {};
        if (categoryId) {
            whereClause.categoryId = categoryId;
        }

        const products = await modelProduct.findAll({
            where: whereClause,
            include: [{ model: modelProductAttributes, as: 'attributes' }],
            attributes: ['id', 'name', 'componentType'],
        });

        const componentGroups = {};

        products.forEach((product) => {
            const attrs = product.attributes || [];
            const componentType = product.componentType;

            // Linh kiện đơn lẻ (không phải pc) → nhóm theo componentType
            if (componentType && componentType !== 'pc') {
                if (!componentGroups[componentType]) componentGroups[componentType] = {};
                if (!componentGroups[componentType][product.name]) componentGroups[componentType][product.name] = [];
                componentGroups[componentType][product.name].push({ id: product.id, name: product.name });
            }

            // Trích xuất từ attributes của pc
            attrs.forEach((attr) => {
                const key = attr.key.toLowerCase().replace(/\s+/g, '');
                let groupKey = null;

                if (key.includes('cpu')) groupKey = 'cpu';
                else if (key.includes('ram')) groupKey = 'ram';
                else if (key.includes('card') || key.includes('vga') || key.includes('gpu')) groupKey = 'vga';
                else if (key.includes('main') || key.includes('mainboard')) groupKey = 'mainboard';
                else if (key.includes('cứng') || key.includes('ssd') || key.includes('nvme') || key.includes('storage')) {
                    groupKey = attr.value.toLowerCase().includes('hdd') ? 'hdd' : 'ssd';
                }
                else if (key.includes('nguồn') || key.includes('power')) groupKey = 'power';
                else if (key.includes('tản') || key.includes('cooler')) groupKey = 'cooler';
                else if (key.includes('case') || key.includes('vỏ')) groupKey = 'case';

                if (groupKey) {
                    if (!componentGroups[groupKey]) componentGroups[groupKey] = {};
                    if (!componentGroups[groupKey][attr.value]) componentGroups[groupKey][attr.value] = [];
                    componentGroups[groupKey][attr.value].push({ id: product.id, name: attr.value });
                }
            });
        });

        const result = [];
        Object.entries(componentGroups).forEach(([type, components]) => {
            const typeComponents = [];
            Object.entries(components).forEach(([name, prods]) => {
                prods.forEach((p) => {
                    typeComponents.push({ id: `${type}-${p.id}`, name, type, productId: p.id });
                });
            });
            if (typeComponents.length > 0) {
                result.push({ type, label: type, components: typeComponents });
            }
        });

        new OK({ message: 'Get component parts successfully', metadata: result }).send(res);
    }

    async getAllProductsWithFilters(req, res) {
        try {
            const { search, minPrice, maxPrice, sort, brand, attrValue } = req.query;

            let whereClause = {};
            let order = [];
            let includeClause = [{ model: modelProductAttributes, as: 'attributes' }];

            // Sắp xếp
            switch (sort) {
                case 'price-asc': order.push(['price', 'ASC']); break;
                case 'price-desc': order.push(['price', 'DESC']); break;
                case 'discount': order.push(['discount', 'DESC']); break;
                default: order.push(['createdAt', 'DESC']);
            }

            // Tìm kiếm theo tên
            if (search && search.trim() !== '') {
                whereClause.name = { [Op.like]: `%${search}%` };
            }

            // Lọc theo giá
            if (minPrice || maxPrice) {
                whereClause.price = {};
                if (minPrice) whereClause.price[Op.gte] = Number(minPrice);
                if (maxPrice) whereClause.price[Op.lte] = Number(maxPrice);
            }

            // Lọc theo hãng hoặc giá trị attribute
            const attrFilter = brand || attrValue;
            if (attrFilter && attrFilter.trim() !== '') {
                includeClause = [{
                    model: modelProductAttributes,
                    as: 'attributes',
                    required: true,
                    where: { value: { [Op.like]: `%${attrFilter}%` } },
                }];
            }

            let products = await modelProduct.findAll({
                where: whereClause,
                include: includeClause,
                order,
                distinct: true,
            });

            // Fetch lại đầy đủ attributes sau khi đã lọc
            if (attrFilter) {
                const ids = products.map(p => p.id);
                products = ids.length > 0
                    ? await modelProduct.findAll({
                        where: { ...whereClause, id: { [Op.in]: ids } },
                        include: [{ model: modelProductAttributes, as: 'attributes' }],
                        order,
                    })
                    : [];
            }

            // Sắp xếp theo giá sau giảm giá
            if (sort === 'price-asc' || sort === 'price-desc') {
                products.sort((a, b) => {
                    const priceA = a.price * (1 - a.discount / 100);
                    const priceB = b.price * (1 - b.discount / 100);
                    return sort === 'price-asc' ? priceA - priceB : priceB - priceA;
                });
            }

            new OK({
                message: 'Get products successfully',
                metadata: { products, filters: [] },
            }).send(res);
        } catch (error) {
            console.error('Error fetching products:', error);
            new InternalServerError({
                message: 'Error fetching products',
                error: error.message,
            }).send(res);
        }
    }
}

module.exports = new controllerCategory();
