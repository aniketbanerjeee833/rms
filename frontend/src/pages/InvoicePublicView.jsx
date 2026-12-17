

// import { useEffect, useState } from "react";
// import { useParams } from "react-router-dom";
// import axios from "axios";

// export default function InvoicePublicView() {
//   const { Invoice_Id } = useParams();

//   const [invoice, setInvoice] = useState(null);
//   const [items, setItems] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");
//   const [orderTypeLabel, setOrderTypeLabel] = useState("");
//   const [tables, setTables] = useState([]);

//   const roundMoney = (value) =>
//     Number(Number(value || 0).toFixed(2));


//   const getTaxBreakdown = (taxType, taxableAmount) => {
//     const type = String(taxType || "NONE")
//       .trim()
//       .toUpperCase();

//     const gstMatch = type.match(
//       /^GST\s*(\d+(?:\.\d+)?)\s*%?$/
//     );

//     if (!gstMatch) return [];

//     const taxRate = Number(gstMatch[1]);

//     if (!Number.isFinite(taxRate) || taxRate <= 0) {
//       return [];
//     }

//     // GST on taxable amount AFTER discounts and charges
//     const totalGST = roundMoney(
//       (Number(taxableAmount || 0) * taxRate) / 100
//     );

//     if (totalGST <= 0) return [];

//     const halfRate = taxRate / 2;

//     const cgst = roundMoney(totalGST / 2);
//     const sgst = roundMoney(totalGST - cgst);

//     return [
//       {
//         label: `CGST (${halfRate}%)`,
//         amount: cgst,
//       },
//       {
//         label: `SGST (${halfRate}%)`,
//         amount: sgst,
//       },
//     ];
//   };



//   /* ================= FETCH INVOICE ================= */

//   useEffect(() => {
//     const fetchInvoice = async () => {
//       try {
//         const res = await axios.get(
//           `http://192.168.1.45:4000/api/staff/order/${Invoice_Id}`
//         );

//         setInvoice(res.data.invoice);
//         setOrderTypeLabel(res.data.orderTypeLabel);
//         setItems(res.data.items || []);
//         setTables(res.data.tables || []);
//       } catch (err) {
//         console.error("Invoice fetch error:", err);
//         setError("Unable to load invoice");
//       } finally {
//         setLoading(false);
//       }
//     };

//     fetchInvoice();
//   }, [Invoice_Id]);

//   if (loading) {
//     return (
//       <div style={{ textAlign: "center", marginTop: "2rem" }}>
//         Loading invoice...
//       </div>
//     );
//   }

//   if (error || !invoice) {
//     return (
//       <div
//         style={{
//           textAlign: "center",
//           color: "red",
//           marginTop: "2rem",
//         }}
//       >
//         {error || "invoice not found"}
//       </div>
//     );
//   }

//   /* ================= DISCOUNT CALCULATION ================= */

//   const getActualDiscountAmount = (invoice, subtotal) => {
//     const subTotal = Number(subtotal || 0);

//     const taxAmount = getTaxBreakdown(
//       invoice?.Tax_Type,
//       subTotal
//     ).reduce((sum, tax) => sum + tax.amount, 0);

//     const amountAfterTax = subTotal + taxAmount;
//     const discountValue = Number(invoice?.Discount || 0);

//     const discountAmount =
//       invoice?.Discount_Type === "percentage"
//         ? (amountAfterTax * discountValue) / 100
//         : discountValue;

//     return Number(
//       Math.min(
//         amountAfterTax,
//         Math.max(0, discountAmount)
//       ).toFixed(2)
//     );
//   };

//   /* ================= INVOICE VALUES ================= */


//   /* ================= INVOICE CALCULATIONS ================= */

//   const subtotal = roundMoney(invoice?.Sub_Total ?? 0);

//   const discountValue = Number(invoice?.Discount || 0);

//   // Manual discount on subtotal, BEFORE GST
//   const manualDiscount = roundMoney(
//     Math.min(
//       subtotal,
//       Math.max(
//         0,
//         invoice?.Discount_Type === "percentage"
//           ? (subtotal * discountValue) / 100
//           : discountValue
//       )
//     )
//   );

//   const amountAfterManualDiscount = roundMoney(
//     subtotal - manualDiscount
//   );

//   // Coupon discount after manual discount, BEFORE GST
//   const couponDiscountValue = Number(
//     invoice?.Coupon_Discount_Value || 0
//   );

//   let couponDiscount = 0;

//   if (invoice?.Coupon_Code || invoice?.Coupon_Id) {
//     const couponType = String(
//       invoice?.Coupon_Discount_Type || ""
//     ).toUpperCase();

//     if (couponType === "PERCENT") {
//       couponDiscount =
//         (amountAfterManualDiscount * couponDiscountValue) / 100;
//     } else if (couponType === "FLAT") {
//       couponDiscount = couponDiscountValue;
//     }
//   }

//   couponDiscount = roundMoney(
//     Math.min(
//       amountAfterManualDiscount,
//       Math.max(0, couponDiscount)
//     )
//   );

//   const amountAfterCoupon = roundMoney(
//     amountAfterManualDiscount - couponDiscount
//   );

//   // Dine-in service charge or takeaway delivery charges
//   const serviceCharge = roundMoney(
//     invoice?.Service_Charge ?? 0
//   );

//   const deliveryCharges = roundMoney(
//     invoice?.Delivery_Charges ?? 0
//   );

//   const isDineIn = orderTypeLabel === "DINE-IN";

//   const additionalCharge = isDineIn
//     ? serviceCharge
//     : deliveryCharges;

//   // Taxable amount = after discounts + applicable charge
//   const taxableAmount = roundMoney(
//     amountAfterCoupon + additionalCharge
//   );

//   // GST calculated AFTER discounts and applicable charges
//   const taxBreakdown = getTaxBreakdown(
//     invoice?.Tax_Type,
//     taxableAmount
//   );

//   const totalGST = roundMoney(
//     taxBreakdown.reduce(
//       (sum, tax) => sum + Number(tax.amount || 0),
//       0
//     )
//   );

//   const hasGST = () =>
//     taxBreakdown.some(
//       (tax) => Number(tax.amount) > 0
//     );

//   // Final amount including GST
//  const finalAmount = roundMoney(
//   taxableAmount + totalGST
// );

//   /* ================= INVOICE HTML ================= */

//   const html = `
// <!DOCTYPE html>
// <html>
//   <head>
//     <title>Invoice - ${Invoice_Id}</title>
//     <meta charset="UTF-8">

//     <style>
//       * {
//         margin: 0;
//         padding: 0;
//         box-sizing: border-box;
//       }

//       body {
//         font-family: 'Courier New', Courier, monospace;
//         font-size: 11px;
//         line-height: 1.3;
//         font-weight: 700;
//         color: #000;
//         width: 58mm;
//         margin: 0 auto;
//         padding: 0;
//       }

//       .invoice {
//         width: 46mm;
//         margin: 0 auto;
//         padding: 1mm;
//       }

//       .header-center {
//         display: flex;
//         flex-direction: column;
//         justify-content: center;
//         align-items: center;
//         text-align: center;
//         margin-bottom: 8px;
//         border-bottom: 1px dashed #000;
//         padding-bottom: 8px;
//       }

//       .header-middle {
//         text-align: center;
//         margin-bottom: 6px;
//         border-bottom: 1px dashed #000;
//         padding-bottom: 6px;
//       }

//       .logo {
//         width: 60px;
//         height: auto;
//         margin-bottom: 4px;
//         padding: 5px;
//         background-color: black;
//       }

//       .brand {
//         font-size: 15px;
//         font-weight: 800;
//         letter-spacing: 1px;
//       }

//       .line {
//         border-top: 1px dashed #000;
//         margin: 6px 0;
//       }

//       .line-solid {
//         border-top: 1px solid #000;
//         margin: 6px 0;
//       }

//       .info-row.date-time {
//         display: flex;
//         justify-content: space-between;
//         font-size: 9px;
//         font-weight: 700;
//         width: 100%;
//       }

//       .info-row.date-time span {
//         white-space: nowrap;
//       }

//       .info-row {
//         display: flex;
//         margin: 2px 0;
//         font-size: 10px;
//       }

//       .info-label {
//         font-weight: 800;
//       }

//       .items-header {
//         display: flex;
//         justify-content: space-between;
//         font-weight: bold;
//         border-bottom: 1px solid #000;
//         padding: 4px 0;
//         font-size: 10px;
//       }

//       .item-row {
//         display: flex;
//         justify-content: space-between;
//         padding: 3px 0;
//         border-bottom: 1px dashed #ddd;
//         font-size: 10px;
//       }

//       .item-name {
//         flex: 1;
//         padding-right: 8px;
//         word-wrap: break-word;
//       }

//       .item-qty {
//         width: 30px;
//         text-align: center;
//       }

//       .item-amount {
//         width: 55px;
//         text-align: right;
//         font-weight: bold;
//       }

//       .summary {
//         margin-top: 8px;
//         font-size: 11px;
//       }

//       .summary-row {
//         display: flex;
//         justify-content: space-between;
//         padding: 3px 0;
//       }

//       .summary-row.total {
//         font-size: 13px;
//         font-weight: bold;
//         border-top: 1px solid #000;
//         border-bottom: 2px solid #000;
//         margin-top: 4px;
//         padding: 5px 0;
//       }

//       .footer {
//         text-align: center;
//         margin-top: 10px;
//         padding-top: 8px;
//         border-top: 1px dashed #000;
//         font-size: 10px;
//       }

//       .footer-title {
//         font-weight: bold;
//         margin-bottom: 4px;
//         font-size: 11px;
//       }

//       @media print {
//         body {
//           width: 58mm;
//           margin: 0;
//           padding: 0;
//         }

//         .invoice {
//           width: 46mm;
//           margin: 0 auto;
//           padding: 1mm;
//         }

//         @page {
//           size: 58mm auto;
//           margin: 0;
//         }
//       }
//     </style>
//   </head>

//   <body>
//     <div class="invoice">

//       <!-- HEADER -->
//       <div class="header-center">
//         <div class="brand" style="font-weight:900;">
//           HELLO GUYS
//         </div>

//         <div>Ph: +91 9903106989</div>

//         <div style="font-size:9px">
//           Address: Shakuntala Park, Kolkata 700061
//         </div>

//         <div style={{ fontSize: "9px" }}>
//   FSSAI No: 12826019000014
// </div>

// ${hasGST() ? `
//   <div style="font-size:9px">
//     GSTIN: 19XXXXXXXXXXXXX
//   </div>
// ` : ""}
//       </div>

//       <!-- CUSTOMER INFO -->
//       ${invoice?.Customer_Name
//       ? `
//             <div class="info-row">
//               <span class="info-label">Customer: </span>
//               <span>${invoice.Customer_Name}</span>
//             </div>
//           `
//       : ""
//     }

//       ${invoice?.Customer_Phone
//       ? `
//             <div class="info-row">
//               <span>
//                 <span class="info-label">Phone:</span>
//                 ${invoice.Customer_Phone}
//               </span>
//             </div>
//           `
//       : ""
//     }

//       <div class="line"></div>

//       <!-- DATE / TIME / INVOICE -->
//       <div class="info-row date-time">
//         <span>
//           <span class="info-label">Date:</span>
//           ${new Date(invoice.Invoice_Date).toLocaleDateString("en-GB")}
//         </span>

//         <span>
//           <span class="info-label">Time:</span>
//           ${new Date(invoice.Invoice_Date).toLocaleTimeString("en-US", {
//       hour: "2-digit",
//       minute: "2-digit",
//       hour12: true
//     })}
//         </span>
//       </div>

//       <div class="info-row">
//         <span>
//           <span class="info-label">Invoice:</span>
//           ${Invoice_Id}
//         </span>
//       </div>

//       <!-- ORDER TYPE / TABLE DETAILS -->

//       ${orderTypeLabel === "DINE-IN"
//       ? `
//             <div class="header-middle">
//               <b>
//                 TABLE: ${Array.isArray(tables) && tables.length > 0
//         ? tables.map((t) => t.Table_Name).join(", ")
//         : "-"
//       }
//               </b>
//             </div>
//           `
//       : `
//             <div style="text-align:center; font-weight:bold; font-size:11px; margin:4px 0;">
//               ${orderTypeLabel}
//             </div>
//           `
//     }

//       <div class="line-solid"></div>

//       <!-- ITEMS HEADER -->
//       <div class="items-header">
//         <div style="width:30px;">No</div>
//         <div class="item-name">ITEM</div>
//         <div class="item-qty">QTY</div>
//         <div class="item-amount">AMOUNT</div>
//       </div>

//       <!-- ITEMS -->
//       ${items
//       ?.map(
//         (it, i) => `
//               <div class="item-row">
//                 <div style="width:30px;">${i + 1}.</div>
//                 <div class="item-name">${it.Item_Name}</div>
//                 <div class="item-qty">${it.Item_Quantity}</div>
//                 <div class="item-amount">
//                   ₹${Number(it.Amount ?? 0).toFixed(2)}
//                 </div>
//               </div>
//             `
//       )
//       .join("") || ""
//     }

//       <div class="line-solid"></div>

//       <!-- SUMMARY -->
      
// <!-- SUMMARY -->
// <div class="summary">

//   <!-- SUBTOTAL -->
//   <div class="summary-row">
//     <span>Subtotal</span>
//     <span>₹${subtotal.toFixed(2)}</span>
//   </div>

//   <!-- MANUAL DISCOUNT -->
//   ${manualDiscount > 0
//       ? `
//       <div class="summary-row">
//         <span>Discount</span>
//         <span>
//           ${invoice?.Discount_Type === "percentage"
//         ? `${Number(invoice.Discount).toFixed(2)}% `
//         : ""
//       }
//           -₹${manualDiscount.toFixed(2)}
//         </span>
//       </div>
//     `
//       : ""
//     }

//   <!-- COUPON DISCOUNT -->
//   ${couponDiscount > 0
//       ? `
//       <div class="summary-row">
//         <span>Coupon Discount</span>
//         <span>
//           ${String(invoice?.Coupon_Discount_Type).toUpperCase() === "PERCENT"
//         ? `${Number(invoice.Coupon_Discount_Value).toFixed(2)}% `
//         : ""
//       }
//           -₹${couponDiscount.toFixed(2)}
//         </span>
//       </div>
//     `
//       : ""
//     }

//   <!-- DINE-IN SERVICE CHARGE -->
//   ${isDineIn && serviceCharge > 0
//       ? `
//       <div class="summary-row">
//         <span>Service Charge</span>
//         <span>₹${serviceCharge.toFixed(2)}</span>
//       </div>
//     `
//       : ""
//     }

//   <!-- TAKEAWAY DELIVERY CHARGES -->
//   ${!isDineIn && deliveryCharges > 0
//       ? `
//       <div class="summary-row">
//         <span>Delivery Charges</span>
//         <span>₹${deliveryCharges.toFixed(2)}</span>
//       </div>
//     `
//       : ""
//     }

//   <!-- TAXABLE AMOUNT -->
//   <div class="summary-row">
//     <span>Taxable Amount</span>
//     <span>₹${taxableAmount.toFixed(2)}</span>
//   </div>

//   <!-- CGST / SGST -->
//   ${taxBreakdown.map(
//       (tax) => `
//       <div class="summary-row">
//         <span>${tax.label}</span>
//         <span>₹${Number(tax.amount).toFixed(2)}</span>
//       </div>
//     `
//     ).join("")}

//   <!-- FINAL TOTAL -->
//   <div class="summary-row total">
//     <span>TOTAL</span>
//     <span>₹${finalAmount.toFixed(2)}</span>
//   </div>

// </div>


//       <!-- FOOTER -->
//       <div class="footer">
//         <div class="footer-title">THANK YOU!</div>
//         <div>Please Visit Again</div>
//       </div>

//     </div>
//   </body>
// </html>
// `;

//   return (
//     <>
//       <div
//         id="invoice-pdf"
//         dangerouslySetInnerHTML={{ __html: html }}
//       />
//     </>
//   );
// }

import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";

export default function InvoicePublicView() {
  const { Invoice_Id } = useParams();

  const [invoice, setInvoice] = useState(null);
  const [items, setItems] = useState([]);
  const [tables, setTables] = useState([]);
  const [orderTypeLabel, setOrderTypeLabel] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const roundMoney = (value) =>
    Number(Number(value || 0).toFixed(2));

  /* ================= FETCH INVOICE ================= */

  useEffect(() => {
    const fetchInvoice = async () => {
      try {
        const res = await axios.get(
          `http://192.168.1.45:4000/api/staff/order/${Invoice_Id}`
        );

        setInvoice(res.data.invoice);
        setOrderTypeLabel(res.data.orderTypeLabel || "");
        setItems(res.data.items || []);
        setTables(res.data.tables || []);
      } catch (err) {
        console.error("Invoice fetch error:", err);
        setError("Unable to load invoice");
      } finally {
        setLoading(false);
      }
    };

    fetchInvoice();
  }, [Invoice_Id]);

  /* ================= LOADING / ERROR ================= */

  if (loading) {
    return (
      <div style={{ textAlign: "center", marginTop: "2rem" }}>
        Loading invoice...
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div
        style={{
          textAlign: "center",
          color: "red",
          marginTop: "2rem",
        }}
      >
        {error || "Invoice not found"}
      </div>
    );
  }

  /* ================= INVOICE VALUES ================= */

  const subtotal = roundMoney(invoice.Sub_Total);

  const manualDiscount = roundMoney(
    invoice.Discount_Amount
  );

  const couponDiscount = roundMoney(
    invoice.Coupon_Discount_Amount
  );

  const deliveryCharges = roundMoney(
    invoice.Delivery_Charges
  );

  const serviceCharge = roundMoney(
    invoice.Service_Charge
  );

  const taxableAmount = roundMoney(
    invoice.Taxable_Amount
  );

  const cgstAmount = roundMoney(
    invoice.CGST_Amount
  );

  const sgstAmount = roundMoney(
    invoice.SGST_Amount
  );

  const taxAmount = roundMoney(
    invoice.Tax_Amount
  );

  // Amount before round-off
  const amountBeforeRoundOff = roundMoney(
    invoice.Amount
  );

  const roundOff =
    invoice.Round_Off != null
      ? roundMoney(invoice.Round_Off)
      : 0;

  // Final payable amount
  const grandTotal = roundMoney(
    invoice.Final_Amount ?? invoice.Total ?? invoice.Amount
  );

  const showGST = taxAmount > 0;

  const isDineIn = orderTypeLabel === "DINE-IN";

  const isTakeaway = orderTypeLabel === "TAKEAWAY";

  const invoiceNumber =
    invoice.Invoice_Number || invoice.Invoice_Id || Invoice_Id;

  /* ================= DATE / TIME ================= */

  const invoiceDate = invoice.Invoice_Date
    ? new Date(invoice.Invoice_Date)
    : new Date();

  const formattedDate = invoiceDate.toLocaleDateString("en-GB");

  const formattedTime = invoiceDate.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  /* ================= INVOICE HTML ================= */

  const html = `
    <style>
      
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}
body {
      font-family: 'Courier New', Courier, monospace;
      font-size: 11px;
      line-height: 1.3;
      font-weight: 700;
      color: #000;
      // width: 58mm;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    .invoice {
      width: 46mm;
      margin: 0 auto;
      padding: 1mm;
    }
// .invoice {
//   font-family: 'Courier New', Courier, monospace;
//   font-size: 11px;
//   line-height: 1.3;
//   font-weight: 700;
//   color: #000;
//   width: 46mm;
//   margin: 0 auto;
//   padding: 1mm;
//   background: #fff;
// }

.header-center,
.header-middle {
  text-align: center;
  margin-bottom: 6px;
  border-bottom: 1px dashed #000;
  padding-bottom: 6px;
}

.brand {
  font-size: 15px;
  font-weight: 800;
  letter-spacing: 1px;
}

.line {
  border-top: 1px dashed #000;
  margin: 5px 0;
}

.line-solid {
  border-top: 1px solid #000;
  margin: 5px 0;
}

.info-row {
  display: flex;
  justify-content: flex-start;
  margin: 2px 0;
  font-size: 10px;
  gap: 3px;
}

.info-row.date-time {
  display: flex;
  justify-content: space-between;
  font-size: 9px;
  font-weight: 700;
  width: 100%;
}

.info-row.date-time span {
  white-space: nowrap;
}

.info-label {
  font-weight: 800;
  flex-shrink: 0;
}

.items-header,
.item-row {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  width: 100%;
}

.items-header {
  border-bottom: 1px solid #000;
  padding-bottom: 3px;
  font-weight: 800;
}

.item-row {
  border-bottom: 1px dashed #ccc;
  padding: 2px 0;
}

.col-no {
  width: 5mm;
  flex-shrink: 0;
}

.item-name {
  flex: 1;
  padding-right: 1mm;
  word-break: break-word;
}

.item-qty {
  width: 5mm;
  text-align: center;
  flex-shrink: 0;
}

.item-amount {
  width: 8mm;
  text-align: right;
  flex-shrink: 0;
}

.summary {
  margin-top: 6px;
  font-size: 11px;
  width: 100%;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  margin: 2px 0;
  gap: 2px;
}

.summary-row span:last-child {
  text-align: right;
  white-space: nowrap;
}

.summary-row.total {
  font-size: 13px;
  font-weight: 900;
  border-top: 1px solid #000;
  border-bottom: 2px solid #000;
  padding: 4px 0;
  margin-top: 4px;
}

.footer {
  text-align: center;
  margin-top: 8px;
  padding-top: 6px;
  border-top: 1px dashed #000;
  font-size: 10px;
  font-weight: 700;
}

@media print {
  .invoice {
    width: 46mm;
    margin: 0 auto;
    padding: 1mm;
  }
}

    </style>

    <div class="invoice">

      <!-- HEADER -->
      <div class="header-center">

        <div class="brand" style="font-weight:900;">
          HELLO GUYS
        </div>

        <div>Ph: +91 9903106989</div>

        <div style="font-size:9px">
          Address: Shakuntala Park, Kolkata 700061
        </div>

        <div style="font-size:9px">
          FSSAI No: 12826019000014
        </div>

        ${
          showGST
            ? `
              <div style="font-size:9px">
                GSTIN: 19XXXXXXXXXXXXX
              </div>
            `
            : ""
        }

      </div>

      <!-- CUSTOMER DETAILS -->

      ${
        invoice.Customer_Name
          ? `
            <div class="info-row">
              <span class="info-label">Customer:&nbsp;</span>
              <span>${invoice.Customer_Name}</span>
            </div>
          `
          : ""
      }

      ${
        invoice.Customer_Phone
          ? `
            <div class="info-row">
              <span class="info-label">Phone:&nbsp;</span>
              <span>${invoice.Customer_Phone}</span>
            </div>
          `
          : ""
      }

      <div class="line"></div>

      <!-- ORDER TYPE -->

      ${
        isDineIn
          ? `
            <div class="header-middle">
              <b>
                TABLE:
                ${
                  tables.length > 0
                    ? tables.map((table) => table.Table_Name).join(", ")
                    : "-"
                }
              </b>
            </div>
          `
          : `
            <div class="header-middle">
              <b>${orderTypeLabel}</b>
            </div>
          `
      }

      <!-- DATE / TIME -->

      <div class="info-row date-time">
        <span>
          <b>Date:</b> ${formattedDate}
        </span>

        <span>
          <b>Time:</b> ${formattedTime}
        </span>
      </div>

      <div class="info-row">
        <span>
          <b>Invoice:</b> ${invoiceNumber}
        </span>
      </div>

      <div class="line-solid"></div>

      <!-- ITEMS HEADER -->

      <div class="items-header">
        <div class="col-no">No</div>
        <div class="item-name">ITEM</div>
        <div class="item-qty">QTY</div>
        <div class="item-amount">AMT</div>
      </div>

      <!-- ITEMS -->

      ${
        items
          .map(
            (item, index) => `
              <div class="item-row">
                <div class="col-no">${index + 1}</div>

                <div class="item-name">
                  ${item.Item_Name || ""}
                </div>

                <div class="item-qty">
                  ${item.Item_Quantity || 0}
                </div>

                <div class="item-amount">
                  ₹${Number(item.Amount ?? 0).toFixed(2)}
                </div>
              </div>
            `
          )
          .join("")
      }

      <div class="line-solid"></div>

      <!-- BILL SUMMARY -->

      <div class="summary">

        <!-- SUBTOTAL -->

        <div class="summary-row">
          <span>Subtotal</span>
          <span>₹${subtotal.toFixed(2)}</span>
        </div>

        <!-- MANUAL DISCOUNT -->

        ${
          manualDiscount > 0
            ? `
              <div class="summary-row">
                <span>Discount</span>

                <span>
                  ${
                    String(invoice.Discount_Type).toLowerCase() === "percentage"
                      ? `${Number(invoice.Discount).toFixed(2)}% `
                      : ""
                  }
                  ₹${manualDiscount.toFixed(2)}
                </span>
              </div>
            `
            : ""
        }

        <!-- COUPON DISCOUNT -->

        ${
          couponDiscount > 0
            ? `
              <div class="summary-row">
                <span>Coupon Discount</span>

                <span>
                  ${
                    String(invoice.Coupon_Discount_Type).toUpperCase() === "PERCENT"
                      ? `${Number(invoice.Coupon_Discount_Value).toFixed(2)}% `
                      : ""
                  }
                  ₹${couponDiscount.toFixed(2)}
                </span>
              </div>
            `
            : ""
        }

        <!-- SERVICE CHARGE -->

        ${
          isDineIn && serviceCharge > 0
            ? `
              <div class="summary-row">
                <span>Service Charge</span>
                <span>₹${serviceCharge.toFixed(2)}</span>
              </div>
            `
            : ""
        }

        <!-- DELIVERY CHARGES -->

        ${
          isTakeaway && deliveryCharges > 0
            ? `
              <div class="summary-row">
                <span>Delivery Charges</span>
                <span>₹${deliveryCharges.toFixed(2)}</span>
              </div>
            `
            : ""
        }

        <!-- GST BREAKDOWN -->

        ${
          showGST
            ? `
              <div class="summary-row">
                <span>Taxable Amount</span>
                <span>₹${taxableAmount.toFixed(2)}</span>
              </div>

              <div class="summary-row">
                <span>CGST (2.5%)</span>
                <span>₹${cgstAmount.toFixed(2)}</span>
              </div>

              <div class="summary-row">
                <span>SGST (2.5%)</span>
                <span>₹${sgstAmount.toFixed(2)}</span>
              </div>
            `
            : ""
        }

        <!-- TOTAL BEFORE ROUND OFF -->

        <div class="summary-row">
          <span>TOTAL</span>
          <span>₹${amountBeforeRoundOff.toFixed(2)}</span>
        </div>

        <!-- ROUND OFF -->

        ${
          invoice.Round_Off != null
            ? `
              <div class="summary-row">
                <span>Round Off</span>

                <span>
                  ${roundOff < 0 ? "-" : ""}₹${Math.abs(roundOff).toFixed(2)}
                </span>
              </div>
            `
            : ""
        }

        <!-- GRAND TOTAL -->

        <div class="summary-row total">
          <span>GRAND TOTAL</span>
          <span>₹${grandTotal.toFixed(2)}</span>
        </div>

      </div>

      <!-- FOOTER -->

      <div class="footer">
        <b>THANK YOU!</b><br>
        Please Visit Again
      </div>

    </div>
  `;


  /* ================= UI ================= */

  return (
    <div
      style={{
        background: "#f3f4f6",
        minHeight: "100vh",
        padding: "20px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          marginBottom: "20px",
        }}
      >
       
      </div>

      {/* INVOICE PREVIEW */}

      <div
        style={{
          width: "58mm",
          minHeight: "100px",
          margin: "0 auto",
          background: "#fff",
          padding: "0",
          boxShadow: "0 2px 10px rgba(0,0,0,0.15)",
        }}
      >
        <div dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </div>
  );
}
