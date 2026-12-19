const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");

const getRole = (role) => role === "user" ? "student" : role;

const authMiddleware = async (req, res, next) => {
  const authorization = req.headers.authorization || "";
  const match = authorization.match(/^Bearer\s+(\S+)$/i);
  if (!match) {
    return res.status(401).json({ message: "Потрібна авторизація" });
  }

  let decoded;
  try {
    decoded = jwt.verify(match[1], process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch (error) {
    return res.status(401).json({ message: "Недійсний або прострочений токен" });
  }

  const userId = decoded.sub || decoded.userId || decoded.id;
  const tokenVersion = Number(decoded.tv);
  if (!mongoose.isValidObjectId(userId)) {
    return res.status(401).json({ message: "Недійсний токен" });
  }

  const user = await User.findById(userId).select("_id username email role approvalStatus tokenVersion");
  if (!user || !["student", "trainer", "admin", "user"].includes(user.role)) {
    return res.status(401).json({ message: "Обліковий запис недоступний" });
  }
  if (Number.isFinite(tokenVersion) && user.tokenVersion !== tokenVersion) {
    return res.status(401).json({ message: "Токен відкликано. Увійдіть знову." });
  }
  if (user.approvalStatus !== "approved") {
    return res.status(403).json({ message: "Обліковий запис очікує підтвердження адміністратора" });
  }

  req.user = {
    id: user._id.toString(),
    username: user.username,
    email: user.email,
    role: getRole(user.role),
  };
  return next();
};

const optionalAuth = (req, res, next) => {
  if (!req.headers.authorization) return next();
  return authMiddleware(req, res, next);
};

const requireRoles = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: "Недостатньо прав для цієї дії" });
  }
  return next();
};

const adminOnly = requireRoles("admin");

module.exports = { authMiddleware, optionalAuth, requireRoles, adminOnly };
