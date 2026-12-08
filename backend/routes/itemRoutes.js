import express from "express";
const router = express.Router();

import {addCategory, addItem,addTaxType,eachItemBillAndInvoiceNumbers,
    eachItemSalesPurchaseDetails,editItem,getActiveTaxType,getAllCategories,getAllItems, getAllTaxTypes, printEachItemSalesPurchasesReport,
    setTaxStatus} from "../controllers/itemController.js"
import userAuth from "../middleware/userAuth.js";

import adminAuth from "../middleware/adminAuth.js";
router.post("/add-item",userAuth,addItem)
router.patch("/edit-item/:Item_Id",userAuth,editItem)
router.get("/get-all-items",userAuth,getAllItems)

router.get("/each-item-bill-and-invoice-numbers/:Item_Id",userAuth,eachItemBillAndInvoiceNumbers)
router.post("/add-category",userAuth,addCategory)
//router.get("/get-all-categories",userAuth,getAllCategories)
router.get("/get-all-categories",getAllCategories)

router.get("/each-item-sales-purchase-details/:Item_Id",userAuth,eachItemSalesPurchaseDetails)
router.post("/print-each-item-sales-purchases-report",userAuth,printEachItemSalesPurchasesReport)
router.post("/add-tax-type", userAuth,adminAuth, addTaxType);
router.get("/get-active-tax-type", userAuth, getActiveTaxType);
router.get("/get-all-tax-types", userAuth,adminAuth, getAllTaxTypes);
router.patch("/set-tax-status/:id", userAuth,adminAuth, setTaxStatus);
export default router;