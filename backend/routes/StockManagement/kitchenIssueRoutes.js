
import express from "express";

import {
    addKitchenIssueStock,
    updateKitchenIssueStock,
    getKitchenIssueStocks,
    getKitchenIssueStockById,
} from "../../controllers/StockManagement/kitchenIssueController.js";
import userAuth from "../../middleware/userAuth.js";
import adminAuth from "../../middleware/adminAuth.js";
const router = express.Router();

// GET all kitchen issues (cursor pagination and filters)
router.get("/", userAuth,adminAuth,getKitchenIssueStocks);

// GET a single kitchen issue with its item details
router.get("/:id", userAuth,adminAuth,getKitchenIssueStockById);

// ADD a new kitchen issue
router.post("/",userAuth,adminAuth, addKitchenIssueStock);

// UPDATE an existing kitchen issue
router.put("/:id",userAuth,adminAuth, updateKitchenIssueStock);

export default router;
