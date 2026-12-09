
// //  `http://192.168.1.45:4000/api/staff/order/${Invoice_Id}`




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

//   const getTaxBreakdown = (taxType, subtotal) => {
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

//     // Calculate GST on full subtotal, same as backend
//     const totalGST = roundMoney(
//       (Number(subtotal || 0) * taxRate) / 100
//     );

//     if (totalGST <= 0) return [];

//     const halfRate = taxRate / 2;

//     // Split rounded GST, ensuring both values add up exactly
//     const cgst = roundMoney(totalGST / 2);
//     const sgst = roundMoney(totalGST - cgst);

//     return [
//       {
//         label: `CGST (${halfRate}%)`,
//         amount: cgst
//       },
//       {
//         label: `SGST (${halfRate}%)`,
//         amount: sgst
//       }
//     ];
//   };
//   // const{data:invoiceNumberData}=useNextInvoiceNumberQuery();
//   useEffect(() => {
//     const fetchInvoice = async () => {
//       try {
//        const res = await axios.get(
//   `http://192.168.1.45:4000/api/staff/order/${Invoice_Id}`
// );
//         // EXPECTED BACKEND RESPONSE:
//         // { invoice: {...}, items: [...] }

//         setInvoice(res.data.invoice);
//         setOrderTypeLabel(res.data.orderTypeLabel);
//         setItems(res.data.items);
//         setTables(res.data.tables);
//       } catch (err) {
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
//   // const getCurrentDate = () =>
//   //   invoice?.Invoice_Date.toLocaleDateString("en-GB");

//   // const getCurrentTime = () =>
//   //   invoice?.Invoice_Date?.toLocaleTimeString("en-US", {
//   //     hour: "2-digit",
//   //     minute: "2-digit",
//   //     hour12: true,
//   //   });

//   if (error || !invoice) {
//     return (
//       <div style={{ textAlign: "center", color: "red", marginTop: "2rem" }}>
//         {error || "invoice not found"}
//       </div>
//     );
//   }

//  const getActualDiscountAmount = (invoice, subtotal) => {
//   const subTotal = Number(subtotal || 0);

//   const taxAmount = getTaxBreakdown(
//     invoice?.Tax_Type,
//     subTotal
//   ).reduce((sum, tax) => sum + tax.amount, 0);

//   const amountAfterTax = subTotal + taxAmount;
//   const discountValue = Number(invoice?.Discount || 0);

//   const discountAmount =
//     invoice?.Discount_Type === "percentage"
//       ? (amountAfterTax * discountValue) / 100
//       : discountValue;

//   return Number(
//     Math.min(amountAfterTax, Math.max(0, discountAmount)).toFixed(2)
//   );
// };
//   const subtotal = Number(invoice?.Sub_Total ?? 0);

//   const taxBreakdown = getTaxBreakdown(
//     invoice?.Tax_Type,
//     subtotal
//   );

//   const deliveryCharges = Number(invoice?.Delivery_Charges ?? 0);

//   const manualDiscount = getActualDiscountAmount(
//     invoice,
//     subtotal
//   );

//   const couponDiscount = Number(
//     invoice?.Coupon_Discount_Amount ?? 0
//   );

//   const finalAmount = Number(
//     invoice?.Final_Amount ?? invoice?.Total ?? 0
//   );
//   const html = `
// <!DOCTYPE html>
// <html>
//   <head>
//     <title>Invoice - ${Invoice_Id}</title>
//     <meta charset="UTF-8">

//     <style>
//      * {
//   margin: 0;
//   padding: 0;
//   box-sizing: border-box;
// }

// body {
//   font-family: 'Courier New', Courier, monospace;
//   font-size: 11px;
//   line-height: 1.3;
//   font-weight: 700;
//   color: #000;
//   width: 58mm;
//   margin: 0 auto;
//   padding: 0;
// }

// .invoice {
//   width: 46mm;
//   margin: 0 auto;
//   padding: 1mm;
// }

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

//      @media print {
//   body {
//     width: 58mm;
//     margin: 0;
//     padding: 0;
//   }

//   .invoice {
//     width: 46mm;
//     margin: 0 auto;
//     padding: 1mm;
//   }

//   @page {
//     size: 58mm auto;
//     margin: 0;
//   }
// }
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

//         <div style="font-size:9px">
//           FSSAI No: 12826019000014
//         </div>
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

//       ${orderTypeLabel === "TAKEAWAY"
//       ? `
//             <div style="text-align:center; font-weight:bold; font-size:11px; margin:4px 0;">
//               ${orderTypeLabel}
//             </div>
//           `
//       : `
//             <div class="header-middle">
//               <b>
//                 TABLE: ${Array.isArray(tables) && tables.length > 0
//         ? tables.map((t) => t.Table_Name).join(", ")
//         : "-"
//       }
//               </b>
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

// <div class="summary">

//   <div class="summary-row">
//     <span>Subtotal</span>
//     <span>₹${subtotal.toFixed(2)}</span>
//   </div>

//   ${taxBreakdown.map(
//       (tax) => `
//         <div class="summary-row">
//           <span>${tax.label}</span>
//           <span>₹${Number(tax.amount).toFixed(2)}</span>
//         </div>
//       `
//     ).join("")
//     }

//   ${manualDiscount > 0
//       ? `
//         <div class="summary-row">
//           <span>Discount</span>
//           <span>
//             ${invoice?.Discount_Type === "percentage"
//         ? `${Number(invoice.Discount).toFixed(2)}%`
//         : ""
//       }
//             ₹${manualDiscount.toFixed(2)}
//           </span>
//         </div>
//       `
//       : ""
//     }

//   ${invoice?.Coupon_Code && couponDiscount > 0
//       ? `
//         <div class="summary-row">
//           <span>Coupon Discount</span>
//           <span>
//             ${String(invoice.Coupon_Discount_Type).toUpperCase() === "PERCENT"
//         ? `${invoice.Coupon_Discount_Value}%`
//         : ""
//       }
//             ₹${couponDiscount.toFixed(2)}
//           </span>
//         </div>
//       `
//       : ""
//     }

//   ${deliveryCharges > 0
//       ? `
//         <div class="summary-row">
//           <span>Delivery Charges</span>
//           <span>₹${deliveryCharges.toFixed(2)}</span>
//         </div>
//       `
//       : ""
//     }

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
//       {/* 🔴 Download Button */}

//       <div id="invoice-pdf" dangerouslySetInnerHTML={{ __html: html }} />

//       {/* 🔹 Styles */}
//       {/* <style>{`
//       .download-invoice-btn {
//         position: fixed;
//         top: 12px;
//         right: 12px;
//         z-index: 9999;
//         background-color: red;
//         color: white;
//         padding: 10px 14px;
//         border-radius: 4px;
//         font-size: 14px;
//         font-weight: bold;
//         border: none;
//         cursor: pointer;
//       }

//       @media (max-width: 768px) {
//         .download-invoice-btn {
//           top: auto;
//           bottom: 0;
//           left: 0;
//           right: 0;
//           width: 100%;
//           border-radius: 0;
//           padding: 14px;
//           font-size: 16px;
//         }
//       }

//       @media print {
//         .download-invoice-btn {
//           display: none !important;
//         }
//       }
//     `}</style> */}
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [orderTypeLabel, setOrderTypeLabel] = useState("");
  const [tables, setTables] = useState([]);

  const roundMoney = (value) =>
    Number(Number(value || 0).toFixed(2));

  const getTaxBreakdown = (taxType, subtotal) => {
    const type = String(taxType || "NONE")
      .trim()
      .toUpperCase();

    const gstMatch = type.match(
      /^GST\s*(\d+(?:\.\d+)?)\s*%?$/
    );

    if (!gstMatch) return [];

    const taxRate = Number(gstMatch[1]);

    if (!Number.isFinite(taxRate) || taxRate <= 0) {
      return [];
    }

    // Calculate GST on full subtotal, same as backend
    const totalGST = roundMoney(
      (Number(subtotal || 0) * taxRate) / 100
    );

    if (totalGST <= 0) return [];

    const halfRate = taxRate / 2;

    // Split rounded GST, ensuring both values add up exactly
    const cgst = roundMoney(totalGST / 2);
    const sgst = roundMoney(totalGST - cgst);

    return [
      {
        label: `CGST (${halfRate}%)`,
        amount: cgst,
      },
      {
        label: `SGST (${halfRate}%)`,
        amount: sgst,
      },
    ];
  };

  /* ================= FETCH INVOICE ================= */

  useEffect(() => {
    const fetchInvoice = async () => {
      try {
        const res = await axios.get(
          `http://192.168.1.45:4000/api/staff/order/${Invoice_Id}`
        );

        setInvoice(res.data.invoice);
        setOrderTypeLabel(res.data.orderTypeLabel);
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
        {error || "invoice not found"}
      </div>
    );
  }

  /* ================= DISCOUNT CALCULATION ================= */

  const getActualDiscountAmount = (invoice, subtotal) => {
    const subTotal = Number(subtotal || 0);

    const taxAmount = getTaxBreakdown(
      invoice?.Tax_Type,
      subTotal
    ).reduce((sum, tax) => sum + tax.amount, 0);

    const amountAfterTax = subTotal + taxAmount;
    const discountValue = Number(invoice?.Discount || 0);

    const discountAmount =
      invoice?.Discount_Type === "percentage"
        ? (amountAfterTax * discountValue) / 100
        : discountValue;

    return Number(
      Math.min(
        amountAfterTax,
        Math.max(0, discountAmount)
      ).toFixed(2)
    );
  };

  /* ================= INVOICE VALUES ================= */

  const subtotal = Number(invoice?.Sub_Total ?? 0);

  const taxBreakdown = getTaxBreakdown(
    invoice?.Tax_Type,
    subtotal
  );

  // Service charge
  const serviceCharge = Number(
    invoice?.Service_Charge ?? 0
  );

  // Delivery charges
  const deliveryCharges = Number(
    invoice?.Delivery_Charges ?? 0
  );

  const manualDiscount = getActualDiscountAmount(
    invoice,
    subtotal
  );

  const couponDiscount = Number(
    invoice?.Coupon_Discount_Amount ?? 0
  );

  const finalAmount = Number(
    invoice?.Final_Amount ?? invoice?.Total ?? 0
  );

  /* ================= INVOICE HTML ================= */

  const html = `
<!DOCTYPE html>
<html>
  <head>
    <title>Invoice - ${Invoice_Id}</title>
    <meta charset="UTF-8">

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
        width: 58mm;
        margin: 0 auto;
        padding: 0;
      }

      .invoice {
        width: 46mm;
        margin: 0 auto;
        padding: 1mm;
      }

      .header-center {
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        text-align: center;
        margin-bottom: 8px;
        border-bottom: 1px dashed #000;
        padding-bottom: 8px;
      }

      .header-middle {
        text-align: center;
        margin-bottom: 6px;
        border-bottom: 1px dashed #000;
        padding-bottom: 6px;
      }

      .logo {
        width: 60px;
        height: auto;
        margin-bottom: 4px;
        padding: 5px;
        background-color: black;
      }

      .brand {
        font-size: 15px;
        font-weight: 800;
        letter-spacing: 1px;
      }

      .line {
        border-top: 1px dashed #000;
        margin: 6px 0;
      }

      .line-solid {
        border-top: 1px solid #000;
        margin: 6px 0;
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

      .info-row {
        display: flex;
        margin: 2px 0;
        font-size: 10px;
      }

      .info-label {
        font-weight: 800;
      }

      .items-header {
        display: flex;
        justify-content: space-between;
        font-weight: bold;
        border-bottom: 1px solid #000;
        padding: 4px 0;
        font-size: 10px;
      }

      .item-row {
        display: flex;
        justify-content: space-between;
        padding: 3px 0;
        border-bottom: 1px dashed #ddd;
        font-size: 10px;
      }

      .item-name {
        flex: 1;
        padding-right: 8px;
        word-wrap: break-word;
      }

      .item-qty {
        width: 30px;
        text-align: center;
      }

      .item-amount {
        width: 55px;
        text-align: right;
        font-weight: bold;
      }

      .summary {
        margin-top: 8px;
        font-size: 11px;
      }

      .summary-row {
        display: flex;
        justify-content: space-between;
        padding: 3px 0;
      }

      .summary-row.total {
        font-size: 13px;
        font-weight: bold;
        border-top: 1px solid #000;
        border-bottom: 2px solid #000;
        margin-top: 4px;
        padding: 5px 0;
      }

      .footer {
        text-align: center;
        margin-top: 10px;
        padding-top: 8px;
        border-top: 1px dashed #000;
        font-size: 10px;
      }

      .footer-title {
        font-weight: bold;
        margin-bottom: 4px;
        font-size: 11px;
      }

      @media print {
        body {
          width: 58mm;
          margin: 0;
          padding: 0;
        }

        .invoice {
          width: 46mm;
          margin: 0 auto;
          padding: 1mm;
        }

        @page {
          size: 58mm auto;
          margin: 0;
        }
      }
    </style>
  </head>

  <body>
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
      </div>

      <!-- CUSTOMER INFO -->
      ${
        invoice?.Customer_Name
          ? `
            <div class="info-row">
              <span class="info-label">Customer: </span>
              <span>${invoice.Customer_Name}</span>
            </div>
          `
          : ""
      }

      ${
        invoice?.Customer_Phone
          ? `
            <div class="info-row">
              <span>
                <span class="info-label">Phone:</span>
                ${invoice.Customer_Phone}
              </span>
            </div>
          `
          : ""
      }

      <div class="line"></div>

      <!-- DATE / TIME / INVOICE -->
      <div class="info-row date-time">
        <span>
          <span class="info-label">Date:</span>
          ${new Date(invoice.Invoice_Date).toLocaleDateString("en-GB")}
        </span>

        <span>
          <span class="info-label">Time:</span>
          ${new Date(invoice.Invoice_Date).toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
          })}
        </span>
      </div>

      <div class="info-row">
        <span>
          <span class="info-label">Invoice:</span>
          ${Invoice_Id}
        </span>
      </div>

      <!-- ORDER TYPE / TABLE DETAILS -->

      ${
        orderTypeLabel === "DINE-IN"
          ? `
            <div class="header-middle">
              <b>
                TABLE: ${
                  Array.isArray(tables) && tables.length > 0
                    ? tables.map((t) => t.Table_Name).join(", ")
                    : "-"
                }
              </b>
            </div>
          `
          : `
            <div style="text-align:center; font-weight:bold; font-size:11px; margin:4px 0;">
              ${orderTypeLabel}
            </div>
          `
      }

      <div class="line-solid"></div>

      <!-- ITEMS HEADER -->
      <div class="items-header">
        <div style="width:30px;">No</div>
        <div class="item-name">ITEM</div>
        <div class="item-qty">QTY</div>
        <div class="item-amount">AMOUNT</div>
      </div>

      <!-- ITEMS -->
      ${
        items
          ?.map(
            (it, i) => `
              <div class="item-row">
                <div style="width:30px;">${i + 1}.</div>
                <div class="item-name">${it.Item_Name}</div>
                <div class="item-qty">${it.Item_Quantity}</div>
                <div class="item-amount">
                  ₹${Number(it.Amount ?? 0).toFixed(2)}
                </div>
              </div>
            `
          )
          .join("") || ""
      }

      <div class="line-solid"></div>

      <!-- SUMMARY -->
      <div class="summary">

        <div class="summary-row">
          <span>Subtotal</span>
          <span>₹${subtotal.toFixed(2)}</span>
        </div>

        ${taxBreakdown
          .map(
            (tax) => `
              <div class="summary-row">
                <span>${tax.label}</span>
                <span>₹${Number(tax.amount).toFixed(2)}</span>
              </div>
            `
          )
          .join("")}

        ${
          manualDiscount > 0
            ? `
              <div class="summary-row">
                <span>Discount</span>
                <span>
                  ${
                    invoice?.Discount_Type === "percentage"
                      ? `${Number(invoice.Discount).toFixed(2)}%`
                      : ""
                  }
                  ₹${manualDiscount.toFixed(2)}
                </span>
              </div>
            `
            : ""
        }

        ${
          invoice?.Coupon_Code && couponDiscount > 0
            ? `
              <div class="summary-row">
                <span>Coupon Discount</span>
                <span>
                  ${
                    String(invoice.Coupon_Discount_Type).toUpperCase() === "PERCENT"
                      ? `${invoice.Coupon_Discount_Value}%`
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
          serviceCharge > 0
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
          deliveryCharges > 0
            ? `
              <div class="summary-row">
                <span>Delivery Charges</span>
                <span>₹${deliveryCharges.toFixed(2)}</span>
              </div>
            `
            : ""
        }

        <div class="summary-row total">
          <span>TOTAL</span>
          <span>₹${finalAmount.toFixed(2)}</span>
        </div>

      </div>

      <!-- FOOTER -->
      <div class="footer">
        <div class="footer-title">THANK YOU!</div>
        <div>Please Visit Again</div>
      </div>

    </div>
  </body>
</html>
`;

  return (
    <>
      <div
        id="invoice-pdf"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </>
  );
}
