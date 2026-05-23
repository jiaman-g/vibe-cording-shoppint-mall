const mongoose = require("mongoose");
const { Order, ORDER_STATUSES, PAYMENT_STATUSES } = require("../models/Order");
const { Product } = require("../models/Product");

const FREE_SHIPPING_THRESHOLD = 12918;
const SHIPPING_FEE = 5000;
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

function badRequest(res, message) {
  return res.status(400).json({ error: message });
}

function forbidden(res, message = "권한이 없습니다.") {
  return res.status(403).json({ error: message });
}

function isAdmin(req) {
  return req.auth?.user_type === "admin";
}

function parsePagination(query) {
  const page = Math.max(DEFAULT_PAGE, Number.parseInt(String(query.page), 10) || DEFAULT_PAGE);
  const limit = Math.min(
    MAX_LIMIT,
    Math.max(1, Number.parseInt(String(query.limit), 10) || DEFAULT_LIMIT),
  );
  return { page, limit, skip: (page - 1) * limit };
}

function parseQuantity(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) return null;
  return n;
}

function parseMoney(value, defaultValue = 0) {
  if (value === undefined || value === null || value === "") return defaultValue;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

function generateOrderNumber() {
  const now = new Date();
  const date = now.toISOString().slice(0, 10).replace(/-/g, "");
  const time = String(now.getTime()).slice(-6);
  const random = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `ORD-${date}-${time}${random}`;
}

function validateShippingAddress(address) {
  if (address == null || typeof address !== "object" || Array.isArray(address)) {
    return "shippingAddress는 필수입니다.";
  }
  if (address.receiverName == null || String(address.receiverName).trim() === "") {
    return "receiverName은 필수입니다.";
  }
  if (address.phone == null || String(address.phone).trim() === "") {
    return "phone은 필수입니다.";
  }
  if (address.address1 == null || String(address.address1).trim() === "") {
    return "address1은 필수입니다.";
  }
  if (address.postalCode != null && typeof address.postalCode !== "string") {
    return "postalCode는 문자열이어야 합니다.";
  }
  if (address.address2 != null && typeof address.address2 !== "string") {
    return "address2는 문자열이어야 합니다.";
  }
  return null;
}

function normalizeShippingAddress(address) {
  return {
    receiverName: String(address.receiverName).trim(),
    phone: String(address.phone).trim(),
    postalCode:
      address.postalCode == null || address.postalCode === ""
        ? undefined
        : String(address.postalCode).trim(),
    address1: String(address.address1).trim(),
    address2:
      address.address2 == null || address.address2 === ""
        ? undefined
        : String(address.address2).trim(),
  };
}

function validateCreateBody(body) {
  if (!Array.isArray(body.items) || body.items.length === 0) {
    return "items는 최소 1개 이상이어야 합니다.";
  }
  for (const item of body.items) {
    if (item == null || typeof item !== "object" || Array.isArray(item)) {
      return "items 형식이 올바르지 않습니다.";
    }
    if (!mongoose.isValidObjectId(item.productId)) {
      return "유효하지 않은 productId가 포함되어 있습니다.";
    }
    if (parseQuantity(item.quantity) == null) {
      return "quantity는 1 이상의 정수여야 합니다.";
    }
  }
  const addressMsg = validateShippingAddress(body.shippingAddress);
  if (addressMsg) return addressMsg;
  if (body.paymentMethod != null && typeof body.paymentMethod !== "string") {
    return "paymentMethod는 문자열이어야 합니다.";
  }
  if (body.memo != null && typeof body.memo !== "string") {
    return "memo는 문자열이어야 합니다.";
  }
  if (parseMoney(body.discountAmount, 0) == null) {
    return "discountAmount는 0 이상의 숫자여야 합니다.";
  }
  return null;
}

async function buildOrderItems(rawItems) {
  const quantityByProduct = new Map();
  for (const item of rawItems) {
    const productId = String(item.productId);
    quantityByProduct.set(
      productId,
      (quantityByProduct.get(productId) || 0) + parseQuantity(item.quantity),
    );
  }

  const ids = [...quantityByProduct.keys()];
  const products = await Product.find({ _id: { $in: ids } }).lean();
  if (products.length !== ids.length) {
    return { error: "존재하지 않는 상품이 포함되어 있습니다." };
  }

  const items = products.map((product) => {
    const quantity = quantityByProduct.get(String(product._id));
    const lineTotal = product.price * quantity;
    return {
      product: product._id,
      sku: product.sku,
      name: product.name,
      price: product.price,
      quantity,
      image: product.image,
      category: product.category,
      lineTotal,
    };
  });

  return { items };
}

function handleOrderError(err, res, next) {
  if (err.code === 11000) {
    return res.status(409).json({ error: "주문번호가 중복되었습니다. 다시 시도해 주세요." });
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

async function createOrder(req, res, next) {
  const msg = validateCreateBody(req.body);
  if (msg) return badRequest(res, msg);

  try {
    const built = await buildOrderItems(req.body.items);
    if (built.error) return badRequest(res, built.error);

    const subtotal = built.items.reduce((sum, item) => sum + item.lineTotal, 0);
    const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
    const discountAmount = parseMoney(req.body.discountAmount, 0);
    const totalAmount = Math.max(0, subtotal + shippingFee - discountAmount);

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      user: req.auth.userId,
      items: built.items,
      subtotal,
      shippingFee,
      discountAmount,
      totalAmount,
      shippingAddress: normalizeShippingAddress(req.body.shippingAddress),
      paymentMethod:
        req.body.paymentMethod == null || req.body.paymentMethod === ""
          ? undefined
          : String(req.body.paymentMethod).trim(),
      memo:
        req.body.memo == null || req.body.memo === ""
          ? undefined
          : String(req.body.memo).trim(),
    });

    return res.status(201).json(order.toJSON());
  } catch (err) {
    return handleOrderError(err, res, next);
  }
}

async function listOrders(req, res) {
  const filter = isAdmin(req) ? {} : { user: req.auth.userId };
  const { status, paymentStatus } = req.query;

  if (status != null && String(status).trim() !== "") {
    if (!ORDER_STATUSES.includes(String(status))) {
      return badRequest(res, `status는 ${ORDER_STATUSES.join(", ")} 중 하나여야 합니다.`);
    }
    filter.status = String(status);
  }

  if (paymentStatus != null && String(paymentStatus).trim() !== "") {
    if (!PAYMENT_STATUSES.includes(String(paymentStatus))) {
      return badRequest(
        res,
        `paymentStatus는 ${PAYMENT_STATUSES.join(", ")} 중 하나여야 합니다.`,
      );
    }
    filter.paymentStatus = String(paymentStatus);
  }

  const { page, limit, skip } = parsePagination(req.query);
  let listQuery = Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit);
  if (isAdmin(req)) {
    listQuery = listQuery.populate("user", "name email phone");
  }
  const [total, items] = await Promise.all([
    Order.countDocuments(filter),
    listQuery.lean(),
  ]);
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return res.json({ items, page, limit, total, totalPages });
}

async function getOrderById(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return badRequest(res, "유효하지 않은 id입니다.");
  }

  let orderQuery = Order.findById(id);
  if (isAdmin(req)) {
    orderQuery = orderQuery.populate("user", "name email phone");
  }
  const order = await orderQuery.lean();
  if (!order) {
    return res.status(404).json({ error: "주문을 찾을 수 없습니다." });
  }
  if (!isAdmin(req) && String(order.user) !== req.auth.userId) {
    return forbidden(res);
  }
  return res.json(order);
}

function validatePatchBody(body) {
  const keys = ["status", "paymentStatus", "paymentMethod", "paidAt", "memo", "trackingNumber"];
  const extra = Object.keys(body).filter((k) => !keys.includes(k));
  if (extra.length > 0) {
    return `허용되지 않은 필드: ${extra.join(", ")}`;
  }
  if (body.status !== undefined && !ORDER_STATUSES.includes(body.status)) {
    return `status는 ${ORDER_STATUSES.join(", ")} 중 하나여야 합니다.`;
  }
  if (
    body.paymentStatus !== undefined &&
    !PAYMENT_STATUSES.includes(body.paymentStatus)
  ) {
    return `paymentStatus는 ${PAYMENT_STATUSES.join(", ")} 중 하나여야 합니다.`;
  }
  if (body.paymentMethod !== undefined && body.paymentMethod != null && typeof body.paymentMethod !== "string") {
    return "paymentMethod는 문자열이어야 합니다.";
  }
  if (body.memo !== undefined && body.memo != null && typeof body.memo !== "string") {
    return "memo는 문자열이어야 합니다.";
  }
  if (
    body.trackingNumber !== undefined &&
    body.trackingNumber != null &&
    typeof body.trackingNumber !== "string"
  ) {
    return "trackingNumber는 문자열이어야 합니다.";
  }
  if (body.paidAt !== undefined && body.paidAt != null && Number.isNaN(Date.parse(body.paidAt))) {
    return "paidAt은 유효한 날짜여야 합니다.";
  }
  return null;
}

async function updateOrder(req, res, next) {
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
  if (req.body.status !== undefined) patch.status = req.body.status;
  if (req.body.paymentStatus !== undefined) patch.paymentStatus = req.body.paymentStatus;
  if (req.body.paymentMethod !== undefined) {
    patch.paymentMethod =
      req.body.paymentMethod == null || req.body.paymentMethod === ""
        ? null
        : String(req.body.paymentMethod).trim();
  }
  if (req.body.memo !== undefined) {
    patch.memo =
      req.body.memo == null || req.body.memo === "" ? null : String(req.body.memo).trim();
  }
  if (req.body.trackingNumber !== undefined) {
    patch.trackingNumber =
      req.body.trackingNumber == null || req.body.trackingNumber === ""
        ? null
        : String(req.body.trackingNumber).trim();
  }
  if (req.body.paidAt !== undefined) {
    patch.paidAt = req.body.paidAt == null ? null : new Date(req.body.paidAt);
  }
  if (req.body.paymentStatus === "paid" && req.body.paidAt === undefined) {
    patch.paidAt = new Date();
  }

  try {
    const order = await Order.findByIdAndUpdate(id, patch, {
      new: true,
      runValidators: true,
    }).lean();
    if (!order) {
      return res.status(404).json({ error: "주문을 찾을 수 없습니다." });
    }
    return res.json(order);
  } catch (err) {
    return handleOrderError(err, res, next);
  }
}

async function deleteOrder(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return badRequest(res, "유효하지 않은 id입니다.");
  }
  const deleted = await Order.findByIdAndDelete(id).lean();
  if (!deleted) {
    return res.status(404).json({ error: "주문을 찾을 수 없습니다." });
  }
  return res.json({ message: "삭제되었습니다.", order: deleted });
}

module.exports = {
  createOrder,
  listOrders,
  getOrderById,
  updateOrder,
  deleteOrder,
};
