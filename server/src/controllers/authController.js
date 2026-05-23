const { User } = require("../models/User");
const { comparePassword } = require("../utils/password");
const { signToken } = require("../utils/jwt");

function badRequest(res, message) {
  return res.status(400).json({ error: message });
}

function unauthorized(res, message = "이메일 또는 비밀번호가 올바르지 않습니다.") {
  return res.status(401).json({ error: message });
}

function validateLoginBody(body) {
  const { email, password } = body;
  if (email == null || String(email).trim() === "") {
    return "email은 필수입니다.";
  }
  if (password == null || String(password) === "") {
    return "password는 필수입니다.";
  }
  return null;
}

/** POST /auth/login — 이메일·비밀번호 로그인 */
async function login(req, res, next) {
  const msg = validateLoginBody(req.body);
  if (msg) return badRequest(res, msg);

  const email = String(req.body.email).trim().toLowerCase();
  const password = String(req.body.password);

  try {
    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      return unauthorized(res);
    }

    const passwordOk = await comparePassword(password, user.password);
    if (!passwordOk) {
      return unauthorized(res);
    }

    const token = signToken({
      sub: user._id.toString(),
      email: user.email,
      user_type: user.user_type,
    });

    return res.status(200).json({
      message: "로그인에 성공했습니다.",
      token,
      user: user.toJSON(),
    });
  } catch (err) {
    if (err.message && err.message.includes("JWT_SECRET")) {
      return res.status(500).json({ error: "서버 인증 설정이 올바르지 않습니다." });
    }
    return next(err);
  }
}

module.exports = { login };
