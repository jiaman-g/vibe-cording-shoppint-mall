const { verifyToken } = require("../utils/jwt");

function unauthorized(res, message = "인증이 필요합니다.") {
  return res.status(401).json({ error: message });
}

function forbidden(res, message = "권한이 없습니다.") {
  return res.status(403).json({ error: message });
}

/** Authorization: Bearer <token> */
function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return unauthorized(res);
  }

  const token = header.slice(7).trim();
  if (!token) {
    return unauthorized(res);
  }

  try {
    const payload = verifyToken(token);
    req.auth = {
      userId: payload.sub,
      email: payload.email,
      user_type: payload.user_type,
    };
    return next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return unauthorized(res, "토큰이 만료되었습니다.");
    }
    if (err.name === "JsonWebTokenError") {
      return unauthorized(res, "유효하지 않은 토큰입니다.");
    }
    if (err.message && err.message.includes("JWT_SECRET")) {
      return res.status(500).json({ error: "서버 인증 설정이 올바르지 않습니다." });
    }
    return next(err);
  }
}

function requireAdmin(req, res, next) {
  if (!req.auth) {
    return unauthorized(res);
  }
  if (req.auth.user_type !== "admin") {
    return forbidden(res, "관리자만 접근할 수 있습니다.");
  }
  return next();
}

module.exports = { authenticate, requireAdmin };
