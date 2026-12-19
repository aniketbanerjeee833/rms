import crypto from "crypto";
import db from "../config/db.js";
//import { sendSMS } from "../utils/smsService.js";
import {io} from "../app.js"
import { sendSMS } from "../utils/sendSMS.js";

async function generateNextId(connection, prefix, column, table) {
  const [rows] = await connection.query(
    `SELECT ${column} FROM ${table} ORDER BY id DESC LIMIT 1 FOR UPDATE`
  );

  if (rows.length === 0) return prefix + "00001";

  const lastId = rows[0][column];
  const num = parseInt(lastId.replace(prefix, ""), 10) + 1;

  return prefix + num.toString().padStart(5, "0");
}
async function generateNextInvoiceId(connection, prefix, column, table) {
  const [rows] = await connection.query(
    `SELECT ${column} FROM ${table} ORDER BY id DESC LIMIT 1`
  );

  if (rows.length === 0) return prefix + "001";

  const lastId = rows[0][column];
  const num = parseInt(lastId.replace(prefix, ""), 10) + 1;

  return prefix + num.toString().padStart(3, "0");
}

//  const generateSms = async (req, res, next) => {
//   let connection;

//   try {
//     const { Order_Id } = req.params;
//     const {
//       Customer_Name,
//       Customer_Phone,
//       Discount_Type,
//       Discount,
//       Service_Charge,
//       Payment_Type,
//       Final_Amount,
//        Coupon_Id,
//       Coupon_Code,
//       Coupon_Discount_Type,
//       Coupon_Discount_Value
//     } = req.body;
// const normalizedCustomerName =
//   Customer_Name && Customer_Name.trim() !== ""
//     ? Customer_Name.trim()
//     : null;

//     if (!Order_Id || !Customer_Phone || !Final_Amount) {
//       return res.status(400).json({
//         success: false,
//         message: "Required details missing",
//       });
//     }

//     connection = await db.getConnection();
//     await connection.beginTransaction();
//               if (Coupon_Code || Coupon_Id) {

//   const [coupon] = await connection.query(
//     `
//     SELECT
//       id,
//       code,
//       discount_type,
//       discount_value,
//       is_active
//     FROM coupons
//     WHERE id = ?
//     `,
//     [Coupon_Id]
//   );

//   // coupon exists?
//   if (coupon.length === 0) {
//      await connection.rollback()
//     return res.status(404).json({
//       success: false,
//       message: "Coupon not found"
//     });
//   }

//   const dbCoupon = coupon[0];

//   // active check
//   if (!dbCoupon.is_active) {
//      await connection.rollback()
//     return res.status(400).json({
//       success: false,
//       message: "Coupon is inactive"
//     });
//   }

//   // code validation
//   if (dbCoupon.code !== Coupon_Code) {
//      await connection.rollback()
//     return res.status(400).json({
//       success: false,
//       message: "Invalid coupon code"
//     });
//   }

//   // type validation
//   if (
//     dbCoupon.discount_type !==
//     Coupon_Discount_Type
//   ) {
//      await connection.rollback()
//     return res.status(400).json({
//       success: false,
//       message: "Coupon type mismatch"
//     });
//   }

//   // value validation
//   if (
//     Number(dbCoupon.discount_value) !==
//     Number(Coupon_Discount_Value)
//   ) {
//     await connection.rollback()
//     return res.status(400).json({
//       success: false,
//       message: "Coupon value mismatch"
//     });
//   }
// }
//     /* ---------------- FETCH WAITER ---------------- */
// const [[orderRow]] = await connection.query(
//   `SELECT User_Id FROM orders WHERE Order_Id = ? LIMIT 1`,
//   [Order_Id]
// );

// const Waiter_Id = orderRow?.User_Id || null;


//     /* ---------------- KOT ---------------- */
//     const [[kotRow]] = await connection.query(
//       `SELECT KOT_Id FROM kitchen_orders WHERE Order_Id = ? LIMIT 1`,
//       [Order_Id]
//     );
//     const KOT_Id = kotRow?.KOT_Id || null;

//     /* ---------------- CUSTOMER (AUTO CREATE) ---------------- */
//     let customerId;

//     const [[existingCustomer]] = await connection.query(
//       `SELECT Customer_Id FROM customers WHERE Customer_Phone = ? LIMIT 1`,
//       [Customer_Phone]
//     );

//     if (existingCustomer) {
//       customerId = existingCustomer.Customer_Id;
//     } else {
      
//        const [custRes] = await connection.execute(
//           `INSERT INTO customers (Customer_Name, Customer_Phone)
//            VALUES (?, ?)`,
//           [Customer_Name?.trim() || null, Customer_Phone]
//         );

//         const id = custRes.insertId;
//         const Customer_Id = "CUST" + id.toString().padStart(5, "0");

//         //  UPDATE WITH FORMATTED ID
//         await connection.execute(
//           `UPDATE customers SET Customer_Id = ? WHERE id = ?`,
//           [Customer_Id, id]
//         );

//       customerId = Customer_Id;
//     }

//     /* ---------------- FINANCIAL YEAR ---------------- */
//     const [[fy]] = await connection.query(
//       `SELECT Financial_Year 
//        FROM financial_year 
//        WHERE Current_Financial_Year = 1 
//        LIMIT 1`
//     );

//     if (!fy) {
//       await connection.rollback();
//       return res.status(400).json({
//         success: false,
//         message: "No active financial year found",
//       });
//     }

//     /* ---------------- INVOICE ---------------- */
//     // const Invoice_Id = await generateNextId(
//     //   connection,
//     //   "INV",
//     //   "Invoice_Id",
//     //   "invoices"
//     // );

//     const[invoiceResult]=await connection.query(
//       `INSERT INTO invoices
//        ( Order_Id, Invoice_Date, Financial_Year,
//         Customer_Name, Customer_Phone, Customer_Id,
//         Discount_Type, Discount, Service_Charge, Amount, Payment_Type, Coupon_Id,
//     Coupon_Code,
//     Coupon_Discount_Type,
//     Coupon_Discount_Value)
//        VALUES ( ?, NOW(), ?, ?,
//         ?, ?, ?, ?, 
//         ?, ?, ?, ?, ?, ?, ?)`,
//       [
        
//         Order_Id,
//         fy.Financial_Year,
//         Customer_Name?.trim() || null,
//         Customer_Phone,
//         customerId,
//         Discount_Type || "percentage",
//         Discount || 0,
//         Service_Charge || 0,
//         Final_Amount,
//         Payment_Type || "cash",
//         Coupon_Id ?? null,

//     Coupon_Code ?? null,

//     Coupon_Discount_Type ?? null,

//     Coupon_Discount_Value
//       ]

//     );
//   const InvoiceIdNum = invoiceResult.insertId;
//   const Invoice_Id = "INV" + InvoiceIdNum.toString().padStart(5, "0");

//     await connection.query(
//       `UPDATE invoices SET Invoice_Id = ? WHERE id = ?`,
//       [Invoice_Id, InvoiceIdNum]
//     );
//     /* ---------------- PUBLIC LINK ---------------- */
    

//     const Public_Token = crypto.randomBytes(24).toString("hex");

//     const[publicLinkResult] = await connection.query(
//       `INSERT INTO invoice_public_links
//        ( Invoice_Id, Order_Id, Customer_Id, Public_Token)
//        VALUES ( ?, ?, ?, ?)`,
//       [
        
//         Invoice_Id,
//         Order_Id,
//         customerId,
//         Public_Token,
//       ]
//     );
//     const InvoicePublicLinkNum= publicLinkResult.insertId;
//     const Invoice_Public_Link_Id = "IPLK" + InvoicePublicLinkNum.toString().padStart(5, "0");

//     await connection.query(
//       `UPDATE invoice_public_links SET Invoice_Public_Link_Id = ? WHERE id = ?`,
//       [Invoice_Public_Link_Id, InvoicePublicLinkNum]
//     );

//     /* ---------------- ORDER & TABLES ---------------- */
//     await connection.query(
//       `UPDATE orders 
//        SET Payment_Status='completed', Status='paid' 
//        WHERE Order_Id=?`,
//       [Order_Id]
//     );

//     const [tableIds] = await connection.query(
//       `SELECT Table_Id FROM order_tables WHERE Order_Id = ?`,
//       [Order_Id]
//     );

//     if (tableIds.length) {
//       await connection.query(
//         `UPDATE add_table 
//          SET Status='available', Start_Time=NULL, End_Time=NOW()
//          WHERE Table_Id IN (?)`,
//         [tableIds.map((t) => t.Table_Id)]
//       );
//     }

//     /* ---------------- KITCHEN ---------------- */
//     if (KOT_Id) {
//       await connection.query(
//         `UPDATE kitchen_orders 
//          SET Status='ready', updated_at=NOW() 
//          WHERE KOT_Id=?`,
//         [KOT_Id]
//       );

//       await connection.query(
//         `UPDATE kitchen_order_items 
//          SET Item_Status='ready' 
//          WHERE KOT_Id=?`,
//         [KOT_Id]
//       );

//       io.emit("kitchen_order_removed", { KOT_Id });
//     }

//     /* ---------------- COMMIT TRANSACTION ---------------- */
//     await connection.commit();
//     /* ---------------- 🔥 SOCKET NOTIFICATIONS ---------------- */

// // 🧑‍🍳 Notify WAITER that order is closed
// if (Waiter_Id) {
//   io.to(`waiter_${Waiter_Id}`).emit("waiter_order_closed", {
//     Order_Id,
//     Invoice_Id,
//     message: "Order billed & closed",
//   });
// }


//     /* ---------------- SMS (POST COMMIT) ---------------- */
//    const totalAmount = Number(Final_Amount).toFixed(2);
//     const billNumber = Invoice_Id;
//     const invoiceLink = `http://localhost:5173/${billNumber}`;
// // const invoiceLink = `https://ancoinnovation.com/b/${billNumber}`
// //   const invoiceLink = `http://localhost:5173/${billNumber}`
// // //  const invoiceLink = `${"http://localhost:5173"}/${billNumber}`
// // // const invoiceLink = `http://192.168.1.45:4000/api/staff/order/${billNumber}`;
// // // const invoiceLink = `${"http://localhost:5173"}/invoice/view/${billNumber}`;
// // // const invoiceLink = `https://ancoinnovation.com/restaurant-mangement-system/invoice/view/${Public_Token}`
// // // const smsMessage = `Hi, Your bill from Hello Guys Shakuntala Park : Total Rs.${totalAmount} (incl. Tax). Bill No. ${billNumber}. View full details: ${invoiceLink} CLPLSE.`;
// // //const smsMessage = `Hi, Your bill from Hello Guys Shakuntala Park : Total Rs.${totalAmount} (incl. Tax). Bill No. ${billNumber} View full details: ${invoiceLink}. HloGuy`;
//     // ⚠ EXACT DLT TEMPLATE MATCH
//     const smsMessage = `Hi, Your bill from Hello Guys Shakuntala Park : Total Rs.${totalAmount} (incl. Tax). Bill No. ${billNumber} View full details: ${invoiceLink}. HloGuy`;

//     const smsSent = await sendSMS(Customer_Phone, smsMessage);

//     return res.status(200).json({
//       success: true,
//       message: smsSent
//         ? "Invoice generated & SMS sent successfully"
//         : "Invoice generated but SMS failed",
//       Invoice_Id,
//       smsSent,
//     });

//   } catch (err) {
//     if (connection) await connection.rollback();
//     console.error("❌ Error generating invoice & SMS:", err);
//     next(err);
//   } finally {
//     if (connection) connection.release();
//   }
// };


const generateSms = async (req, res, next) => {
  let connection;

  try {
    const { Order_Id } = req.params;

    const {
      Customer_Name,
      Customer_Phone,
      Discount_Type,
      Discount,
      Service_Charge,
      Service_Charge_Type,
      Payment_Type,
      Coupon_Id,
      Coupon_Code,
      Coupon_Discount_Type,
      Coupon_Discount_Value,
    } = req.body;

    const normalizedCustomerName =
      Customer_Name && Customer_Name.trim() !== ""
        ? Customer_Name.trim()
        : null;

    /* ---------------- VALIDATION ---------------- */

    if (!Order_Id) {
      return res.status(400).json({
        success: false,
        message: "Order ID missing",
      });
    }

    if (!Customer_Phone || !Customer_Phone.trim()) {
      return res.status(400).json({
        success: false,
        message: "Customer phone number is required",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const round2 = (value) => Number(Number(value).toFixed(2));

    /* ---------------- FETCH ORDER & WAITER ---------------- */

    const [[orderRow]] = await connection.execute(
      `SELECT User_Id, Sub_Total
       FROM orders
       WHERE Order_Id = ?
       LIMIT 1`,
      [Order_Id]
    );

    if (!orderRow) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    const Waiter_Id = orderRow.User_Id || null;
    const subTotal = Number(orderRow.Sub_Total);

    if (!Number.isFinite(subTotal) || subTotal < 0) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "Invalid order subtotal",
      });
    }

    /* ---------------- FETCH KOT ---------------- */

    const [[kotRow]] = await connection.execute(
      `SELECT KOT_Id
       FROM kitchen_orders
       WHERE Order_Id = ?
       LIMIT 1`,
      [Order_Id]
    );

    const KOT_Id = kotRow?.KOT_Id || null;

    /* ---------------- FETCH ACTIVE TAX TYPE ---------------- */

    const [activeTaxRows] = await connection.execute(
      `SELECT tax_type
       FROM tax_settings
       WHERE is_active = 1
       LIMIT 1`
    );

    const invoiceTaxType = activeTaxRows.length
      ? activeTaxRows[0].tax_type
      : null;

    const taxMatch = String(invoiceTaxType || "")
      .trim()
      .toUpperCase()
      .match(/^GST\s*(\d+(?:\.\d+)?)\s*%?$/);

    const taxRate = taxMatch ? Number(taxMatch[1]) : 0;

    /* ---------------- 1. SUBTOTAL ---------------- */

    const calculatedSubTotal = round2(subTotal);

    /* ---------------- 2. MANUAL DISCOUNT ---------------- */

    const discountValue = Number(Discount || 0);

    if (!Number.isFinite(discountValue) || discountValue < 0) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "Invalid discount value",
      });
    }

    if (Discount_Type === "percentage" && discountValue > 100) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "Discount percentage cannot exceed 100",
      });
    }

    const actualDiscountAmount = round2(
      Math.min(
        calculatedSubTotal,
        Math.max(
          0,
          Discount_Type === "percentage"
            ? (calculatedSubTotal * discountValue) / 100
            : discountValue
        )
      )
    );

    const amountAfterManualDiscount = round2(
      calculatedSubTotal - actualDiscountAmount
    );

    /* ---------------- 3. COUPON VALIDATION ---------------- */

    const normalizedCouponDiscountType = String(
      Coupon_Discount_Type || ""
    )
      .trim()
      .toUpperCase();

    const couponDiscountValue = Number(
      Coupon_Discount_Value || 0
    );

    if (Coupon_Code || Coupon_Id) {
      const [coupons] = await connection.execute(
        `SELECT
           id,
           code,
           discount_type,
           discount_value,
           is_active
         FROM coupons
         WHERE (? IS NOT NULL AND id = ?)
            OR (? IS NOT NULL AND code = ?)
         LIMIT 1`,
        [
          Coupon_Id || null,
          Coupon_Id || null,
          Coupon_Code || null,
          Coupon_Code || null,
        ]
      );

      if (!coupons.length) {
        await connection.rollback();

        return res.status(404).json({
          success: false,
          message: "Coupon not found",
        });
      }

      const dbCoupon = coupons[0];

      if (Number(dbCoupon.is_active) !== 1) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: "Coupon is inactive",
        });
      }

      if (
        Coupon_Id &&
        Number(dbCoupon.id) !== Number(Coupon_Id)
      ) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: "Invalid coupon ID",
        });
      }

      if (Coupon_Code && dbCoupon.code !== Coupon_Code) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: "Invalid coupon code",
        });
      }

      if (
        String(dbCoupon.discount_type).toUpperCase() !==
        normalizedCouponDiscountType
      ) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: "Coupon type mismatch",
        });
      }

      if (
        Number(dbCoupon.discount_value) !== couponDiscountValue
      ) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: "Coupon value mismatch",
        });
      }
    }

    /* ---------------- 4. COUPON DISCOUNT ---------------- */

    let actualCouponDiscountAmount = 0;

    if (Coupon_Id || Coupon_Code) {
      if (
        !Number.isFinite(couponDiscountValue) ||
        couponDiscountValue < 0
      ) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: "Invalid coupon discount value",
        });
      }

      if (normalizedCouponDiscountType === "PERCENT") {
        if (couponDiscountValue > 100) {
          await connection.rollback();

          return res.status(400).json({
            success: false,
            message: "Coupon percentage cannot exceed 100",
          });
        }

        actualCouponDiscountAmount =
          (amountAfterManualDiscount * couponDiscountValue) / 100;

      } else if (normalizedCouponDiscountType === "FLAT") {
        actualCouponDiscountAmount = couponDiscountValue;

      } else {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: "Invalid coupon type. Use FLAT or PERCENT",
        });
      }
    }

    actualCouponDiscountAmount = round2(
      Math.min(
        amountAfterManualDiscount,
        Math.max(0, actualCouponDiscountAmount)
      )
    );

    const amountAfterCoupon = round2(
      amountAfterManualDiscount - actualCouponDiscountAmount
    );

    /* ---------------- 5. SERVICE CHARGE ---------------- */

    const serviceChargeValue = Number(Service_Charge || 0);

    if (
      !Number.isFinite(serviceChargeValue) ||
      serviceChargeValue < 0
    ) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "Invalid service charge",
      });
    }

    const normalizedServiceChargeType = String(
      Service_Charge_Type || ""
    )
      .trim()
      .toUpperCase();

    let actualServiceCharge = 0;

    if (
      normalizedServiceChargeType === "PERCENTAGE" ||
      normalizedServiceChargeType === "PERCENT"
    ) {
      if (serviceChargeValue > 100) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: "Service charge percentage cannot exceed 100",
        });
      }

      actualServiceCharge =
        (amountAfterCoupon * serviceChargeValue) / 100;

    } else {
      actualServiceCharge = serviceChargeValue;
    }

    actualServiceCharge = round2(actualServiceCharge);

    /* ---------------- 6. TAXABLE AMOUNT ---------------- */

    const taxableAmount = round2(
      Math.max(0, amountAfterCoupon + actualServiceCharge)
    );

    /* ---------------- 7. GST ---------------- */

    const cgstAmount = round2(
      (taxableAmount * (taxRate / 2)) / 100
    );

    const sgstAmount = round2(
      (taxableAmount * (taxRate / 2)) / 100
    );

    const taxAmount = round2(cgstAmount + sgstAmount);

    /* ---------------- 8. AMOUNT BEFORE ROUND OFF ---------------- */

    const amountBeforeRoundOff = round2(
      taxableAmount + taxAmount
    );

    /* ---------------- 9. ROUND OFF ---------------- */

    const roundedFinalAmount = Math.round(amountBeforeRoundOff);

    const roundOff = round2(
      roundedFinalAmount - amountBeforeRoundOff
    );

    /* ---------------- 10. FINAL AMOUNT ---------------- */

    const calculatedFinalAmount = roundedFinalAmount;

    /* ---------------- CUSTOMER ---------------- */

    let Customer_Id = null;

    const [[existingCustomer]] = await connection.execute(
      `SELECT Customer_Id
       FROM customers
       WHERE Customer_Phone = ?
       LIMIT 1`,
      [Customer_Phone]
    );

    if (existingCustomer) {
      Customer_Id = existingCustomer.Customer_Id;

      if (normalizedCustomerName) {
        await connection.execute(
          `UPDATE customers
           SET Customer_Name = ?
           WHERE Customer_Id = ?`,
          [normalizedCustomerName, Customer_Id]
        );
      }
    } else {
      const [custRes] = await connection.execute(
        `INSERT INTO customers
         (Customer_Name, Customer_Phone)
         VALUES (?, ?)`,
        [normalizedCustomerName, Customer_Phone]
      );

      const id = custRes.insertId;

      Customer_Id = "CUST" + id.toString().padStart(5, "0");

      await connection.execute(
        `UPDATE customers
         SET Customer_Id = ?
         WHERE id = ?`,
        [Customer_Id, id]
      );
    }

    // Link customer to order.
    await connection.execute(
      `UPDATE orders
       SET Customer_Id = ?
       WHERE Order_Id = ?`,
      [Customer_Id, Order_Id]
    );

    /* ---------------- FINANCIAL YEAR ---------------- */

    const [[fy]] = await connection.execute(
      `SELECT Financial_Year
       FROM financial_year
       WHERE Current_Financial_Year = 1
       LIMIT 1`
    );

    if (!fy) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "No active financial year found",
      });
    }

    /* ---------------- CREATE DINE-IN INVOICE ---------------- */

    const [invoiceResult] = await connection.execute(
      `INSERT INTO invoices
      (
        Order_Id,
        Invoice_Date,
        Financial_Year,
        Customer_Name,
        Customer_Phone,
        Customer_Id,

        Tax_Type,
        Taxable_Amount,
        CGST_Amount,
        SGST_Amount,
        Tax_Amount,

        Discount_Type,
        Discount,

        Service_Charge,
        Service_Charge_Type,

        Amount,
        Round_Off,
        Final_Amount,

        Payment_Type,

        Coupon_Id,
        Coupon_Code,
        Coupon_Discount_Type,
        Coupon_Discount_Value
      )
      VALUES (
        ?, NOW(), ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?,
        ?, ?,
        ?, ?, ?,
        ?,
        ?, ?, ?, ?
      )`,
      [
        Order_Id,
        fy.Financial_Year,
        normalizedCustomerName,
        Customer_Phone,
        Customer_Id,

        invoiceTaxType,
        taxableAmount,
        cgstAmount,
        sgstAmount,
        taxAmount,

        Discount_Type ?? "percentage",
        discountValue,

        actualServiceCharge,
        normalizedServiceChargeType === "PERCENTAGE" ||
        normalizedServiceChargeType === "PERCENT"
          ? "percentage"
          : "amount",

        amountBeforeRoundOff,
        roundOff,
        calculatedFinalAmount,

        Payment_Type || "cash",

        Coupon_Id ?? null,
        Coupon_Code ?? null,
        Coupon_Discount_Type ?? null,
        couponDiscountValue,
      ]
    );

    const InvoiceIdNum = invoiceResult.insertId;

    const Invoice_Id =
      "INV" + InvoiceIdNum.toString().padStart(5, "0");

    await connection.execute(
      `UPDATE invoices
       SET Invoice_Id = ?
       WHERE id = ?`,
      [Invoice_Id, InvoiceIdNum]
    );

    /* ---------------- PUBLIC LINK ---------------- */

    const Public_Token = crypto.randomBytes(24).toString("hex");

    const [publicLinkResult] = await connection.execute(
      `INSERT INTO invoice_public_links
       (
         Invoice_Id,
         Order_Id,
         Customer_Id,
         Public_Token
       )
       VALUES (?, ?, ?, ?)`,
      [
        Invoice_Id,
        Order_Id,
        Customer_Id,
        Public_Token,
      ]
    );

    const InvoicePublicLinkNum = publicLinkResult.insertId;

    const Invoice_Public_Link_Id =
      "IPLK" + InvoicePublicLinkNum.toString().padStart(5, "0");

    await connection.execute(
      `UPDATE invoice_public_links
       SET Invoice_Public_Link_Id = ?
       WHERE id = ?`,
      [Invoice_Public_Link_Id, InvoicePublicLinkNum]
    );

    /* ---------------- MARK ORDER PAID ---------------- */

    await connection.execute(
      `UPDATE orders
       SET Payment_Status = 'completed',
           Status = 'paid'
       WHERE Order_Id = ?`,
      [Order_Id]
    );

    /* ---------------- FREE TABLES ---------------- */

    const [tableRows] = await connection.execute(
      `SELECT ot.Table_Id, t.Table_Name
       FROM order_tables ot
       INNER JOIN add_table t
         ON t.Table_Id = ot.Table_Id
       WHERE ot.Order_Id = ?`,
      [Order_Id]
    );

    const tableIds = tableRows
      .map((row) => row.Table_Id)
      .filter(Boolean);

    const tableNames = tableRows
      .map((row) => row.Table_Name)
      .filter(Boolean);

    if (tableIds.length > 0) {
      await connection.execute(
        `UPDATE add_table
         SET Status = 'available',
             Start_Time = NULL,
             End_Time = NOW()
         WHERE Table_Id IN (?)`,
        [tableIds]
      );
    }

    /* ---------------- CLOSE SESSIONS ---------------- */

    await closeSessionsForOrder(connection, Order_Id);

    /* ---------------- KITCHEN STATUS ---------------- */

    if (KOT_Id) {
      await connection.execute(
        `UPDATE kitchen_orders
         SET Status = 'ready',
             updated_at = NOW()
         WHERE KOT_Id = ?`,
        [KOT_Id]
      );

      await connection.execute(
        `UPDATE kitchen_order_items
         SET Item_Status = 'ready'
         WHERE KOT_Id = ?`,
        [KOT_Id]
      );
    }

    /* ---------------- COMMIT TRANSACTION ---------------- */

    await connection.commit();

    /* ---------------- SOCKET NOTIFICATIONS ---------------- */

    if (KOT_Id) {
      io.emit("kitchen_order_removed", { KOT_Id });
    }

    if (Waiter_Id) {
      io.to(`waiter_${Waiter_Id}`).emit("waiter_order_closed", {
        Order_Id,
        Invoice_Id,
        message: "Order completed & bill paid",
      });
    }

    const tableReadyMessage =
      tableNames.length > 0
        ? `${tableNames.join(", ")} ${
            tableNames.length === 1 ? "Table is" : "Tables are"
          } now ready for a new order.`
        : "The table is now ready for a new order.";

    io.to("all_waiters").emit("table_ready_for_order", {
      Order_Id,
      Table_Ids: tableIds,
      Table_Names: tableNames,
      message: tableReadyMessage,
    });

    /* ---------------- SMS ---------------- */

    const totalAmount = calculatedFinalAmount.toFixed(2);

    const billNumber = Invoice_Id;

    const invoiceLink =
      `http://192.168.1.45:5173/${billNumber}`;

    // Keep the registered DLT template text unchanged.
    const smsMessage =
      `Hi, Your bill from Hello Guys Shakuntala Park : Total Rs.${totalAmount} (incl. Tax). Bill No. ${billNumber} View full details: ${invoiceLink}. HloGuy`;

    const smsSent = await sendSMS(
      Customer_Phone,
      smsMessage
    );

    /* ---------------- RESPONSE ---------------- */

    return res.status(200).json({
      success: true,
      message: smsSent
        ? "Invoice generated & SMS sent successfully"
        : "Invoice generated but SMS failed",

      Invoice_Id,
      smsSent,

      invoice: {
        Invoice_Id,
        Invoice_Number: Invoice_Id,
        Order_Id,

        Customer_Name: normalizedCustomerName,
        Customer_Phone,
        Customer_Id,

        Order_Type: "dine-in",

        // Subtotal
        Sub_Total: calculatedSubTotal,

        // Manual discount
        Discount: discountValue,
        Discount_Type: Discount_Type ?? "percentage",
        Discount_Amount: actualDiscountAmount,

        // Coupon discount
        Coupon_Id: Coupon_Id ?? null,
        Coupon_Code: Coupon_Code ?? null,
        Coupon_Discount_Type: Coupon_Discount_Type ?? null,
        Coupon_Discount_Value: couponDiscountValue,
        Coupon_Discount_Amount: actualCouponDiscountAmount,

        // Service charge
        Service_Charge: actualServiceCharge,
        Service_Charge_Type:
          normalizedServiceChargeType === "PERCENTAGE" ||
          normalizedServiceChargeType === "PERCENT"
            ? "percentage"
            : "amount",

        // GST breakdown
        Tax_Type: invoiceTaxType,
        Taxable_Amount: taxableAmount,
        CGST_Amount: cgstAmount,
        SGST_Amount: sgstAmount,
        Tax_Amount: taxAmount,

        // Final calculation
        Amount: amountBeforeRoundOff,
        Round_Off: roundOff,
        Final_Amount: calculatedFinalAmount,

        Payment_Type: Payment_Type || "cash",
        Invoice_Date: new Date(),
        Financial_Year: fy.Financial_Year,

        Table_Ids: tableIds,
        Table_Names: tableNames,
      },
    });

  } catch (err) {
    if (connection) {
      await connection.rollback();
    }

    console.error("❌ Generate SMS Invoice Error:", err);

    next(err);

  } finally {
    if (connection) {
      connection.release();
    }
  }
};




// const getPublicInvoiceHtml = async (req, res, next) => {
//   let connection;

//   try {
//     const { Invoice_Id } = req.params;

//     if (!Invoice_Id) {
//       return res.status(400).json({
//         success: false,
//         message: "Invoice Id is required",
//       });
//     }

//     connection = await db.getConnection();

//     let invoiceDetails = null;
//     let orderItems = [];
//     let tables = [];
//     let orderType = null;
//     let orderTypeLabel = null;

//     const roundMoney = (value) =>
//       Number(Number(value || 0).toFixed(2));

//     /* ================= DINE-IN ================= */

//     const [[dineInvoice]] = await connection.query(
//       `
//       SELECT *
//       FROM invoices
//       WHERE Invoice_Id = ?
//       LIMIT 1
//       `,
//       [Invoice_Id]
//     );

//     if (dineInvoice) {
//       orderType = "dinein";
//       orderTypeLabel = "DINE-IN";
//       invoiceDetails = dineInvoice;

//       const [items] = await connection.query(
//         `
//         SELECT
//           fi.Item_Name,
//           oi.Quantity AS Item_Quantity,
//           oi.Amount
//         FROM order_items oi
//         JOIN add_food_item fi
//           ON fi.Item_Id = oi.Item_Id
//         WHERE oi.Order_Id = ?
//         `,
//         [dineInvoice.Order_Id]
//       );

//       orderItems = items;

//       const [tableRows] = await connection.query(
//         `
//         SELECT
//           t.Table_Id,
//           t.Table_Name
//         FROM order_tables ot
//         JOIN add_table t
//           ON t.Table_Id = ot.Table_Id
//         WHERE ot.Order_Id = ?
//         `,
//         [dineInvoice.Order_Id]
//       );

//       tables = tableRows;
//     }

//     /* ================= TAKEAWAY ================= */

//     if (!invoiceDetails) {
//       const [[takeawayInvoice]] = await connection.query(
//         `
//         SELECT *
//         FROM takeaway_invoices
//         WHERE Invoice_Id = ?
//         LIMIT 1
//         `,
//         [Invoice_Id]
//       );

//       if (takeawayInvoice) {
//         orderType = "takeaway";
//         orderTypeLabel = "TAKEAWAY";
//         invoiceDetails = takeawayInvoice;

//         const [items] = await connection.query(
//           `
//           SELECT
//             fi.Item_Name,
//             oti.Quantity AS Item_Quantity,
//             oti.Amount
//           FROM order_takeaway_items oti
//           JOIN add_food_item fi
//             ON fi.Item_Id = oti.Item_Id
//           WHERE oti.Takeaway_Order_Id = ?
//           `,
//           [takeawayInvoice.Takeaway_Order_Id]
//         );

//         orderItems = items;
//         tables = [];
//       }
//     }

//     /* ================= PRE-BOOK ================= */

//     if (!invoiceDetails) {
//       const [[preBookInvoice]] = await connection.query(
//         `
//         SELECT *
//         FROM pre_book_orders_invoices
//         WHERE Pre_Book_Invoice_Id = ?
//         LIMIT 1
//         `,
//         [Invoice_Id]
//       );

//       if (preBookInvoice) {
//         orderType = "prebook";
//         invoiceDetails = preBookInvoice;

//         // Fetch the original pre-book order type.
//         const [[preBookOrder]] = await connection.query(
//           `
//           SELECT *
//           FROM pre_booked_orders
//           WHERE Pre_Booked_Order_Id = ?
//           LIMIT 1
//           `,
//           [preBookInvoice.Pre_Book_Order_Id]
//         );

//         const preBookOrderType = String(
//           preBookOrder?.Order_Type || ""
//         )
//           .trim()
//           .toUpperCase()
//           .replace(/_/g, "-");

//         // Pre-book DINE-IN
//         if (preBookOrderType === "DINE-IN") {
//           orderTypeLabel = "DINE-IN";

//           const [tableRows] = await connection.query(
//             `
//             SELECT
//               t.Table_Id,
//               t.Table_Name
//             FROM pre_booked_order_tables pbt
//             JOIN add_table t
//               ON t.Table_Id = pbt.Table_Id
//             WHERE pbt.Pre_Booked_Order_Id = ?
//             `,
//             [preBookInvoice.Pre_Book_Order_Id]
//           );

//           tables = tableRows;
//         }

//         // Pre-book TAKEAWAY
//         else {
//           orderTypeLabel = "TAKEAWAY";
//           tables = [];
//         }

//         // Fetch pre-book items.
//         const [items] = await connection.query(
//           `
//           SELECT
//             fi.Item_Name,
//             pbi.Quantity AS Item_Quantity,
//             pbi.Amount
//           FROM pre_booked_order_items pbi
//           JOIN add_food_item fi
//             ON fi.Item_Id = pbi.Item_Id
//           WHERE pbi.Pre_Booked_Order_Id = ?
//           `,
//           [preBookInvoice.Pre_Book_Order_Id]
//         );

//         orderItems = items;
//       }
//     }

//     /* ================= INVOICE NOT FOUND ================= */

//     if (!invoiceDetails) {
//       return res.status(404).json({
//         success: false,
//         message: "Invoice not found",
//       });
//     }

//     /* ================= SUBTOTAL ================= */

//     const subTotal = roundMoney(
//       orderItems.reduce(
//         (sum, item) => sum + Number(item.Amount || 0),
//         0
//       )
//     );

//     /* ================= GST CALCULATION ================= */

//     const taxType = String(
//       invoiceDetails.Tax_Type || "NONE"
//     )
//       .trim()
//       .toUpperCase();

//     const gstMatch = taxType.match(
//       /^GST\s*(\d+(?:\.\d+)?)\s*%?$/
//     );

//     const taxRate = gstMatch
//       ? Number(gstMatch[1])
//       : 0;

//     const taxAmount = roundMoney(
//       (subTotal * taxRate) / 100
//     );

//     const halfTaxRate = taxRate / 2;

//     const cgstAmount = roundMoney(taxAmount / 2);

//     const sgstAmount = roundMoney(
//       taxAmount - cgstAmount
//     );

//     const amountAfterGST = roundMoney(
//       subTotal + taxAmount
//     );

//     /* ================= MANUAL DISCOUNT ================= */

//     const discountInput = Number(
//       invoiceDetails.Discount || 0
//     );

//     const discountType = invoiceDetails.Discount_Type;

//     let discountValue = 0;

//     if (
//       discountType === "percentage" &&
//       discountInput > 0
//     ) {
//       discountValue = roundMoney(
//         Math.min(
//           amountAfterGST,
//           Math.max(
//             0,
//             (amountAfterGST * discountInput) / 100
//           )
//         )
//       );
//     } else if (
//       discountType === "amount" &&
//       discountInput > 0
//     ) {
//       discountValue = roundMoney(
//         Math.min(amountAfterGST, discountInput)
//       );
//     }

//     const amountAfterManualDiscount = roundMoney(
//       amountAfterGST - discountValue
//     );

//     /* ================= COUPON DISCOUNT ================= */

//     const couponDiscountInput = Number(
//       invoiceDetails.Coupon_Discount_Value || 0
//     );

//     const couponDiscountType = String(
//       invoiceDetails.Coupon_Discount_Type || ""
//     ).toUpperCase();

//     let couponDiscountValue = 0;

//     if (
//       couponDiscountType === "PERCENT" &&
//       couponDiscountInput > 0
//     ) {
//       couponDiscountValue =
//         (amountAfterManualDiscount * couponDiscountInput) / 100;
//     } else if (
//       couponDiscountType === "FLAT" &&
//       couponDiscountInput > 0
//     ) {
//       couponDiscountValue = couponDiscountInput;
//     }

//     couponDiscountValue = roundMoney(
//       Math.min(
//         amountAfterManualDiscount,
//         Math.max(0, couponDiscountValue)
//       )
//     );

//     /* ================= SERVICE CHARGE ================= */

//     const serviceCharge = roundMoney(
//       invoiceDetails.Service_Charge || 0
//     );

//     /* ================= DELIVERY CHARGES ================= */

//     // Pre-book invoices do not have Delivery_Charges.
//     const deliveryCharges =
//       orderType === "prebook"
//         ? 0
//         : roundMoney(invoiceDetails.Delivery_Charges || 0);

//     /* ================= FINAL TOTAL ================= */

//     const finalTotal = roundMoney(
//       amountAfterManualDiscount -
//       couponDiscountValue +
//       serviceCharge +
//       deliveryCharges
//     );

//     /* ================= RESPONSE ================= */

//     return res.status(200).json({
//       success: true,

//       orderType,
//       orderTypeLabel,

//       invoice: {
//         Invoice_Id:
//           invoiceDetails.Invoice_Id ||
//           invoiceDetails.Pre_Book_Invoice_Id,

//         Customer_Name: invoiceDetails.Customer_Name,
//         Customer_Phone: invoiceDetails.Customer_Phone,

//         Invoice_Date:
//           invoiceDetails.Invoice_Date ||
//           invoiceDetails.Pre_Book_Invoice_Date,

//         Sub_Total: subTotal,

//         Tax_Type: taxType,
//         Tax_Rate: taxRate,
//         Tax_Amount: taxAmount,

//         CGST_Rate: halfTaxRate,
//         SGST_Rate: halfTaxRate,

//         CGST_Amount: cgstAmount,
//         SGST_Amount: sgstAmount,

//         Amount_After_Tax: amountAfterGST,

//         Discount: discountInput,
//         Discount_Type: discountType,
//         Discount_Value: discountValue,

//         Amount_After_Manual_Discount:
//           amountAfterManualDiscount,

//         Coupon_Code: invoiceDetails.Coupon_Code || null,
//         Coupon_Discount_Type: couponDiscountType,
//         Coupon_Discount_Value: couponDiscountInput,
//         Coupon_Discount_Amount: couponDiscountValue,

//         Service_Charge: serviceCharge,
//         Delivery_Charges: deliveryCharges,

//         Total: finalTotal,
//         Final_Amount: finalTotal,
//       },

//       items: orderItems,
//       tables,
//     });

//   } catch (err) {
//     console.error("❌ Invoice fetch error:", err);
//     next(err);
//   } finally {
//     if (connection) {
//       connection.release();
//     }
//   }
// };



const getPublicInvoiceHtml = async (req, res, next) => {
  let connection;

  try {
    const { Invoice_Id } = req.params;

    if (!Invoice_Id) {
      return res.status(400).json({
        success: false,
        message: "Invoice Id is required",
      });
    }

    connection = await db.getConnection();

    let invoiceDetails = null;
    let orderItems = [];
    let tables = [];
    let orderType = null;
    let orderTypeLabel = null;

    const roundMoney = (value) =>
      Number(Number(value || 0).toFixed(2));

    const getNumber = (value) => {
      const number = Number(value ?? 0);
      return Number.isFinite(number) ? number : 0;
    };

    /* ================= DINE-IN ================= */

    const [[dineInvoice]] = await connection.query(
      `
        SELECT *
        FROM invoices
        WHERE Invoice_Id = ?
        LIMIT 1
      `,
      [Invoice_Id]
    );

    if (dineInvoice) {
      orderType = "dinein";
      orderTypeLabel = "DINE-IN";
      invoiceDetails = dineInvoice;

      const [items] = await connection.query(
        `
          SELECT
            fi.Item_Name,
            oi.Quantity AS Item_Quantity,
            oi.Amount
          FROM order_items oi
          JOIN add_food_item fi
            ON fi.Item_Id = oi.Item_Id
          WHERE oi.Order_Id = ?
        `,
        [dineInvoice.Order_Id]
      );

      orderItems = items;

      const [tableRows] = await connection.query(
        `
          SELECT
            t.Table_Id,
            t.Table_Name
          FROM order_tables ot
          JOIN add_table t
            ON t.Table_Id = ot.Table_Id
          WHERE ot.Order_Id = ?
        `,
        [dineInvoice.Order_Id]
      );

      tables = tableRows;
    }

    /* ================= TAKEAWAY ================= */

    if (!invoiceDetails) {
      const [[takeawayInvoice]] = await connection.query(
        `
          SELECT *
          FROM takeaway_invoices
          WHERE Invoice_Id = ?
          LIMIT 1
        `,
        [Invoice_Id]
      );

      if (takeawayInvoice) {
        orderType = "takeaway";
        orderTypeLabel = "TAKEAWAY";
        invoiceDetails = takeawayInvoice;

        const [items] = await connection.query(
          `
            SELECT
              fi.Item_Name,
              oti.Quantity AS Item_Quantity,
              oti.Amount
            FROM order_takeaway_items oti
            JOIN add_food_item fi
              ON fi.Item_Id = oti.Item_Id
            WHERE oti.Takeaway_Order_Id = ?
          `,
          [takeawayInvoice.Takeaway_Order_Id]
        );

        orderItems = items;
        tables = [];
      }
    }

    /* ================= PRE-BOOK ================= */

    if (!invoiceDetails) {
      const [[preBookInvoice]] = await connection.query(
        `
          SELECT *
          FROM pre_book_orders_invoices
          WHERE Pre_Book_Invoice_Id = ?
          LIMIT 1
        `,
        [Invoice_Id]
      );

      if (preBookInvoice) {
        orderType = "prebook";
        invoiceDetails = preBookInvoice;

        const [[preBookOrder]] = await connection.query(
          `
            SELECT *
            FROM pre_booked_orders
            WHERE Pre_Booked_Order_Id = ?
            LIMIT 1
          `,
          [preBookInvoice.Pre_Book_Order_Id]
        );

        const preBookOrderType = String(
          preBookOrder?.Order_Type || ""
        )
          .trim()
          .toUpperCase()
          .replace(/_/g, "-");

        if (preBookOrderType === "DINE-IN") {
          orderTypeLabel = "DINE-IN";

          const [tableRows] = await connection.query(
            `
              SELECT
                t.Table_Id,
                t.Table_Name
              FROM pre_booked_order_tables pbt
              JOIN add_table t
                ON t.Table_Id = pbt.Table_Id
              WHERE pbt.Pre_Booked_Order_Id = ?
            `,
            [preBookInvoice.Pre_Book_Order_Id]
          );

          tables = tableRows;
        } else {
          orderTypeLabel = "TAKEAWAY";
          tables = [];
        }

        const [items] = await connection.query(
          `
            SELECT
              fi.Item_Name,
              pbi.Quantity AS Item_Quantity,
              pbi.Amount
            FROM pre_booked_order_items pbi
            JOIN add_food_item fi
              ON fi.Item_Id = pbi.Item_Id
            WHERE pbi.Pre_Booked_Order_Id = ?
          `,
          [preBookInvoice.Pre_Book_Order_Id]
        );

        orderItems = items;
      }
    }

    /* ================= INVOICE NOT FOUND ================= */

    if (!invoiceDetails) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });
    }

    /* ================= SUBTOTAL ================= */

    const subTotal = roundMoney(
      orderItems.reduce(
        (sum, item) => sum + getNumber(item.Amount),
        0
      )
    );

    /* ================= TAX TYPE ================= */

    const taxType = String(
      invoiceDetails.Tax_Type || "NONE"
    )
      .trim()
      .toUpperCase();

    const gstMatch = taxType.match(
      /^GST\s*(\d+(?:\.\d+)?)\s*%?$/
    );

    const taxRate = gstMatch ? Number(gstMatch[1]) : 0;
    const halfTaxRate = taxRate / 2;

    /* ================= MANUAL DISCOUNT ================= */

    const discountInput = getNumber(
      invoiceDetails.Discount
    );

    const discountType = String(
      invoiceDetails.Discount_Type || ""
    )
      .trim()
      .toLowerCase();

    let discountValue = 0;

    if (discountInput > 0) {
      if (discountType === "percentage") {
        discountValue = roundMoney(
          (subTotal * discountInput) / 100
        );
      } else if (discountType === "amount") {
        discountValue = roundMoney(discountInput);
      }
    }

    discountValue = roundMoney(
      Math.min(subTotal, Math.max(0, discountValue))
    );

    const amountAfterManualDiscount = roundMoney(
      subTotal - discountValue
    );

    /* ================= COUPON DISCOUNT ================= */

    const couponDiscountInput = getNumber(
      invoiceDetails.Coupon_Discount_Value
    );

    const couponDiscountType = String(
      invoiceDetails.Coupon_Discount_Type || ""
    )
      .trim()
      .toUpperCase();

    let couponDiscountValue = 0;

    if (couponDiscountInput > 0) {
      if (couponDiscountType === "PERCENT") {
        couponDiscountValue =
          (amountAfterManualDiscount * couponDiscountInput) / 100;
      } else if (couponDiscountType === "FLAT") {
        couponDiscountValue = couponDiscountInput;
      }
    }

    couponDiscountValue = roundMoney(
      Math.min(
        amountAfterManualDiscount,
        Math.max(0, couponDiscountValue)
      )
    );

    const amountAfterCoupon = roundMoney(
      amountAfterManualDiscount - couponDiscountValue
    );

    /* ================= SERVICE / DELIVERY CHARGES ================= */

    const isTakeaway =
      orderType === "takeaway" ||
      (orderType === "prebook" && orderTypeLabel === "TAKEAWAY");

    const serviceCharge = isTakeaway
      ? 0
      : roundMoney(invoiceDetails.Service_Charge || 0);

    const deliveryCharges = isTakeaway
      ? roundMoney(invoiceDetails.Delivery_Charges || 0)
      : 0;

    /* ================= TAXABLE AMOUNT ================= */

    const additionalCharges = isTakeaway
      ? deliveryCharges
      : serviceCharge;

    const calculatedTaxableAmount = roundMoney(
      Math.max(0, amountAfterCoupon + additionalCharges)
    );

    // Prefer the amount saved during invoice generation.
    const taxableAmount =
      invoiceDetails.Taxable_Amount != null
        ? roundMoney(invoiceDetails.Taxable_Amount)
        : calculatedTaxableAmount;

    /* ================= GST CALCULATION ================= */

    const calculatedCgstAmount = roundMoney(
      (taxableAmount * (taxRate / 2)) / 100
    );

    const calculatedSgstAmount = roundMoney(
      (taxableAmount * (taxRate / 2)) / 100
    );

    const cgstAmount =
      invoiceDetails.CGST_Amount != null
        ? roundMoney(invoiceDetails.CGST_Amount)
        : calculatedCgstAmount;

    const sgstAmount =
      invoiceDetails.SGST_Amount != null
        ? roundMoney(invoiceDetails.SGST_Amount)
        : calculatedSgstAmount;

    const calculatedTaxAmount = roundMoney(
      cgstAmount + sgstAmount
    );

    const taxAmount =
      invoiceDetails.Tax_Amount != null
        ? roundMoney(invoiceDetails.Tax_Amount)
        : calculatedTaxAmount;

    /* ================= AMOUNT BEFORE ROUND OFF ================= */

    const calculatedAmountBeforeRoundOff = roundMoney(
      taxableAmount + taxAmount
    );

    const amountBeforeRoundOff =
      invoiceDetails.Amount != null
        ? roundMoney(invoiceDetails.Amount)
        : calculatedAmountBeforeRoundOff;

    /* ================= ROUND OFF ================= */

    const calculatedRoundedFinalAmount = Math.round(
      amountBeforeRoundOff
    );

    const roundOff =
      invoiceDetails.Round_Off != null
        ? roundMoney(invoiceDetails.Round_Off)
        : roundMoney(
            calculatedRoundedFinalAmount - amountBeforeRoundOff
          );

    /* ================= FINAL AMOUNT ================= */

    const finalTotal =
      invoiceDetails.Final_Amount != null
        ? roundMoney(invoiceDetails.Final_Amount)
        : roundMoney(amountBeforeRoundOff + roundOff);

    /* ================= RESPONSE ================= */

    return res.status(200).json({
      success: true,

      orderType,
      orderTypeLabel,

      invoice: {
        Invoice_Id:
          invoiceDetails.Invoice_Id ||
          invoiceDetails.Pre_Book_Invoice_Id,

        Invoice_Number:
          invoiceDetails.Invoice_Number ||
          invoiceDetails.Invoice_Id ||
          invoiceDetails.Pre_Book_Invoice_Id,

        Customer_Name: invoiceDetails.Customer_Name,
        Customer_Phone: invoiceDetails.Customer_Phone,

        Invoice_Date:
          invoiceDetails.Invoice_Date ||
          invoiceDetails.Pre_Book_Invoice_Date,

        Sub_Total: subTotal,

        // Manual discount
        Discount: discountInput,
        Discount_Type: discountType,
        Discount_Value: discountInput,
        Discount_Amount: discountValue,

        Amount_After_Manual_Discount:
          amountAfterManualDiscount,

        // Coupon discount
        Coupon_Code: invoiceDetails.Coupon_Code || null,
        Coupon_Discount_Type: couponDiscountType,
        Coupon_Discount_Value: couponDiscountInput,
        Coupon_Discount_Amount: couponDiscountValue,

        // Service / delivery charges
        Service_Charge: serviceCharge,
        Delivery_Charges: deliveryCharges,

        // GST
        Tax_Type: taxType,
        Tax_Rate: taxRate,
        Taxable_Amount: taxableAmount,

        CGST_Rate: halfTaxRate,
        SGST_Rate: halfTaxRate,

        CGST_Amount: cgstAmount,
        SGST_Amount: sgstAmount,
        Tax_Amount: taxAmount,

        // Final calculation
        Amount: amountBeforeRoundOff,
        Round_Off: roundOff,
        Total: finalTotal,
        Final_Amount: finalTotal,

        Payment_Type: invoiceDetails.Payment_Type || null,
      },

      items: orderItems,
      tables,
    });

  } catch (err) {
    console.error("❌ Invoice fetch error:", err);
    next(err);
  } finally {
    if (connection) {
      connection.release();
    }
  }
};






//  const generateSmsForTakeaway = async (req, res, next) => {
//   let connection;

//   try {
//     const {
//       userId,
//       items,
//       Sub_Total,
//       Amount,
//       Customer_Name,
//       Customer_Phone,
//       Discount_Type,
//       Discount,
//       Payment_Type,
//       Final_Amount,
//       Coupon_Id,
//       Coupon_Code,
//       Coupon_Discount_Type,
//       Coupon_Discount_Value
//     } = req.body;

//     const normalizedCustomerName =
//       Customer_Name && Customer_Name.trim() !== ""
//         ? Customer_Name.trim()
//         : null;

//     // --------------------------------------------
//     // VALIDATION
//     // --------------------------------------------
//     if (!userId)
//       return res.status(400).json({ success: false, message: "User ID is required." });

//     if (!Customer_Phone) {
//       return res.status(400).json({
//         success: false,
//         message: "Customer phone number is required.",
//       });
//     }

//     if (!items?.length)
//       return res.status(400).json({
//         success: false,
//         message: "At least one item is required.",
//       });
//       const subTotal = Number(Sub_Total);
//     const finalAmount = Number(Final_Amount);
//     const discountValue = Number(Discount || 0);
//     const couponDiscountValue= Number(Coupon_Discount_Value || 0);

//     if (Number.isNaN(subTotal) || Number.isNaN(finalAmount)) {
//       return res.status(400).json({ message: "Invalid amount values." });
//     }

//     if (finalAmount > subTotal) {
//       return res.status(400).json({
//         message: "Final amount cannot be greater than subtotal.",
//       });
//     }

//     if (finalAmount < 0) {
//       return res.status(400).json({
//         message: "Final amount cannot be negative.",
//       });
//     }

//     if (Discount_Type === "percentage" && discountValue > 100) {
//       return res.status(400).json({
//         message: "Discount percentage cannot exceed 100.",
//       });
//     }
 
      

//     connection = await db.getConnection();
//     await connection.beginTransaction();
//             if (Coupon_Code || Coupon_Id) {

//   const [coupon] = await connection.query(
//     `
//     SELECT
//       id,
//       code,
//       discount_type,
//       discount_value,
//       is_active
//     FROM coupons
//     WHERE id = ?
//     `,
//     [Coupon_Id]
//   );

//   // coupon exists?
//   if (coupon.length === 0) {
//      await connection.rollback()
//     return res.status(404).json({
//       success: false,
//       message: "Coupon not found"
//     });
//   }

//   const dbCoupon = coupon[0];

//   // active check
//   if (!dbCoupon.is_active) {
//      await connection.rollback()
//     return res.status(400).json({
//       success: false,
//       message: "Coupon is inactive"
//     });
//   }

//   // code validation
//   if (dbCoupon.code !== Coupon_Code) {
//      await connection.rollback()
//     return res.status(400).json({
//       success: false,
//       message: "Invalid coupon code"
//     });
//   }

//   // type validation
//   if (
//     dbCoupon.discount_type !==
//     Coupon_Discount_Type
//   ) {
//      await connection.rollback()
//     return res.status(400).json({
//       success: false,
//       message: "Coupon type mismatch"
//     });
//   }

//   // value validation
//   if (
//     Number(dbCoupon.discount_value) !==
//     Number(Coupon_Discount_Value)
//   ) {
//     await connection.rollback()
//     return res.status(400).json({
//       success: false,
//       message: "Coupon value mismatch"
//     });
//   }
// }
//     /* ---------------- CUSTOMER (AUTO CREATE) ---------------- */
//     let Customer_Id;

//     const [[existingCustomer]] = await connection.query(
//       `SELECT Customer_Id FROM customers WHERE Customer_Phone = ? LIMIT 1`,
//       [Customer_Phone]
//     );

//     if (existingCustomer) {
//       Customer_Id = existingCustomer.Customer_Id;
//     } else {
    
//       const [custRes] = await connection.execute(
//           `INSERT INTO customers (Customer_Name, Customer_Phone)
//            VALUES (?, ?)`,
//           [Customer_Name?.trim() || null, Customer_Phone]
//         );

//         const id = custRes.insertId;
//         Customer_Id = "CUST" + id.toString().padStart(5, "0");

//         // ✅ UPDATE WITH FORMATTED ID
//         await connection.execute(
//           `UPDATE customers SET Customer_Id = ? WHERE id = ?`,
//           [Customer_Id, id]
//         );
//     }

//     // --------------------------------------------
//     // 1️⃣ Generate Takeaway Order ID
//     // --------------------------------------------
//     // const Takeaway_Order_Id = await generateNextId(
//     //   connection,
//     //   "TKODR",
//     //   "Takeaway_Order_Id",
//     //   "orders_takeaway"
//     // );

//     // --------------------------------------------
//     // 2️⃣ Insert Into orders_takeaway
//     // --------------------------------------------
//     const[oderTakeawayResult]=await connection.query(
//       `INSERT INTO orders_takeaway 
//        ( User_Id, Customer_Id, Status, Sub_Total, Amount, Payment_Status)
//        VALUES ( ?, ?, 'completed', ?, ?, 'completed')`,
//       [ userId, Customer_Id, subTotal, finalAmount]
//     );
//     const takeawayOrderId = oderTakeawayResult.insertId;
//     const Takeaway_Order_Id = "TKODR" + takeawayOrderId.toString().padStart(5, "0");

//     await connection.query(
//       `UPDATE orders_takeaway SET Takeaway_Order_Id = ? WHERE id = ?`,
//      [Takeaway_Order_Id, takeawayOrderId]
//     );
//     // --------------------------------------------
//     // 3️⃣ Generate KOT ID & Create Kitchen Order
//     // --------------------------------------------
    

//     const [kitchenResult]=await connection.query(
//       `INSERT INTO kitchen_orders ( Order_Id, Status)
//        VALUES ( ?, 'ready')`,
//       [ Takeaway_Order_Id]
//     );

//     const KOT_Num = kitchenResult.insertId;
//     const KOT_Id = "KOT" + KOT_Num.toString().padStart(5, "0");

//     await connection.query(
//       `UPDATE kitchen_orders SET KOT_Id = ? WHERE id = ?`,
//       [KOT_Id, KOT_Num]
//     );

//     // --------------------------------------------
//     // 4️⃣ Insert Items (Order + Kitchen)
//     // --------------------------------------------
   
// // --------------------------------------------
// // 🔥 STEP 1: FETCH ALL ITEMS IN ONE QUERY
// // --------------------------------------------
// const itemNames = items.map(i => i.Item_Name);

// const [dbItems] = await connection.query(
//   `SELECT Item_Id, Item_Name FROM add_food_item WHERE Item_Name IN (?)`,
//   [itemNames]
// );

// // --------------------------------------------
// // 🔥 STEP 2: CREATE MAP FOR O(1) LOOKUP
// // --------------------------------------------
// const itemMap = new Map();

// dbItems.forEach(item => {
//   itemMap.set(item.Item_Name, item.Item_Id);
// });

// // --------------------------------------------
// // 🔥 STEP 3: LOOP (NO DB SELECT INSIDE)
// // --------------------------------------------
// for (let item of items) {
//   // ✅ VALIDATION
//   if (!item.Item_Quantity || item.Item_Quantity <= 0) {
//     await connection.rollback();
//     return res.status(400).json({
//       success: false,
//       message: `Invalid quantity for item: ${item.Item_Name}`,
//     });
//   }

//   const Item_Id = itemMap.get(item.Item_Name);

//   if (!Item_Id) {
//     await connection.rollback();
//     return res.status(404).json({
//       success: false,
//       message: `Item not found: ${item.Item_Name}`,
//     });
//   }

//   // --------------------------------------------
//   // 🧾 INSERT ORDER ITEM
//   // --------------------------------------------
//   const [orderTakeawayItemsResult] = await connection.query(
//     `INSERT INTO order_takeaway_items 
//      (Takeaway_Order_Id, Item_Id, Quantity, Price, Amount)
//      VALUES (?, ?, ?, ?, ?)`,
//     [
//       Takeaway_Order_Id,
//       Item_Id,
//       item.Item_Quantity,
//       item.Item_Price,
//       item.Amount,
//     ]
//   );

//   const OrderItemNum = orderTakeawayItemsResult.insertId;
//   const Order_Item_Id = "TKODRITM" + OrderItemNum.toString().padStart(5, "0");

//   await connection.query(
//     `UPDATE order_takeaway_items 
//      SET Takeaway_Order_Item_Id = ? 
//      WHERE id = ?`,
//     [Order_Item_Id, OrderItemNum]
//   );

//   // --------------------------------------------
//   //  INSERT KITCHEN ITEM
//   // --------------------------------------------
//   const [kitchenOrderItemsResult] = await connection.query(
//     `INSERT INTO kitchen_order_items 
//      (KOT_Id, Item_Id, Item_Name, Quantity, Item_Status)
//      VALUES (?, ?, ?, ?, 'ready')`,
//     [
//       KOT_Id,
//       Item_Id,
//       item.Item_Name,
//       item.Item_Quantity,
//     ]
//   );

//   const KOTItemNum = kitchenOrderItemsResult.insertId;
//   const KOT_Item_Id = "KOTITM" + KOTItemNum.toString().padStart(5, "0");

//   await connection.query(
//     `UPDATE kitchen_order_items 
//      SET KOT_Item_Id = ? 
//      WHERE id = ?`,
//     [KOT_Item_Id, KOTItemNum]
//   );
// }
//     // --------------------------------------------
//     // 5️⃣ Generate Invoice
//     // --------------------------------------------
//     // const Invoice_Id = await generateNextId(
//     //   connection,
//     //   "TKINV",
//     //   "Invoice_Id",
//     //   "takeaway_invoices"
//     // );

//     const [[fy]] = await connection.query(
//       `SELECT Financial_Year FROM financial_year
//        WHERE Current_Financial_Year = 1 LIMIT 1`
//     );

//     if (!fy) {
//       await connection.rollback();
//       return res.status(400).json({
//         message: "No active financial year found.",
//       });
//     }

//     const[takeawayInvoiceResult]=await connection.query(
//       `INSERT INTO takeaway_invoices
//        ( Takeaway_Order_Id, Invoice_Date, Financial_Year, Amount,
//         Customer_Name, Customer_Phone, Customer_Id, Discount_Type, Discount, Payment_Type,
//         Coupon_Id,
//     Coupon_Code,
//     Coupon_Discount_Type,
//     Coupon_Discount_Value)
//        VALUES ( ?, NOW(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?)`,
//       [
        
//         Takeaway_Order_Id,
//         fy.Financial_Year,
//         finalAmount,
//         normalizedCustomerName,
//         Customer_Phone,
//         Customer_Id,
//         Discount_Type ?? "percentage",
//         Discount || 0,
//         Payment_Type ?? "cash",
//         Coupon_Id ?? null,

//     Coupon_Code ?? null,

//     Coupon_Discount_Type ?? null,

//     couponDiscountValue
//       ]
//     );

//     const Invoice_Num = takeawayInvoiceResult.insertId;
//     const Invoice_Id = "TKINV" + Invoice_Num.toString().padStart(5, "0");

//     await connection.query(
//       `UPDATE takeaway_invoices SET Invoice_Id = ? WHERE id = ?`,
//       [Invoice_Id, Invoice_Num]
//     );
//     /* ---------------- PUBLIC LINK ---------------- */
//     // const Invoice_Public_Link_Id = await generateNextId(
//     //   connection,
//     //   "IPLK",
//     //   "Invoice_Public_Link_Id",
//     //   "invoice_public_links"
//     // );

//     const Public_Token = crypto.randomBytes(24).toString("hex");

//     const[invoicePublicLinksResult]=await connection.query(
//       `INSERT INTO invoice_public_links
//        ( Invoice_Id, Order_Id, Customer_Id, Public_Token)
//        VALUES (?, ?, ?, ?)`,
//       [
        
//         Invoice_Id,
//         Takeaway_Order_Id,
//         Customer_Id,
//         Public_Token,
//       ]
//     );
//       const Invoice_Public_Link_Num = invoicePublicLinksResult.insertId;
//       const Invoice_Public_Link_Id = "IPLK" + Invoice_Public_Link_Num.toString().padStart(5, "0");

//       await connection.query(
//         `UPDATE invoice_public_links SET Invoice_Public_Link_Id = ? WHERE id = ?`,
//         [Invoice_Public_Link_Id, Invoice_Public_Link_Num]
//       );
    
//     await connection.commit();

//     /* ---------------- SMS ---------------- */
//     const totalAmount = Number(Final_Amount).toFixed(2);
//     const billNumber = Invoice_Id;
//     const invoiceLink = `http://localhost:5173/${billNumber}`;
//  // const invoiceLink = `https://ancoinnovation.com/b/${billNumber}`
// //   const invoiceLink = `http://localhost:5173/${billNumber}`
// // //  const invoiceLink = `${"http://localhost:5173"}/${billNumber}`
// // // const invoiceLink = `http://192.168.1.45:4000/api/staff/order/${billNumber}`;
// // // const invoiceLink = `${"http://localhost:5173"}/invoice/view/${billNumber}`;
// // // const invoiceLink = `https://ancoinnovation.com/restaurant-mangement-system/invoice/view/${Public_Token}`
// // // const smsMessage = `Hi, Your bill from Hello Guys Shakuntala Park : Total Rs.${totalAmount} (incl. Tax). Bill No. ${billNumber}. View full details: ${invoiceLink} CLPLSE.`;
// // //const smsMessage = `Hi, Your bill from Hello Guys Shakuntala Park : Total Rs.${totalAmount} (incl. Tax). Bill No. ${billNumber} View full details: ${invoiceLink}. HloGuy`;
//  const smsMessage =`Hi, Your bill from Hello Guys Shakuntala Park : Total Rs.${totalAmount} (incl. Tax). Bill No. ${billNumber} View full details: ${invoiceLink}. HloGuy`;


//     const smsSent = await sendSMS(Customer_Phone, smsMessage);

//     return res.status(200).json({
//       success: true,
//       message: smsSent
//         ? "Invoice generated & SMS sent successfully"
//         : "Invoice generated but SMS failed",
//       Invoice_Id,
//       smsSent,
//     });

//   } catch (err) {
//     if (connection) await connection.rollback();
//     console.error("❌ Error generating SMS (takeaway):", err);
//     next(err);
//   } finally {
//     if (connection) connection.release();
//   }
// };






const generateSmsForTakeaway = async (req, res, next) => {
  let connection;
  let transactionStarted = false;

  try {
    const {
      userId,
      items,
      Customer_Name,
      Customer_Phone,
      Discount_Type,
      Discount,
      Delivery_Charges,
      Payment_Type,
      Coupon_Id,
      Coupon_Code,
      Coupon_Discount_Type,
      Coupon_Discount_Value,
    } = req.body;

    // --------------------------------------------
    // VALIDATION
    // --------------------------------------------

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "User ID is required.",
      });
    }

    if (!Customer_Phone || !Customer_Phone.trim()) {
      return res.status(400).json({
        success: false,
        message: "Customer phone number is required.",
      });
    }

    if (!items?.length) {
      return res.status(400).json({
        success: false,
        message: "At least one item is required.",
      });
    }

    const discountValue = Number(Discount || 0);
    const couponDiscountValue = Number(Coupon_Discount_Value || 0);
    const deliveryCharges = Number(Delivery_Charges || 0);

    if (
      !Number.isFinite(discountValue) ||
      !Number.isFinite(couponDiscountValue) ||
      !Number.isFinite(deliveryCharges)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid amount values.",
      });
    }

    if (
      discountValue < 0 ||
      couponDiscountValue < 0 ||
      deliveryCharges < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Amounts and discounts cannot be negative.",
      });
    }

    if (
      Discount_Type === "percentage" &&
      discountValue > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Discount percentage cannot exceed 100.",
      });
    }

    const normalizedCustomerName =
      Customer_Name?.trim() || null;

    const normalizedPhone = Customer_Phone.trim();

    const normalizedCouponDiscountType = String(
      Coupon_Discount_Type || ""
    ).toUpperCase();

    const round2 = (value) =>
      Number(Number(value).toFixed(2));

    // --------------------------------------------
    // DB TRANSACTION
    // --------------------------------------------

    connection = await db.getConnection();

    await connection.beginTransaction();
    transactionStarted = true;

    // --------------------------------------------
    // GET ACTIVE TAX TYPE
    // --------------------------------------------

    const [activeTaxRows] = await connection.execute(
      `SELECT tax_type
       FROM tax_settings
       WHERE is_active = 1
       LIMIT 1`
    );

    const invoiceTaxType = activeTaxRows.length
      ? activeTaxRows[0].tax_type
      : null;

    const taxMatch = String(invoiceTaxType || "")
      .trim()
      .match(/^GST\s*(\d+(?:\.\d+)?)\s*%?$/i);

    const taxRate = taxMatch
      ? Number(taxMatch[1])
      : 0;

    // --------------------------------------------
    // COUPON VALIDATION
    // --------------------------------------------

    if (Coupon_Code || Coupon_Id) {
      if (!Coupon_Id || !Coupon_Code) {
        throw new Error(
          "Both Coupon ID and Coupon Code are required."
        );
      }

      const [coupon] = await connection.query(
        `SELECT
           id,
           code,
           discount_type,
           discount_value,
           is_active
         FROM coupons
         WHERE id = ?
         LIMIT 1`,
        [Coupon_Id]
      );

      if (coupon.length === 0) {
        throw new Error("Coupon not found.");
      }

      const dbCoupon = coupon[0];

      if (!dbCoupon.is_active) {
        throw new Error("Coupon is inactive.");
      }

      if (dbCoupon.code !== Coupon_Code) {
        throw new Error("Invalid coupon code.");
      }

      if (
        String(dbCoupon.discount_type).toUpperCase() !==
        normalizedCouponDiscountType
      ) {
        throw new Error("Coupon type mismatch.");
      }

      if (
        Number(dbCoupon.discount_value) !==
        couponDiscountValue
      ) {
        throw new Error("Coupon value mismatch.");
      }
    }

    if (
      normalizedCouponDiscountType === "PERCENT" &&
      couponDiscountValue > 100
    ) {
      throw new Error(
        "Coupon percentage cannot exceed 100."
      );
    }

    // --------------------------------------------
    // 1. SUBTOTAL
    // Frontend already sends price without GST.
    // Do NOT reduce GST from the price again.
    // --------------------------------------------

    let subTotal = 0;

    for (const item of items) {
      const price = Number(item.Item_Price_Without_GST);
      const quantity = Number(item.Item_Quantity);

      if (!Number.isFinite(price) || price <= 0) {
        throw new Error(
          `Invalid price for item: ${item.Item_Name}`
        );
      }

      if (!Number.isFinite(quantity) || quantity <= 0) {
        throw new Error(
          `Invalid quantity for item: ${item.Item_Name}`
        );
      }

      item.Item_Price = price;
      item.Item_Price_Without_GST = price;
      item.Amount = round2(price * quantity);

      subTotal += item.Amount;
    }

    subTotal = round2(subTotal);

    // --------------------------------------------
    // 2. MANUAL DISCOUNT
    // --------------------------------------------

    let actualDiscountAmount =
      Discount_Type === "percentage"
        ? (subTotal * discountValue) / 100
        : discountValue;

    actualDiscountAmount = round2(
      Math.min(
        subTotal,
        Math.max(0, actualDiscountAmount)
      )
    );

    const amountAfterManualDiscount = round2(
      subTotal - actualDiscountAmount
    );

    // --------------------------------------------
    // 3. COUPON DISCOUNT
    // --------------------------------------------

    let actualCouponDiscountAmount = 0;

    if (Coupon_Id || Coupon_Code) {
      if (normalizedCouponDiscountType === "PERCENT") {
        actualCouponDiscountAmount =
          (amountAfterManualDiscount *
            couponDiscountValue) / 100;
      } else if (normalizedCouponDiscountType === "FLAT") {
        actualCouponDiscountAmount = couponDiscountValue;
      } else {
        throw new Error(
          "Invalid coupon type. Use FLAT or PERCENT."
        );
      }
    }

    actualCouponDiscountAmount = round2(
      Math.min(
        amountAfterManualDiscount,
        Math.max(0, actualCouponDiscountAmount)
      )
    );

    // --------------------------------------------
    // 4. TAXABLE AMOUNT
    // --------------------------------------------

    const taxableAmount = round2(
      Math.max(
        0,
        amountAfterManualDiscount -
          actualCouponDiscountAmount +
          deliveryCharges
      )
    );

    // --------------------------------------------
    // 5. GST
    // --------------------------------------------

    const cgstAmount = round2(
      (taxableAmount * (taxRate / 2)) / 100
    );

    const sgstAmount = round2(
      (taxableAmount * (taxRate / 2)) / 100
    );

    const taxAmount = round2(
      cgstAmount + sgstAmount
    );

    // --------------------------------------------
    // 6. AMOUNT BEFORE ROUND OFF
    // --------------------------------------------

    const amountBeforeRoundOff = round2(
      taxableAmount + taxAmount
    );

    // --------------------------------------------
    // 7. ROUND OFF
    // --------------------------------------------

    const roundedFinalAmount = Math.round(
      amountBeforeRoundOff
    );

    const roundOff = round2(
      roundedFinalAmount - amountBeforeRoundOff
    );

    // --------------------------------------------
    // CUSTOMER (AUTO CREATE)
    // --------------------------------------------

    let Customer_Id;

    const [[existingCustomer]] = await connection.query(
      `SELECT Customer_Id
       FROM customers
       WHERE Customer_Phone = ?
       LIMIT 1`,
      [normalizedPhone]
    );

    if (existingCustomer) {
      Customer_Id = existingCustomer.Customer_Id;
    } else {
      const [custRes] = await connection.execute(
        `INSERT INTO customers
         (Customer_Name, Customer_Phone)
         VALUES (?, ?)`,
        [normalizedCustomerName, normalizedPhone]
      );

      const id = custRes.insertId;

      Customer_Id =
        "CUST" + id.toString().padStart(5, "0");

      await connection.execute(
        `UPDATE customers
         SET Customer_Id = ?
         WHERE id = ?`,
        [Customer_Id, id]
      );
    }

    // --------------------------------------------
    // INSERT TAKEAWAY ORDER
    // --------------------------------------------

    const [orderTakeawayResult] = await connection.query(
      `INSERT INTO orders_takeaway
       (
         User_Id,
         Customer_Id,
         Status,
         Sub_Total,
         Amount,
         Payment_Status
       )
       VALUES (?, ?, 'completed', ?, ?, 'completed')`,
      [
        userId,
        Customer_Id,
        subTotal,
        amountBeforeRoundOff,
      ]
    );

    const takeawayOrderId = orderTakeawayResult.insertId;

    const Takeaway_Order_Id =
      "TKODR" + takeawayOrderId.toString().padStart(5, "0");

    await connection.query(
      `UPDATE orders_takeaway
       SET Takeaway_Order_Id = ?
       WHERE id = ?`,
      [Takeaway_Order_Id, takeawayOrderId]
    );

    // --------------------------------------------
    // GENERATE KOT
    // --------------------------------------------

    const [kitchenResult] = await connection.query(
      `INSERT INTO kitchen_orders
       (Order_Id, Status)
       VALUES (?, 'ready')`,
      [Takeaway_Order_Id]
    );

    const KOT_Num = kitchenResult.insertId;

    const KOT_Id =
      "KOT" + KOT_Num.toString().padStart(5, "0");

    await connection.query(
      `UPDATE kitchen_orders
       SET KOT_Id = ?
       WHERE id = ?`,
      [KOT_Id, KOT_Num]
    );

    // --------------------------------------------
    // GET ITEM IDS
    // --------------------------------------------

    const itemNames = items.map(
      (item) => item.Item_Name
    );

    const [dbItems] = await connection.query(
      `SELECT Item_Id, Item_Name
       FROM add_food_item
       WHERE Item_Name IN (?)`,
      [itemNames]
    );

    const itemMap = new Map();

    dbItems.forEach((item) => {
      itemMap.set(item.Item_Name, item.Item_Id);
    });

    // --------------------------------------------
    // INSERT ORDER ITEMS AND KITCHEN ITEMS
    // --------------------------------------------

    for (const item of items) {
      const quantity = Number(item.Item_Quantity);
      const itemPrice = Number(item.Item_Price);
      const itemAmount = Number(item.Amount);

      const Item_Id = itemMap.get(item.Item_Name);

      if (!Item_Id) {
        throw new Error(
          `Item not found: ${item.Item_Name}`
        );
      }

      // INSERT ORDER ITEM

      const [orderTakeawayItemsResult] =
        await connection.query(
          `INSERT INTO order_takeaway_items
           (
             Takeaway_Order_Id,
             Item_Id,
             Quantity,
             Price,
             Amount
           )
           VALUES (?, ?, ?, ?, ?)`,
          [
            Takeaway_Order_Id,
            Item_Id,
            quantity,
            itemPrice,
            itemAmount,
          ]
        );

      const OrderItemNum =
        orderTakeawayItemsResult.insertId;

      const Order_Item_Id =
        "TKODRITM" +
        OrderItemNum.toString().padStart(5, "0");

      await connection.query(
        `UPDATE order_takeaway_items
         SET Takeaway_Order_Item_Id = ?
         WHERE id = ?`,
        [Order_Item_Id, OrderItemNum]
      );

      // INSERT KITCHEN ITEM

      const [kitchenOrderItemsResult] =
        await connection.query(
          `INSERT INTO kitchen_order_items
           (
             KOT_Id,
             Item_Id,
             Item_Name,
             Quantity,
             Item_Status
           )
           VALUES (?, ?, ?, ?, 'ready')`,
          [
            KOT_Id,
            Item_Id,
            item.Item_Name,
            quantity,
          ]
        );

      const KOTItemNum =
        kitchenOrderItemsResult.insertId;

      const KOT_Item_Id =
        "KOTITM" + KOTItemNum.toString().padStart(5, "0");

      await connection.query(
        `UPDATE kitchen_order_items
         SET KOT_Item_Id = ?
         WHERE id = ?`,
        [KOT_Item_Id, KOTItemNum]
      );
    }

    // --------------------------------------------
    // GET FINANCIAL YEAR
    // --------------------------------------------

    const [[fy]] = await connection.query(
      `SELECT Financial_Year
       FROM financial_year
       WHERE Current_Financial_Year = 1
       LIMIT 1`
    );

    if (!fy) {
      throw new Error("No active financial year found.");
    }

    // --------------------------------------------
    // INSERT TAKEAWAY INVOICE
    // --------------------------------------------

    const [takeawayInvoiceResult] =
      await connection.query(
        `INSERT INTO takeaway_invoices
         (
           Takeaway_Order_Id,
           Invoice_Date,
           Financial_Year,
           Amount,
           Round_Off,
           Final_Amount,
           Customer_Name,
           Customer_Phone,
           Customer_Id,
           Discount_Type,
           Discount,
           Delivery_Charges,
           Payment_Type,
           Coupon_Id,
           Coupon_Code,
           Coupon_Discount_Type,
           Coupon_Discount_Value,
           Tax_Type,
           Taxable_Amount,
           CGST_Amount,
           SGST_Amount,
           Tax_Amount
         )
         VALUES (
           ?, NOW(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
           ?, ?, ?, ?, ?, ?, ?, ?
         )`,
        [
          Takeaway_Order_Id,
          fy.Financial_Year,
          amountBeforeRoundOff,
          roundOff,
          roundedFinalAmount,
          normalizedCustomerName,
          normalizedPhone,
          Customer_Id,
          Discount_Type ?? "percentage",
          discountValue,
          deliveryCharges,
          Payment_Type ?? "cash",
          Coupon_Id ?? null,
          Coupon_Code ?? null,
          Coupon_Discount_Type ?? null,
          couponDiscountValue,
          invoiceTaxType,
          taxableAmount,
          cgstAmount,
          sgstAmount,
          taxAmount,
        ]
      );

    const Invoice_Num = takeawayInvoiceResult.insertId;

    const Invoice_Id =
      "TKINV" + Invoice_Num.toString().padStart(5, "0");

    await connection.query(
      `UPDATE takeaway_invoices
       SET Invoice_Id = ?
       WHERE id = ?`,
      [Invoice_Id, Invoice_Num]
    );

    // --------------------------------------------
    // PUBLIC INVOICE LINK
    // --------------------------------------------

    const Public_Token =
      crypto.randomBytes(24).toString("hex");

    const [invoicePublicLinksResult] =
      await connection.query(
        `INSERT INTO invoice_public_links
         (
           Invoice_Id,
           Order_Id,
           Customer_Id,
           Public_Token
         )
         VALUES (?, ?, ?, ?)`,
        [
          Invoice_Id,
          Takeaway_Order_Id,
          Customer_Id,
          Public_Token,
        ]
      );

    const Invoice_Public_Link_Num =
      invoicePublicLinksResult.insertId;

    const Invoice_Public_Link_Id =
      "IPLK" +
      Invoice_Public_Link_Num.toString().padStart(5, "0");

    await connection.query(
      `UPDATE invoice_public_links
       SET Invoice_Public_Link_Id = ?
       WHERE id = ?`,
      [
        Invoice_Public_Link_Id,
        Invoice_Public_Link_Num,
      ]
    );

    // --------------------------------------------
    // COMMIT TRANSACTION
    // --------------------------------------------

    await connection.commit();
    transactionStarted = false;

    // --------------------------------------------
    // SEND SMS
    // --------------------------------------------

    const totalAmount = roundedFinalAmount.toFixed(2);

    const billNumber = Invoice_Id;

    const invoiceLink =
      `http://192.168.1.45:5173/${billNumber}`;

    const smsMessage =
      `Hi, Your bill from Hello Guys Shakuntala Park : Total Rs.${totalAmount} (incl. Tax). Bill No. ${billNumber} View full details: ${invoiceLink}. HloGuy`;

    let smsSent = false;

    try {
      smsSent = await sendSMS(
        normalizedPhone,
        smsMessage
      );
    } catch (smsError) {
      console.error("SMS sending failed:", smsError);
    }

    // --------------------------------------------
    // RESPONSE
    // --------------------------------------------

    return res.status(200).json({
      success: true,
      message: smsSent
        ? "Invoice generated & SMS sent successfully"
        : "Invoice generated but SMS failed",

      Invoice_Id,
      smsSent,

      invoice: {
        Invoice_Id,
        Takeaway_Order_Id,
        Customer_Name: normalizedCustomerName,
        Customer_Phone: normalizedPhone,
        Customer_Id,

        Sub_Total: subTotal,

        Discount_Type: Discount_Type ?? "percentage",
        Discount: discountValue,
        Actual_Discount_Amount: actualDiscountAmount,

        Coupon_Id: Coupon_Id ?? null,
        Coupon_Code: Coupon_Code ?? null,
        Coupon_Discount_Type: Coupon_Discount_Type ?? null,
        Coupon_Discount_Value: couponDiscountValue,
        Actual_Coupon_Discount_Amount:
          actualCouponDiscountAmount,

        Delivery_Charges: deliveryCharges,

        Tax_Type: invoiceTaxType,
        Taxable_Amount: taxableAmount,
        CGST_Amount: cgstAmount,
        SGST_Amount: sgstAmount,
        Tax_Amount: taxAmount,

        Amount: amountBeforeRoundOff,
        Round_Off: roundOff,
        Final_Amount: roundedFinalAmount,

        Payment_Type: Payment_Type ?? "cash",
        Financial_Year: fy.Financial_Year,
        Invoice_Date: new Date(),
        Order_Type: "takeaway",
      },
    });

  } catch (err) {
    if (connection && transactionStarted) {
      await connection.rollback();
    }

    console.error(
      "❌ Error generating SMS (takeaway):",
      err
    );

    next(err);

  } finally {
    if (connection) {
      connection.release();
    }
  }
};





// const generateSmsForPreBooked = async (req, res, next) => {
//   let connection;

//   try {
//     const { Pre_Book_Order_Id } = req.params;
//     const {
//       Customer_Name,
//       Customer_Phone,
//       Discount_Type,
//       Discount,
//       Service_Charge,
//       Payment_Type,
//       Final_Amount,
//     } = req.body;

//     if (!Pre_Book_Order_Id || !Customer_Phone || !Final_Amount) {
//       return res.status(400).json({
//         success: false,
//         message: "Required details missing",
//       });
//     }

//     const normalizedCustomerName =
//       Customer_Name && Customer_Name.trim() !== ""
//         ? Customer_Name.trim()
//         : null;

//     const finalAmount = Number(Final_Amount);
//     if (finalAmount <= 0) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid final amount",
//       });
//     }

//     connection = await db.getConnection();
//     await connection.beginTransaction();

//     /* --------------------------------------------------
//        1️⃣ CUSTOMER (AUTO CREATE / UPDATE)
//     -------------------------------------------------- */
//     let Customer_Id;

//     const [[existingCustomer]] = await connection.query(
//       `SELECT Customer_Id FROM customers WHERE Customer_Phone = ? LIMIT 1`,
//       [Customer_Phone]
//     );

//     if (existingCustomer) {
//       Customer_Id = existingCustomer.Customer_Id;

//       if (normalizedCustomerName) {
//         await connection.query(
//           `UPDATE customers SET Customer_Name = ? WHERE Customer_Id = ?`,
//           [normalizedCustomerName, Customer_Id]
//         );
//       }
//     } else {
//       Customer_Id = await generateNextId(
//         connection,
//         "CUST",
//         "Customer_Id",
//         "customers"
//       );

//       await connection.query(
//         `INSERT INTO customers
//          (Customer_Id, Customer_Name, Customer_Phone, created_at)
//          VALUES (?, ?, ?, NOW())`,
//         [Customer_Id, normalizedCustomerName, Customer_Phone]
//       );
//     }

//     /* --------------------------------------------------
//        2️⃣ FINANCIAL YEAR
//     -------------------------------------------------- */
//     const [[fy]] = await connection.query(
//       `SELECT Financial_Year
//        FROM financial_year
//        WHERE Current_Financial_Year = 1
//        LIMIT 1`
//     );

//     if (!fy) {
//       await connection.rollback();
//       return res.status(400).json({
//         success: false,
//         message: "No active financial year found",
//       });
//     }

//     const activeFY = fy.Financial_Year;

//     /* --------------------------------------------------
//        3️⃣ GENERATE INVOICE
//     -------------------------------------------------- */
//     const Pre_Book_Invoice_Id = await generateNextId(
//       connection,
//       "PRBINV",
//       "Pre_Book_Invoice_Id",
//       "pre_book_orders_invoices"
//     );

//     await connection.query(
//       `INSERT INTO pre_book_orders_invoices
//        (Pre_Book_Invoice_Id, Pre_Book_Order_Id, Pre_Book_Invoice_Date,
//         Financial_Year, Customer_Id, Discount_Type, Discount,
//         Service_Charge, Amount, Payment_Type)
//        VALUES (?, ?, NOW(), ?, ?, ?, ?, ?, ?, ?)`,
//       [
//         Pre_Book_Invoice_Id,
//         Pre_Book_Order_Id,
//         activeFY,
//         Customer_Id,
//         Discount_Type ?? "percentage",
//         Number(Discount || 0),
//         Number(Service_Charge || 0),
//         finalAmount,
//         Payment_Type ?? "cash",
//       ]
//     );

//     /* --------------------------------------------------
//        4️⃣ PUBLIC INVOICE LINK
//     -------------------------------------------------- */
//     const Invoice_Public_Link_Id = await generateNextId(
//       connection,
//       "IPLK",
//       "Invoice_Public_Link_Id",
//       "invoice_public_links"
//     );

//     const Public_Token = crypto.randomBytes(24).toString("hex");

//     await connection.query(
//       `INSERT INTO invoice_public_links
//        (Invoice_Public_Link_Id, Invoice_Id, Order_Id, Customer_Id, Public_Token)
//        VALUES (?, ?, ?, ?, ?)`,
//       [
//         Invoice_Public_Link_Id,
//         Pre_Book_Invoice_Id,
//         Pre_Book_Order_Id,
//         Customer_Id,
//         Public_Token,
//       ]
//     );

//     /* --------------------------------------------------
//        5️⃣ UPDATE PRE-BOOK ORDER STATUS ✅ (YOU WANTED THIS)
//     -------------------------------------------------- */
//     await connection.query(
//       `UPDATE pre_booked_orders
//        SET
//          Customer_Id = ?,
//          Payment_Left = 0,
//          Payment_Status = 'paid',
//          Status = 'completed'
//        WHERE Pre_Booked_Order_Id = ?`,
//       [Customer_Id, Pre_Book_Order_Id]
//     );

//     /* --------------------------------------------------
//        6️⃣ COMMIT TRANSACTION
//     -------------------------------------------------- */
//     await connection.commit();

//     /* --------------------------------------------------
//        7️⃣ SEND SMS (POST-COMMIT)
//     -------------------------------------------------- */
//     const billNumber = Pre_Book_Invoice_Id;
//     const totalAmount = finalAmount.toFixed(2);
//     // const invoiceLink =
//     //   `https://ancoinnovation.com/restaurant-mangement-system/invoice/view/${Public_Token}`;
//  const invoiceLink = `http://localhost:5173/${billNumber}`;
// //  const invoiceLink = `helloguys.co.in/billmeal/${billNumber}`
//     const smsMessage =
//       `Hi, Your bill from Hello Guys Shakuntala Park : ` +
//       `Total Rs.${totalAmount} (incl. Tax). ` +
//       `Bill No. ${billNumber} ` +
//       `View full details: ${invoiceLink}. HloGuy`;

//     const smsSent = await sendSMS(Customer_Phone, smsMessage);

//     return res.status(200).json({
//       success: true,
//       message: smsSent
//         ? "Invoice generated, order completed & SMS sent"
//         : "Invoice generated & order completed, SMS failed",
//       Pre_Book_Invoice_Id,
//       smsSent,
//     });

//   } catch (err) {
//     if (connection) await connection.rollback();
//     console.error("❌ Error generating invoice & SMS:", err);
//     next(err);
//   } finally {
//     if (connection) connection.release();
//   }
// };


const generateSmsForPreBooked = async (req, res, next) => {
  let connection;
  let transactionStarted = false;
  let transactionCommitted = false;

  try {
    const { Pre_Book_Order_Id } = req.params;

    const {
      Customer_Name,
      Customer_Phone,
      Discount_Type,
      Discount,
      Service_Charge,
      Service_Charge_Type,
      Payment_Type,
    } = req.body;

    const round2 = (value) =>
      Number(Number(value || 0).toFixed(2));

    // --------------------------------------------
    // 1. VALIDATION
    // --------------------------------------------

    if (!Pre_Book_Order_Id || !Customer_Phone?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Pre-book order ID and customer phone are required.",
      });
    }

    const normalizedCustomerName =
      Customer_Name?.trim() || null;

    const normalizedPhone = Customer_Phone.trim();

    const discountType = String(
      Discount_Type || "percentage"
    ).trim().toLowerCase();

    const discountValue = Number(Discount || 0);
    const serviceChargeInput = Number(Service_Charge || 0);

    const serviceChargeType = String(
      Service_Charge_Type || "amount"
    ).trim().toUpperCase();

    if (!["percentage", "amount"].includes(discountType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid discount type.",
      });
    }

    if (
      !Number.isFinite(discountValue) ||
      discountValue < 0 ||
      (discountType === "percentage" && discountValue > 100)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid discount value.",
      });
    }

    if (
      !Number.isFinite(serviceChargeInput) ||
      serviceChargeInput < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid service charge.",
      });
    }

    if (
      !["PERCENTAGE", "PERCENT", "AMOUNT", ""].includes(
        serviceChargeType
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid service charge type.",
      });
    }

    if (
      ["PERCENTAGE", "PERCENT"].includes(serviceChargeType) &&
      serviceChargeInput > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Service charge percentage cannot exceed 100.",
      });
    }

    // --------------------------------------------
    // 2. START TRANSACTION
    // --------------------------------------------

    connection = await db.getConnection();

    await connection.beginTransaction();
    transactionStarted = true;

    // --------------------------------------------
    // 3. FETCH AND LOCK PRE-BOOK ORDER
    // --------------------------------------------

    const [[preBookOrder]] = await connection.query(
      `
        SELECT
          Sub_Total,
          Advance_Payment,
          Payment_Left,
          Tax_Type
        FROM pre_booked_orders
        WHERE Pre_Booked_Order_Id = ?
        FOR UPDATE
      `,
      [Pre_Book_Order_Id]
    );

    if (!preBookOrder) {
      await connection.rollback();
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: "Pre-book order not found.",
      });
    }

    const subTotal = round2(preBookOrder.Sub_Total);

    if (!Number.isFinite(subTotal) || subTotal < 0) {
      throw new Error("Invalid pre-book subtotal.");
    }

    // Use the tax type saved against this pre-book order.
    const invoiceTaxType = String(
      preBookOrder.Tax_Type || ""
    ).trim();

  const taxMatch = String(invoiceTaxType || "")
      .trim()
      .match(/^GST\s*(\d+(?:\.\d+)?)\s*%?$/i);

    const taxRate = taxMatch
      ? Number(taxMatch[1])
      : 0;

    // --------------------------------------------
    // 4. MANUAL DISCOUNT
    // --------------------------------------------

    let actualDiscountAmount =
      discountType === "percentage"
        ? (subTotal * discountValue) / 100
        : discountValue;

    actualDiscountAmount = round2(
      Math.min(
        subTotal,
        Math.max(0, actualDiscountAmount)
      )
    );

    const amountAfterManualDiscount = round2(
      subTotal - actualDiscountAmount
    );

    // --------------------------------------------
    // 5. SERVICE CHARGE
    // --------------------------------------------

    let actualServiceCharge = 0;

    if (
      serviceChargeType === "PERCENTAGE" ||
      serviceChargeType === "PERCENT"
    ) {
      actualServiceCharge = round2(
        (amountAfterManualDiscount * serviceChargeInput) / 100
      );
    } else {
      actualServiceCharge = round2(serviceChargeInput);
    }

    // --------------------------------------------
    // 6. TAXABLE AMOUNT
    // --------------------------------------------

    const taxableAmount = round2(
      Math.max(
        0,
        amountAfterManualDiscount + actualServiceCharge
      )
    );

    // --------------------------------------------
    // 7. GST
    // --------------------------------------------

    const cgstAmount = invoiceTaxType.startsWith("GST")
      ? round2((taxableAmount * (taxRate / 2)) / 100)
      : 0;

    const sgstAmount = invoiceTaxType.startsWith("GST")
      ? round2((taxableAmount * (taxRate / 2)) / 100)
      : 0;

    const taxAmount = round2(
      cgstAmount + sgstAmount
    );

    // --------------------------------------------
    // 8. AMOUNT BEFORE ROUND OFF
    // --------------------------------------------

    const amountBeforeRoundOff = round2(
      taxableAmount + taxAmount
    );

    // --------------------------------------------
    // 9. ROUND OFF
    // --------------------------------------------

    const roundedFinalAmount = Math.round(
      amountBeforeRoundOff
    );

    const roundOff = round2(
      roundedFinalAmount - amountBeforeRoundOff
    );

    if (
      !Number.isFinite(roundedFinalAmount) ||
      roundedFinalAmount <= 0
    ) {
      throw new Error("Invalid calculated final amount.");
    }

    // --------------------------------------------
    // 10. CUSTOMER
    // --------------------------------------------

    let Customer_Id;

    const [[existingCustomer]] = await connection.query(
      `
        SELECT Customer_Id
        FROM customers
        WHERE Customer_Phone = ?
        LIMIT 1
      `,
      [normalizedPhone]
    );

    if (existingCustomer) {
      Customer_Id = existingCustomer.Customer_Id;

      if (normalizedCustomerName) {
        await connection.query(
          `
            UPDATE customers
            SET Customer_Name = ?
            WHERE Customer_Id = ?
          `,
          [normalizedCustomerName, Customer_Id]
        );
      }
    } else {
      Customer_Id = await generateNextId(
        connection,
        "CUST",
        "Customer_Id",
        "customers"
      );

      await connection.query(
        `
          INSERT INTO customers
            (Customer_Id, Customer_Name, Customer_Phone, created_at)
          VALUES (?, ?, ?, NOW())
        `,
        [
          Customer_Id,
          normalizedCustomerName,
          normalizedPhone,
        ]
      );
    }

    // --------------------------------------------
    // 11. FINANCIAL YEAR
    // --------------------------------------------

    const [[fy]] = await connection.query(
      `
        SELECT Financial_Year
        FROM financial_year
        WHERE Current_Financial_Year = 1
        LIMIT 1
      `
    );

    if (!fy) {
      throw new Error("No active financial year found.");
    }

    const activeFY = fy.Financial_Year;

    // --------------------------------------------
    // 12. GENERATE INVOICE ID
    // --------------------------------------------

    const Pre_Book_Invoice_Id = await generateNextId(
      connection,
      "PRBINV",
      "Pre_Book_Invoice_Id",
      "pre_book_orders_invoices"
    );

    // --------------------------------------------
    // 13. INSERT PRE-BOOK INVOICE
    // --------------------------------------------

    await connection.query(
      `
        INSERT INTO pre_book_orders_invoices
        (
          Pre_Book_Invoice_Id,
          Pre_Book_Order_Id,
          Pre_Book_Invoice_Date,
          Financial_Year,
          Customer_Id,
          Tax_Type,
          Taxable_Amount,
          CGST_Amount,
          SGST_Amount,
          Tax_Amount,
          Discount_Type,
          Discount,
          Service_Charge,
          Amount,
          Round_Off,
          Final_Amount,
          Payment_Type
        )
        VALUES (?, ?, NOW(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        Pre_Book_Invoice_Id,
        Pre_Book_Order_Id,
        activeFY,
        Customer_Id,
        invoiceTaxType || null,
        taxableAmount,
        cgstAmount,
        sgstAmount,
        taxAmount,
        discountType,
        discountValue,
        actualServiceCharge,
        amountBeforeRoundOff,
        roundOff,
        roundedFinalAmount,
        Payment_Type ?? "cash",
      ]
    );

    // --------------------------------------------
    // 14. PUBLIC INVOICE LINK
    // --------------------------------------------

    const Invoice_Public_Link_Id = await generateNextId(
      connection,
      "IPLK",
      "Invoice_Public_Link_Id",
      "invoice_public_links"
    );

    const Public_Token = crypto.randomBytes(24).toString("hex");

    await connection.query(
      `
        INSERT INTO invoice_public_links
        (
          Invoice_Public_Link_Id,
          Invoice_Id,
          Order_Id,
          Customer_Id,
          Public_Token
        )
        VALUES (?, ?, ?, ?, ?)
      `,
      [
        Invoice_Public_Link_Id,
        Pre_Book_Invoice_Id,
        Pre_Book_Order_Id,
        Customer_Id,
        Public_Token,
      ]
    );

    // --------------------------------------------
    // 15. UPDATE PRE-BOOK ORDER
    // --------------------------------------------

    await connection.query(
      `
        UPDATE pre_booked_orders
        SET
          Customer_Id = ?,
          Payment_Left = 0,
          Payment_Status = 'paid',
          Status = 'completed'
        WHERE Pre_Booked_Order_Id = ?
      `,
      [Customer_Id, Pre_Book_Order_Id]
    );

    // --------------------------------------------
    // 16. COMMIT
    // --------------------------------------------

    await connection.commit();
    transactionCommitted = true;
    transactionStarted = false;

    // --------------------------------------------
    // 17. SEND SMS
    // --------------------------------------------

    const billNumber = Pre_Book_Invoice_Id;
    const totalAmount = roundedFinalAmount.toFixed(2);

    const invoiceLink =
      `http://192.168.1.45:5173/${billNumber}`;

    const smsMessage =
      `Hi, Your bill from Hello Guys Shakuntala Park : ` +
      `Total Rs.${totalAmount} (incl. Tax). ` +
      `Bill No. ${billNumber} ` +
      `View full details: ${invoiceLink}. HloGuy`;

    let smsSent = false;

    try {
      smsSent = await sendSMS(
        normalizedPhone,
        smsMessage
      );
    } catch (smsError) {
      console.error(
        "Pre-book invoice SMS failed:",
        smsError
      );
    }

    // --------------------------------------------
    // 18. RESPONSE
    // --------------------------------------------

    return res.status(200).json({
      success: true,
      message: smsSent
        ? "Invoice generated, order completed & SMS sent."
        : "Invoice generated & order completed, SMS failed.",

      smsSent,

      Pre_Book_Invoice_Id,
      Public_Token,

      invoice: {
        Pre_Book_Invoice_Id,
        Pre_Book_Order_Id,
        Customer_Id,

        Sub_Total: subTotal,

        Discount_Type: discountType,
        Discount: discountValue,
        Actual_Discount_Amount: actualDiscountAmount,

        Amount_After_Manual_Discount:
          amountAfterManualDiscount,

        Service_Charge: actualServiceCharge,
        Service_Charge_Type:
          ["PERCENTAGE", "PERCENT"].includes(serviceChargeType)
            ? "percentage"
            : "amount",

        Tax_Type: invoiceTaxType || null,
        Taxable_Amount: taxableAmount,
        CGST_Amount: cgstAmount,
        SGST_Amount: sgstAmount,
        Tax_Amount: taxAmount,

        Amount: amountBeforeRoundOff,
        Round_Off: roundOff,
        Final_Amount: roundedFinalAmount,

        Advance_Payment: round2(preBookOrder.Advance_Payment),
        Payment_Left: 0,

        Payment_Type: Payment_Type ?? "cash",
        Financial_Year: activeFY,
      },
    });

  } catch (err) {
    if (connection && transactionStarted && !transactionCommitted) {
      await connection.rollback();
    }

    console.error(
      "Error generating pre-book invoice & SMS:",
      err
    );

    next(err);

  } finally {
    if (connection) {
      connection.release();
    }
  }
};


export { generateSms,getPublicInvoiceHtml ,generateSmsForTakeaway,generateSmsForPreBooked};












