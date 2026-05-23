const express = require("express");
const orderController = require("../controllers/orderController");
const { authenticate, requireAdmin } = require("../middleware/auth");

const router = express.Router();

router.use(authenticate);

router.post("/", orderController.createOrder);
router.get("/", orderController.listOrders);
router.get("/:id", orderController.getOrderById);

router.patch("/:id", requireAdmin, orderController.updateOrder);
router.delete("/:id", requireAdmin, orderController.deleteOrder);

module.exports = router;
