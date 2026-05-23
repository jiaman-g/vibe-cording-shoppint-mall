const express = require("express");
const productController = require("../controllers/productController");
const { authenticate, requireAdmin } = require("../middleware/auth");

const router = express.Router();

router.get("/", productController.listProducts);
router.get("/:id", productController.getProductById);

router.post("/", authenticate, requireAdmin, productController.createProduct);
router.patch("/:id", authenticate, requireAdmin, productController.updateProduct);
router.delete("/:id", authenticate, requireAdmin, productController.deleteProduct);

module.exports = router;
