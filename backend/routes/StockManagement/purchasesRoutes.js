import express from "express";

import {
    addPurchase,
    updatePurchase,
    getPurchases,
    getPurchaseById,
} from "../../controllers/StockManagement/purchasesController.js";
import userAuth from "../../middleware/userAuth.js";
import adminAuth from "../../middleware/adminAuth.js";

const router = express.Router();

// Get all purchases with cursor pagination
router.get("/",userAuth,adminAuth, getPurchases);

// Get one purchase with its item details
router.get("/:id",userAuth,adminAuth, getPurchaseById);

// Add a new purchase
router.post("/",userAuth,adminAuth, addPurchase);

// Update an existing purchase
router.put("/:id",userAuth,adminAuth, updatePurchase);

export default router;