const express = require("express");
const mongoose = require("mongoose");
const authRouter = require("./auth");
const ordersRouter = require("./orders");
const productsRouter = require("./products");
const usersRouter = require("./users");

const router = express.Router();

router.get("/health", (_req, res) => {
  const dbOk = mongoose.connection.readyState === 1;
  res.status(dbOk ? 200 : 503).json({
    ok: dbOk,
    db: dbOk ? "connected" : "disconnected",
  });
});

router.use("/auth", authRouter);
router.use("/orders", ordersRouter);
router.use("/products", productsRouter);
router.use("/users", usersRouter);

module.exports = router;
