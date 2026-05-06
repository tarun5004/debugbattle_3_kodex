const seedProducts = require('../data/dummyjson-products-full.json');

let nextId = 100000;
let products = seedProducts.map((product) => ({
  ...product,
  _id: String(product.id),
  name: product.title,
  image: product.thumbnail || product.images?.[0] || '',
}));

function productMatches(product, search) {
  if (!search) return true;

  const text = [
    product.name,
    product.title,
    product.description,
    product.brand,
    product.sku,
    ...(product.tags || []),
  ]
    .join(' ')
    .toLowerCase();

  return text.includes(search.toLowerCase());
}

function findProductIndex(id) {
  return products.findIndex((product) => product._id === id || String(product.id) === id);
}

function normalizeProduct(body, current = {}) {
  const name = (body.name || body.title || current.name || '').trim();

  return {
    ...body,
    name,
    title: body.title || name,
    image: body.image || body.thumbnail || body.images?.[0] || current.image || '',
  };
}

const getProducts = (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const search = (req.query.search || '').trim();
  const category = req.query.category || '';

  const filtered = products.filter((product) => (
    (!category || product.category === category) && productMatches(product, search)
  ));

  const total = filtered.length;
  const pages = Math.max(Math.ceil(total / limit), 1);
  const currentPage = Math.min(page, pages);
  const start = (currentPage - 1) * limit;
  const data = filtered.slice(start, start + limit);

  res.status(200).json({
    success: true,
    count: data.length,
    total,
    page: currentPage,
    pages,
    data,
  });
};

const getProductById = (req, res) => {
  const product = products[findProductIndex(req.params.id)];

  if (!product) {
    return res.status(404).json({
      success: false,
      message: 'Product not found',
    });
  }

  return res.status(200).json({
    success: true,
    data: product,
  });
};

const createProduct = (req, res) => {
  const product = normalizeProduct(req.body);

  if (!product.name || product.price === undefined || product.price === '') {
    return res.status(400).json({
      success: false,
      message: 'Please provide name and price',
    });
  }

  const newProduct = {
    ...product,
    _id: String(nextId),
    id: nextId,
  };

  nextId += 1;
  products = [newProduct, ...products];

  return res.status(201).json({
    success: true,
    data: newProduct,
  });
};

const updateProduct = (req, res) => {
  const index = findProductIndex(req.params.id);

  if (index === -1) {
    return res.status(404).json({
      success: false,
      message: 'Product not found',
    });
  }

  products[index] = {
    ...products[index],
    ...normalizeProduct(req.body, products[index]),
  };

  return res.status(200).json({
    success: true,
    data: products[index],
  });
};

const deleteProduct = (req, res) => {
  const index = findProductIndex(req.params.id);

  if (index === -1) {
    return res.status(404).json({
      success: false,
      message: 'Product not found',
    });
  }

  products.splice(index, 1);

  return res.status(200).json({
    success: true,
    message: 'Product deleted successfully',
    data: {},
  });
};

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
