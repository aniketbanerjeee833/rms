import express from "express";

import {
    getItems,
    getItemById,
    addItem,
    updateItem,
    getItemMasterCategories,
} from "../../controllers/StockManagement/itemsController.js";
import userAuth from "../../middleware/userAuth.js";
import adminAuth from "../../middleware/adminAuth.js";

const router = express.Router();

router.get("/",userAuth,adminAuth, getItems);
router.get("/:id",userAuth,adminAuth, getItemById);
router.post("/", userAuth,adminAuth,addItem);
router.put("/:id",userAuth,adminAuth, updateItem);


router.get("/categories", userAuth, adminAuth, getItemMasterCategories);

export default router;

// INSERT INTO items_master_category (category_name)
// SELECT DISTINCT TRIM(category)
// FROM items_master
// WHERE category IS NOT NULL
//   AND TRIM(category) <> '';


//  ALTER TABLE items_master
// ADD COLUMN category_id BIGINT  NULL AFTER `category`