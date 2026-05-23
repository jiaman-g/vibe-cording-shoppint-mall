const mongoose = require("mongoose");
const { Product, PRODUCT_CATEGORIES } = require("../models/Product");

function badRequest(res, message) {
  return res.status(400).json({ error: message });
}

function parsePrice(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function validateCreateBody(body) {
  const { sku, name, price, category, image, description } = body;

  if (sku == null || String(sku).trim() === "") {
    return "sku는 필수입니다.";
  }
  if (name == null || String(name).trim() === "") {
    return "name은 필수입니다.";
  }
  const parsedPrice = parsePrice(price);
  if (parsedPrice == null) {
    return "price는 0 이상의 숫자여야 합니다.";
  }
  if (parsedPrice < 0) {
    return "price는 0 이상이어야 합니다.";
  }
  if (category == null || String(category).trim() === "") {
    return "category는 필수입니다.";
  }
  if (!PRODUCT_CATEGORIES.includes(category)) {
    return `category는 ${PRODUCT_CATEGORIES.join(", ")} 중 하나여야 합니다.`;
  }
  if (image == null || String(image).trim() === "") {
    return "image는 필수입니다.";
  }
  if (description != null && typeof description !== "string") {
    return "description은 문자열이어야 합니다.";
  }

  return null;
}

function validatePatchBody(body) {
  const keys = ["sku", "name", "price", "category", "image", "description"];
  const extra = Object.keys(body).filter((k) => !keys.includes(k));
  if (extra.length > 0) {
    return `허용되지 않은 필드: ${extra.join(", ")}`;
  }
  if (body.sku !== undefined && String(body.sku).trim() === "") {
    return "sku는 빈 문자열일 수 없습니다.";
  }
  if (body.name !== undefined && String(body.name).trim() === "") {
    return "name은 빈 문자열일 수 없습니다.";
  }
  if (body.price !== undefined) {
    const parsedPrice = parsePrice(body.price);
    if (parsedPrice == null || parsedPrice < 0) {
      return "price는 0 이상의 숫자여야 합니다.";
    }
  }
  if (body.category !== undefined && !PRODUCT_CATEGORIES.includes(body.category)) {
    return `category는 ${PRODUCT_CATEGORIES.join(", ")} 중 하나여야 합니다.`;
  }
  if (body.image !== undefined && String(body.image).trim() === "") {
    return "image는 빈 문자열일 수 없습니다.";
  }
  if (
    body.description !== undefined &&
    body.description != null &&
    typeof body.description !== "string"
  ) {
    return "description은 문자열이어야 합니다.";
  }
  return null;
}

function handleProductError(err, res, next) {
  if (err.code === 11000) {
    return res.status(409).json({ error: "이미 사용 중인 sku입니다." });
  }
  if (err instanceof mongoose.Error.ValidationError) {
    return badRequest(
      res,
      Object.values(err.errors)
        .map((e) => e.message)
        .join(" "),
    );
  }
  return next(err);
}

async function createProduct(req, res, next) {
  const msg = validateCreateBody(req.body);
  if (msg) return badRequest(res, msg);

  const { sku, name, price, category, image, description } = req.body;
  const parsedPrice = parsePrice(price);

  try {
    const product = await Product.create({
      sku: String(sku).trim(),
      name: String(name).trim(),
      price: parsedPrice,
      category,
      image: String(image).trim(),
      description:
        description == null || description === ""
          ? undefined
          : String(description).trim(),
    });
    return res.status(201).json(product.toJSON());
  } catch (err) {
    return handleProductError(err, res, next);
  }
}

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 4;
const MAX_LIMIT = 100;

function parsePagination(query) {
  const page = Math.max(DEFAULT_PAGE, Number.parseInt(String(query.page), 10) || DEFAULT_PAGE);
  const limit = Math.min(
    MAX_LIMIT,
    Math.max(1, Number.parseInt(String(query.limit), 10) || DEFAULT_LIMIT),
  );
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

async function listProducts(req, res) {
  const filter = {};
  const { category } = req.query;
  if (category != null && String(category).trim() !== "") {
    if (!PRODUCT_CATEGORIES.includes(String(category))) {
      return badRequest(
        res,
        `category는 ${PRODUCT_CATEGORIES.join(", ")} 중 하나여야 합니다.`,
      );
    }
    filter.category = String(category);
  }

  const { page, limit, skip } = parsePagination(req.query);
  const [total, items] = await Promise.all([
    Product.countDocuments(filter),
    Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
  ]);
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return res.json({
    items,
    page,
    limit,
    total,
    totalPages,
  });
}

async function getProductById(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return badRequest(res, "유효하지 않은 id입니다.");
  }
  const product = await Product.findById(id).lean();
  if (!product) {
    return res.status(404).json({ error: "상품을 찾을 수 없습니다." });
  }
  return res.json(product);
}

async function updateProduct(req, res, next) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return badRequest(res, "유효하지 않은 id입니다.");
  }
  const msg = validatePatchBody(req.body);
  if (msg) return badRequest(res, msg);
  if (Object.keys(req.body).length === 0) {
    return badRequest(res, "수정할 필드를 보내주세요.");
  }

  const patch = {};
  if (req.body.sku !== undefined) patch.sku = String(req.body.sku).trim();
  if (req.body.name !== undefined) patch.name = String(req.body.name).trim();
  if (req.body.price !== undefined) patch.price = parsePrice(req.body.price);
  if (req.body.category !== undefined) patch.category = req.body.category;
  if (req.body.image !== undefined) patch.image = String(req.body.image).trim();
  if (req.body.description !== undefined) {
    patch.description =
      req.body.description == null || req.body.description === ""
        ? null
        : String(req.body.description).trim();
  }

  try {
    const product = await Product.findByIdAndUpdate(id, patch, {
      new: true,
      runValidators: true,
    }).lean();
    if (!product) {
      return res.status(404).json({ error: "상품을 찾을 수 없습니다." });
    }
    return res.json(product);
  } catch (err) {
    return handleProductError(err, res, next);
  }
}

async function deleteProduct(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return badRequest(res, "유효하지 않은 id입니다.");
  }
  const deleted = await Product.findByIdAndDelete(id).lean();
  if (!deleted) {
    return res.status(404).json({ error: "상품을 찾을 수 없습니다." });
  }
  return res.json({ message: "삭제되었습니다.", product: deleted });
}

module.exports = {
  createProduct,
  listProducts,
  getProductById,
  updateProduct,
  deleteProduct,
};
