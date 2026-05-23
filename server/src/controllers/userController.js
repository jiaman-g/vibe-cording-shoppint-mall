const mongoose = require("mongoose");
const { User, USER_TYPES } = require("../models/User");
const { hashPassword } = require("../utils/password");

function badRequest(res, message) {
  return res.status(400).json({ error: message });
}

function validateCreateBody(body) {
  const { email, name, password, user_type, address, phone } = body;
  if (email == null || String(email).trim() === "") {
    return "email은 필수입니다.";
  }
  if (name == null || String(name).trim() === "") {
    return "name은 필수입니다.";
  }
  if (password == null || String(password) === "") {
    return "password는 필수입니다.";
  }
  if (user_type == null || String(user_type).trim() === "") {
    return "user_type은 필수입니다.";
  }
  if (!USER_TYPES.includes(user_type)) {
    return `user_type은 ${USER_TYPES.join(", ")} 중 하나여야 합니다.`;
  }
  if (address != null && typeof address !== "string") {
    return "address는 문자열이어야 합니다.";
  }
  if (phone != null && typeof phone !== "string") {
    return "phone은 문자열이어야 합니다.";
  }
  return null;
}

function validatePatchBody(body) {
  const keys = ["email", "name", "password", "user_type", "address", "phone"];
  const extra = Object.keys(body).filter((k) => !keys.includes(k));
  if (extra.length > 0) {
    return `허용되지 않은 필드: ${extra.join(", ")}`;
  }
  if (body.email !== undefined && String(body.email).trim() === "") {
    return "email은 빈 문자열일 수 없습니다.";
  }
  if (body.name !== undefined && String(body.name).trim() === "") {
    return "name은 빈 문자열일 수 없습니다.";
  }
  if (body.password !== undefined && String(body.password) === "") {
    return "password는 빈 문자열일 수 없습니다.";
  }
  if (body.user_type !== undefined && !USER_TYPES.includes(body.user_type)) {
    return `user_type은 ${USER_TYPES.join(", ")} 중 하나여야 합니다.`;
  }
  if (
    body.address !== undefined &&
    body.address != null &&
    typeof body.address !== "string"
  ) {
    return "address는 문자열이어야 합니다.";
  }
  if (body.phone !== undefined && body.phone != null && typeof body.phone !== "string") {
    return "phone은 문자열이어야 합니다.";
  }
  return null;
}

async function createUser(req, res, next) {
  const msg = validateCreateBody(req.body);
  if (msg) return badRequest(res, msg);

  const { email, name, password, user_type, address, phone } = req.body;
  try {
    const passwordHash = await hashPassword(password);
    const user = await User.create({
      email: String(email).trim(),
      name: String(name).trim(),
      password: passwordHash,
      user_type,
      address: address == null || address === "" ? undefined : String(address).trim(),
      phone: phone == null || phone === "" ? undefined : String(phone).trim(),
    });
    return res.status(201).json(user.toJSON());
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: "이미 사용 중인 email입니다." });
    }
    if (err instanceof mongoose.Error.ValidationError) {
      return badRequest(res, Object.values(err.errors).map((e) => e.message).join(" "));
    }
    return next(err);
  }
}

async function listUsers(_req, res) {
  const users = await User.find().sort({ createdAt: -1 }).lean();
  return res.json(users);
}

async function getUserById(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return badRequest(res, "유효하지 않은 id입니다.");
  }
  const user = await User.findById(id).lean();
  if (!user) {
    return res.status(404).json({ error: "사용자를 찾을 수 없습니다." });
  }
  if (user.password != null) delete user.password;
  return res.json(user);
}

async function updateUser(req, res) {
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
  if (req.body.email !== undefined) patch.email = String(req.body.email).trim();
  if (req.body.name !== undefined) patch.name = String(req.body.name).trim();
  if (req.body.password !== undefined) {
    patch.password = await hashPassword(req.body.password);
  }
  if (req.body.user_type !== undefined) patch.user_type = req.body.user_type;
  if (req.body.address !== undefined) {
    patch.address =
      req.body.address == null || req.body.address === ""
        ? null
        : String(req.body.address).trim();
  }
  if (req.body.phone !== undefined) {
    patch.phone =
      req.body.phone == null || req.body.phone === ""
        ? null
        : String(req.body.phone).trim();
  }

  try {
    const user = await User.findByIdAndUpdate(id, patch, {
      new: true,
      runValidators: true,
    }).lean();
    if (!user) {
      return res.status(404).json({ error: "사용자를 찾을 수 없습니다." });
    }
    if (user.password != null) delete user.password;
    return res.json(user);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: "이미 사용 중인 email입니다." });
    }
    if (err instanceof mongoose.Error.ValidationError) {
      return badRequest(res, Object.values(err.errors).map((e) => e.message).join(" "));
    }
    throw err;
  }
}

async function deleteUser(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return badRequest(res, "유효하지 않은 id입니다.");
  }
  const deleted = await User.findByIdAndDelete(id).lean();
  if (!deleted) {
    return res.status(404).json({ error: "사용자를 찾을 수 없습니다." });
  }
  if (deleted.password != null) delete deleted.password;
  return res.json({ message: "삭제되었습니다.", user: deleted });
}

module.exports = {
  createUser,
  listUsers,
  getUserById,
  updateUser,
  deleteUser,
};
