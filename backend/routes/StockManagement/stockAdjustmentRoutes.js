import express from "express";

import {
    addStockAdjustment,
    updateStockAdjustment,
    getStockAdjustments,
    getStockAdjustmentById,
} from "../../controllers/StockManagement/stockAdjustmentController.js";
import userAuth from "../../middleware/userAuth.js";
import adminAuth from "../../middleware/adminAuth.js";
const router = express.Router();

// GET all adjustments with cursor pagination and filters
router.get("/", userAuth,adminAuth,getStockAdjustments);

// GET one adjustment by ID
router.get("/:id",userAuth,adminAuth, getStockAdjustmentById);

// ADD stock adjustment
router.post("/",userAuth,adminAuth, addStockAdjustment);

// UPDATE stock adjustment
router.put("/:id",userAuth,adminAuth, updateStockAdjustment);

export default router;