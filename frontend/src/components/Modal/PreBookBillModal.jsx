import { useEffect, useRef, useState } from "react";
import {
  useConfirmPreOrderBillPaidAndInvoiceGeneratedMutation, useGenerateSmsForPreBookedMutation,
  useGetAllCustomersQuery, useNextInvoiceNumberQuery
} from "../../redux/api/Staff/orderApi";
import { toast } from "react-toastify";


import { useNavigate } from "react-router-dom";

import { useForm } from "react-hook-form";
import { useGetActiveTaxTypeQuery } from "../../redux/api/itemApi";




export default function PreBookBillModal({ onClose, orderDetails, Pre_Book_Order_Id, selectedTables }) {
  console.log(orderDetails,"orderDetails",Pre_Book_Order_Id);
  // const [activeTab, setActiveTab] = useState("Order Details");  
  const { data: customers } = useGetAllCustomersQuery();
  //console.log(customers,"customers");
  const [customerSearch, setCustomerSearch] = useState("");

  const [customerDropdownOpen, setCustomerDropdownOpen] = useState(false);
  // const[customerModal,setShowCustomerModal]=useState(false);
  //const[addParty, { isLoading }] = useAddPartyMutation();
  const [isExistingCustomer, setIsExistingCustomer] = useState(false);
  const { data: invoiceNumberData } = useNextInvoiceNumberQuery();

  // const[customerDetails,setCustomerDetails]=useState({})
  //console.log(invoiceNumberData, "invoiceNumberData");
  const [invoiceNumber, setInvoiceNumber] = useState("")

  const [confirmPreOrderBillAndInvoiceGenerated, { isLoading: isConfirmingPreOrderBillAndInvoiceGeneratedLoading }] = useConfirmPreOrderBillPaidAndInvoiceGeneratedMutation();


  //const dispatch=useDispatch();
  const navigate = useNavigate();
  const [generateSmsForPreBooked, { isLoading: isGenerateSmsForPreBookedLoading }] = useGenerateSmsForPreBookedMutation();
  const dropdownRef = useRef(null);
  const inputRef = useRef(null);
  const {


    setValue,

    watch,

    formState: { errors },
  } = useForm({


  });
  const [invoiceDetails, setInvoiceDetails] = useState({
    Sub_Total: orderDetails?.Sub_Total ?? "0.00",
    Amount: orderDetails?.Amount ?? "0.00",
    // Tax_Amount: orderDetails?.order?.Tax_Amount || "0.00",
    // Tax_Type: orderDetails?.order?.Tax_Type || "None",

    // New fields (empty initially)
    Customer_Name: orderDetails?.Customer_Name,
    Customer_Phone: orderDetails?.Customer_Phone,
    Service_Charge: "0.00",
    Discount: "0.00",
    Discount_Type: "percentage",
    Final_Amount: "0.00",
    Advance_Payment: orderDetails?.Advance_Payment,
    Payment_Left: orderDetails?.Payment_Left,
    Payment_Type: "cash", // default
  });

  const { data: taxResponse, isLoading: isTaxLoading } =
    useGetActiveTaxTypeQuery();

  const activeTaxType = taxResponse?.data?.tax_type || "NONE";

  useEffect(() => {
    if (!isTaxLoading) {
      setInvoiceDetails((prev) => ({
        ...prev,
        Tax_Type: activeTaxType,
      }));
    }
  }, [activeTaxType, isTaxLoading]);
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target) &&
        inputRef.current &&
        !inputRef.current.contains(e.target)
      ) {
        setCustomerDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);


  // const calculateGrandTotal = () => {
  //   const subtotal = parseFloat(invoiceDetails?.Sub_Total);
  // //   const tax = parseFloat(invoiceDetails?.Tax_Amount);
  //   const service = parseFloat(invoiceDetails?.Service_Charge || 0);
  //   let discount = parseFloat(invoiceDetails?.Discount || 0);

  //   if (invoiceDetails.Discount_Type === "percentage") {
  //     discount = (subtotal * discount) / 100;
  //   }

  //   const finalAmount = subtotal + service - discount;
  //   invoiceDetails.Final_Amount = finalAmount.toFixed(2);

  //   return (subtotal +  service - discount).toFixed(2);
  // };


  const roundMoney = (value) =>
    Number(Number(value || 0).toFixed(2));
  const getTaxBreakdown = (taxableAmount, taxType) => {
    const amount = Number(taxableAmount || 0);
    const type = String(taxType || "NONE").trim().toUpperCase();

    if (type === "NONE" || amount <= 0) return [];

    const gstMatch = type.match(/^GST\s*(\d+(?:\.\d+)?)\s*%?$/);


    if (gstMatch) {
      const taxRate = Number(gstMatch[1]);
      const halfRate = taxRate / 2;

      const cgst = roundMoney((amount * halfRate) / 100);
      const sgst = roundMoney((amount * halfRate) / 100);

      return [
        { label: `CGST (${halfRate}%)`, amount: cgst },
        { label: `SGST (${halfRate}%)`, amount: sgst },
      ];
    }



    return [];
  };

  const calculatePreBookTotals = ({
    subTotal,
    discountType,
    discountValue,
    serviceCharge,
    serviceChargeType,
    taxType,
  }) => {
    // 1. Manual discount
    let manualDiscount =
      discountType === "percentage"
        ? (subTotal * discountValue) / 100
        : discountValue;

    manualDiscount = roundMoney(
      Math.min(subTotal, Math.max(0, manualDiscount))
    );

    // 2. Amount after discount
    const amountAfterDiscount = roundMoney(
      subTotal - manualDiscount
    );

    // 3. Service charge after discount
    const serviceAmount = roundMoney(
      serviceChargeType === "percentage"
        ? (amountAfterDiscount * serviceCharge) / 100
        : serviceCharge
    );

    // 4. Taxable amount
    const taxableAmount = roundMoney(
      Math.max(0, amountAfterDiscount + serviceAmount)
    );

    // 5. GST calculation
    const taxBreakdown = getTaxBreakdown(
      taxableAmount,
      taxType
    );

    const cgstAmount = roundMoney(
      taxBreakdown.find((tax) =>
        tax.label.startsWith("CGST")
      )?.amount || 0
    );

    const sgstAmount = roundMoney(
      taxBreakdown.find((tax) =>
        tax.label.startsWith("SGST")
      )?.amount || 0
    );

    const igstAmount = roundMoney(
      taxBreakdown.find((tax) =>
        tax.label.startsWith("IGST")
      )?.amount || 0
    );

    const taxAmount = roundMoney(
      cgstAmount + sgstAmount + igstAmount
    );

    // 6. Amount before round-off
    const amount = roundMoney(
      taxableAmount + taxAmount
    );

    // 7. Round off to nearest rupee
    const finalAmount = Math.round(amount);

    const roundOff = roundMoney(
      finalAmount - amount
    );

    return {
      subTotal,
      manualDiscount,
      amountAfterDiscount,
      serviceAmount,
      taxableAmount,
      cgstAmount,
      sgstAmount,
      igstAmount,
      taxAmount,
      taxBreakdown,
      amount,
      roundOff,
      finalAmount,
    };
  };

  const getPreBookTotals = () =>
    calculatePreBookTotals({
      subTotal: Number(invoiceDetails?.Sub_Total || 0),
      discountType: invoiceDetails?.Discount_Type || "percentage",
      discountValue: Number(invoiceDetails?.Discount || 0),
      serviceCharge: Number(invoiceDetails?.Service_Charge || 0),
      serviceChargeType:
        invoiceDetails?.Service_Charge_Type || "amount",
      taxType: invoiceDetails?.Tax_Type,
    });

  // const currentCalculation = getPreBookTotals();

  // const currentAdvance = Number(
  //   invoiceDetails?.Advance_Payment || 0
  // );

  // const currentPaymentLeft = roundMoney(
  //   currentCalculation.finalAmount - currentAdvance
  // );
  const currentCalculation = getPreBookTotals();

  const currentAdvance = Number(
    invoiceDetails?.Advance_Payment || 0
  );

  const currentPaymentLeft = roundMoney(
    currentCalculation.finalAmount - currentAdvance
  );

  // const calculateGrandTotal = () =>
  //   getPreBookTotals().finalAmount.toFixed(2);


  // const hasGST = (invoice) => {
  //   const taxBreakdown = getTaxBreakdown(
  //     invoice?.Sub_Total,
  //     invoice?.Tax_Type
  //   );

  //   return (
  //     Number(invoice?.Sub_Total || 0) > 0 &&
  //     taxBreakdown.some((tax) => Number(tax.amount) > 0)
  //   );
  // };

  // const getInvoiceCalculation = () => {
  //   const subtotal = Number(invoiceDetails?.Sub_Total || 0);

  //   // 1. GST
  //   const taxBreakdown = getTaxBreakdown(
  //     subtotal,
  //     invoiceDetails?.Tax_Type
  //   );

  //   const taxAmount = roundMoney(
  //     taxBreakdown.reduce((sum, tax) => sum + tax.amount, 0)
  //   );

  //   const amountAfterTax = roundMoney(subtotal + taxAmount);

  //   // 2. Discount after GST
  //   const discountValue = Number(invoiceDetails?.Discount || 0);

  //   const discountAmount = roundMoney(
  //     invoiceDetails?.Discount_Type === "percentage"
  //       ? (amountAfterTax * discountValue) / 100
  //       : discountValue
  //   );

  //   const actualDiscount = roundMoney(
  //     Math.min(amountAfterTax, Math.max(0, discountAmount))
  //   );

  //   const amountAfterDiscount = roundMoney(
  //     amountAfterTax - actualDiscount
  //   );

  //   // 3. Service charge
  //   const serviceCharge = roundMoney(
  //     Number(invoiceDetails?.Service_Charge || 0)
  //   );

  //   // 4. Final amount
  //   const finalAmount = roundMoney(
  //     amountAfterDiscount + serviceCharge
  //   );

  //   return {
  //     subtotal,
  //     taxBreakdown,
  //     taxAmount,
  //     amountAfterTax,
  //     actualDiscount,
  //     amountAfterDiscount,
  //     serviceCharge,
  //     finalAmount,
  //   };
  // };
  // const currentCalculation = getInvoiceCalculation();

  // const currentAdvance = Number(
  //   invoiceDetails?.Advance_Payment || 0
  // );

  // const currentPaymentLeft = roundMoney(
  //   currentCalculation.finalAmount - currentAdvance
  // );
  // const calculateGrandTotal = () => {
  //   return getInvoiceCalculation().finalAmount.toFixed(2);
  // };

  // useEffect(() => {
  //   setInvoiceDetails(prev => ({
  //     ...prev,
  //     Customer_Name: orderDetails?.Customer_Name || "",
  //     Customer_Phone: orderDetails?.Customer_Phone || "",

  //   }));
  // }, [orderDetails]);
  // useEffect(() => {
  //   const subtotal = Number(invoiceDetails?.Sub_Total || 0);
  //   const service = Number(invoiceDetails?.Service_Charge || 0);
  //   let discount = Number(invoiceDetails?.Discount || 0);

  //   if (invoiceDetails?.Discount_Type === "percentage") {
  //     discount = (subtotal * discount) / 100;
  //   }

  //   const total = subtotal + service - discount;
  //   const advance = Number(invoiceDetails?.Advance_Payment || 0);

  //   const left = total - advance;


  //     setInvoiceDetails(prev => ({
  //     ...prev,
  //     Payment_Left: left > 0 ? left.toFixed(2) : left.toFixed(2),

  //   }));
  // }, [
  //   invoiceDetails?.Sub_Total,
  //   invoiceDetails?.Service_Charge,
  //   invoiceDetails?.Discount,
  //   invoiceDetails?.Discount_Type,
  //   invoiceDetails?.Advance_Payment,
  // ]);

  // useEffect(() => {
  //   const subtotal = Number(invoiceDetails?.Sub_Total || 0);
  //   const taxBreakdown = getTaxBreakdown(
  //     subtotal,
  //     invoiceDetails?.Tax_Type
  //   );

  //   const taxAmount = roundMoney(
  //     taxBreakdown.reduce((sum, tax) => sum + tax.amount, 0)
  //   );

  //   const amountAfterTax = roundMoney(subtotal + taxAmount);

  //   const discountValue = Number(invoiceDetails?.Discount || 0);

  //   const discountAmount = roundMoney(
  //     invoiceDetails?.Discount_Type === "percentage"
  //       ? (amountAfterTax * discountValue) / 100
  //       : discountValue
  //   );

  //   const actualDiscount = roundMoney(
  //     Math.min(amountAfterTax, Math.max(0, discountAmount))
  //   );

  //   const amountAfterDiscount = roundMoney(
  //     amountAfterTax - actualDiscount
  //   );

  //   const serviceCharge = roundMoney(
  //     Number(invoiceDetails?.Service_Charge || 0)
  //   );

  //   const finalAmount = roundMoney(
  //     amountAfterDiscount + serviceCharge
  //   );

  //   const advance = Number(invoiceDetails?.Advance_Payment || 0);
  //   const left = roundMoney(finalAmount - advance);

  //   setInvoiceDetails((prev) => ({
  //     ...prev,
  //     Final_Amount: finalAmount.toFixed(2),
  //     Payment_Left: left.toFixed(2),
  //   }));
  // }, [
  //   invoiceDetails?.Sub_Total,
  //   invoiceDetails?.Tax_Type,
  //   invoiceDetails?.Discount,
  //   invoiceDetails?.Discount_Type,
  //   invoiceDetails?.Service_Charge,
  //   invoiceDetails?.Advance_Payment,
  // ]);

  const formValues = watch()

  console.log(formValues, "formValues");
  const watchedCustomerName = watch("Customer_Name");
  const watchedCustomerPhone = watch("Customer_Phone");
  const handleConfirmBillAndGenerateInvoice = async () => {
    try {

      const calculation = getPreBookTotals();

      const payload = {
        Customer_Name: watchedCustomerName || null,
        Customer_Phone: watchedCustomerPhone || null,

        Discount: invoiceDetails?.Discount || 0,
        Discount_Type: invoiceDetails?.Discount_Type ?? "percentage",

        Service_Charge: invoiceDetails?.Service_Charge || 0,
        Service_Charge_Type:
          invoiceDetails?.Service_Charge_Type ?? "amount",

        Payment_Type: invoiceDetails?.Payment_Type,

        Final_Amount: calculation.finalAmount.toFixed(2),
        Payment_Left: currentPaymentLeft.toFixed(2),
      };

      console.log(payload, "payload");

      const response = await confirmPreOrderBillAndInvoiceGenerated({
        Pre_Book_Order_Id, // ✅ correct name
        payload,
      }).unwrap();

      toast.success("Invoice Generated & Bill Paid!");
      console.log(response, "response");

      // 🔥 BACKEND RETURNS Pre_Book_Invoice_Id (NOT Invoice_Id)
      // CORRECT
      const preBookInvoiceId = response?.invoice?.Pre_Book_Invoice_Id;
      const invoice = response?.invoice;



      // setInvoiceNumber(preBookInvoiceId);
      // printInvoiceWindow(preBookInvoiceId);
      setInvoiceNumber(preBookInvoiceId);
    printInvoiceWindow(invoice);

      onClose();

      setTimeout(() => {
        navigate("/staff/pre-book-order/all-pre-booked-orders");
      }, 100);

    } catch (error) {
      console.error("❌ Error confirming bill and generating invoice:", error);
      toast.error(error?.data?.message || "Failed to generate invoice");
    }
  };


  const handleShareSMS = async () => {
    try {

      // const calculation = getInvoiceCalculation();

      // const advance = Number(invoiceDetails?.Advance_Payment || 0);

      // const paymentLeft = roundMoney(
      //   calculation.finalAmount - advance
      // );

      // const payload = {
      //   Customer_Name: watchedCustomerName,
      //   Customer_Phone: watchedCustomerPhone,
      //   Discount_Type: invoiceDetails?.Discount_Type,
      //   Discount: invoiceDetails?.Discount,
      //   Service_Charge: invoiceDetails?.Service_Charge,
      //   Payment_Type: invoiceDetails?.Payment_Type,
      //   Final_Amount: calculation.finalAmount.toFixed(2),
      //   Payment_Left: paymentLeft.toFixed(2),
      // };
      const calculation = getPreBookTotals();

      const payload = {
        Customer_Name: watchedCustomerName,
        Customer_Phone: watchedCustomerPhone,

        Discount_Type: invoiceDetails?.Discount_Type,
        Discount: invoiceDetails?.Discount,

        Service_Charge: invoiceDetails?.Service_Charge,
        Service_Charge_Type: invoiceDetails?.Service_Charge_Type,

        Payment_Type: invoiceDetails?.Payment_Type,
        Final_Amount: calculation.finalAmount.toFixed(2),
        Payment_Left: currentPaymentLeft.toFixed(2),
      };

      console.log(payload, "payload");

      const response = await generateSmsForPreBooked({
        Pre_Book_Order_Id: Pre_Book_Order_Id,
        payload,
      }).unwrap();

      toast.success("📩 Bill sent via SMS successfully");
      console.log(response, "response");

      // dispatch(kitchenStaffApi.util.invalidateTags(["Kitchen-Staff"]));
      onClose();
      navigate("/staff/pre-book-order/all-pre-booked-orders");

    } catch (err) {
      console.error(err);
      toast.warning(
        "⚠️ SMS request processed.it may take time.",
        { autoClose: 5000 }
      );
      // toast.error(err?.data?.message || "Failed to send SMS");
    }
  };

  console.log(invoiceDetails, "invoiceDetails");


//   const printInvoiceWindow = (preBookInvoiceId) => {
//     const getCurrentDate = () =>
//       new Date().toLocaleDateString("en-GB");

//     const getCurrentTime = () =>
//       new Date().toLocaleTimeString("en-US", {
//         hour: "2-digit",
//         minute: "2-digit",
//         hour12: true,
//       });

//     // Calculate everything from the latest invoice details.
//     const calculation = getPreBookTotals();

//     //const subtotal = calculation.subTotal;
//     const showGST = calculation.taxBreakdown.some(
//       (tax) => tax.amount > 0
//     );
//     //const taxBreakdown = calculation.taxBreakdown;
//     const total = calculation.finalAmount;

//     const advance = Number(invoiceDetails?.Advance_Payment || 0);
//     const paymentLeft = roundMoney(total - advance);

//     const html = `<!DOCTYPE html>
// <html>
// <head>
//   <title>Invoice - ${preBookInvoiceId || ""}</title>
//   <meta charset="UTF-8">

//   <style>
//     * {
//       margin: 0;
//       padding: 0;
//       box-sizing: border-box;
//     }

//     body {
//       font-family: 'Courier New', Courier, monospace;
//       font-size: 11px;
//       line-height: 1.3;
//       font-weight: 700;
//       color: #000;
//       width: 58mm;
//       margin: 0;
//       padding: 0;
//       -webkit-print-color-adjust: exact;
//       print-color-adjust: exact;
//     }

//     .invoice {
//       width: 48mm;
//       margin: 0 auto;
//       padding: 2mm;
//     }

//     .invoice-kitchen {
//       width: 48mm;
//       margin: 0 auto;
//       padding: 2mm;
//       margin-top: 10px;
//     }

//     .header-center,
//     .header-middle {
//       text-align: center;
//       margin-bottom: 6px;
//       border-bottom: 1px dashed #000;
//       padding-bottom: 6px;
//     }

//     .brand {
//       font-size: 15px;
//       font-weight: 800;
//       letter-spacing: 1px;
//     }

//     .line {
//       border-top: 1px dashed #000;
//       margin: 5px 0;
//     }

//     .line-solid {
//       border-top: 1px solid #000;
//       margin: 5px 0;
//     }

//     .info-row {
//       display: flex;
//       justify-content: space-between;
//       width: 100%;
//       font-size: 10px;
//       margin: 2px 0;
//     }

//     .info-row.date-time {
//       font-size: 9px;
//       font-weight: 700;
//     }

//     .info-row.date-time span {
//       white-space: nowrap;
//     }

//     .info-label {
//       font-weight: 800;
//     }

//     /* ITEMS */
//     .items-header,
//     .item-row {
//       display: flex;
//       justify-content: space-between;
//       font-size: 10px;
//       width: 100%;
//     }

//     .items-header {
//       border-bottom: 1px solid #000;
//       padding-bottom: 3px;
//       font-weight: 800;
//     }

//     .item-row {
//       border-bottom: 1px dashed #ccc;
//       padding: 2px 0;
//     }

//     .col-no {
//       width: 5mm;
//       flex-shrink: 0;
//     }

//     .item-name {
//       flex: 1;
//       padding-right: 2mm;
//       word-break: break-word;
//     }

//     .item-qty {
//       width: 6mm;
//       text-align: center;
//       flex-shrink: 0;
//     }

//     .item-amount {
//       width: 10mm;
//       text-align: right;
//       flex-shrink: 0;
//     }

//     /* SUMMARY */
//     .summary {
//       margin-top: 6px;
//       font-size: 11px;
//       width: 100%;
//     }

//     .summary-row {
//       display: flex;
//       justify-content: space-between;
//       gap: 3px;
//       margin: 2px 0;
//     }

//     .summary-row span:first-child {
//       flex: 1;
//     }

//     .summary-row span:last-child {
//       white-space: nowrap;
//       text-align: right;
//     }

//     .summary-row.total {
//       font-size: 13px;
//       font-weight: 900;
//       border-top: 1px solid #000;
//       border-bottom: 2px solid #000;
//       padding: 4px 0;
//       margin-top: 4px;
//     }

//     .footer {
//       text-align: center;
//       margin-top: 8px;
//       padding-top: 6px;
//       border-top: 1px dashed #000;
//       font-size: 10px;
//       font-weight: 700;
//     }

//     @media print {
//       @page {
//         size: 58mm auto;
//         margin: 0;
//       }
//     }
//   </style>
// </head>

// <body>
//   <div class="invoice">

//     <!-- RESTAURANT HEADER -->
//     <div class="header-center">
//       <div class="brand">HELLO GUYS</div>
//       <div>Ph: +91 9903106989</div>

//       <div style="font-size:9px">
//         Address: Shakuntala Park, Kolkata 700061
//       </div>

//       <div style="font-size:9px">
//         FSSAI No: 12826019000014
//       </div>
//       ${showGST ? `
//   <div style="font-size:9px">
//     GSTIN: 19XXXXXXXXXXXXX
//   </div>
// ` : ""}
//     </div>

//     <!-- CUSTOMER DETAILS -->
//     ${watchedCustomerName ? `
//       <div class="info-row">
//         <span class="info-label">Customer:</span>
//         <span>${watchedCustomerName}</span>
//       </div>
//     ` : ""}

//     ${watchedCustomerPhone ? `
//       <div class="info-row">
//         <span class="info-label">Phone:</span>
//         <span>${watchedCustomerPhone}</span>
//       </div>
//     ` : ""}

//     <div class="line"></div>

//     <!-- TABLE DETAILS -->
//     ${selectedTables?.length > 0 ? `
//       <div class="header-middle">
//         <b>TABLE: ${Array.isArray(selectedTables)
//           ? selectedTables.join(", ")
//           : ""
//         }</b>
//       </div>
//     ` : ""}

//     <!-- DATE AND TIME -->
//     <div class="info-row date-time">
//       <span><b>Date:</b> ${getCurrentDate()}</span>
//       <span><b>Time:</b> ${getCurrentTime()}</span>
//     </div>

//     <!-- INVOICE NUMBER -->
//       <div class="info-row">
//       <span><b>Invoice:</b> ${preBookInvoiceId || "-"}</span>
//     </div>

//     <div class="line-solid"></div>

//     <!-- ITEMS HEADER -->
//     <div class="items-header">
//       <div class="col-no">No</div>
//       <div class="item-name">ITEM</div>
//       <div class="item-qty">QTY</div>
//       <div class="item-amount">AMT</div>
//     </div>

//     <!-- ITEMS -->
//     ${(orderDetails?.items || []).map((it, i) => `
//       <div class="item-row">
//         <div class="col-no">${i + 1}</div>
//         <div class="item-name">${it.Item_Name || ""}</div>
//         <div class="item-qty">${it.Item_Quantity || 0}</div>
//         <div class="item-amount">
//           ₹${Number(it.Amount || 0).toFixed(2)}
//         </div>
//       </div>
//     `).join("")}

//     <div class="line-solid"></div>

//     <!-- BILL SUMMARY -->
//     <div class="summary">

//       <!-- SUBTOTAL -->
//      <div class="summary-row">
//   <span>Subtotal</span>
//   <span>₹${calculation.subTotal.toFixed(2)}</span>
// </div>

// ${calculation.manualDiscount > 0 ? `
//   <div class="summary-row">
//     <span>Discount</span>
//     <span>-₹${calculation.manualDiscount.toFixed(2)}</span>
//   </div>
// ` : ""}

// ${calculation.serviceAmount > 0 ? `
//   <div class="summary-row">
//     <span>Service Charge</span>
//     <span>₹${calculation.serviceAmount.toFixed(2)}</span>
//   </div>
// ` : ""}

// <div class="summary-row">
//   <span>Taxable Amount</span>
//   <span>₹${calculation.taxableAmount.toFixed(2)}</span>
// </div>

// ${calculation.taxBreakdown.map((tax) => `
//   <div class="summary-row">
//     <span>${tax.label}</span>
//     <span>₹${tax.amount.toFixed(2)}</span>
//   </div>
// `).join("")}

//       <!-- TOTAL -->
//       <div class="summary-row total">
//         <span>TOTAL</span>
//         <span>₹${total.toFixed(2)}</span>
//       </div>

//       <!-- ADVANCE -->
//       ${advance > 0 ? `
//         <div class="summary-row">
//           <span>Advance</span>
//           <span>₹${advance.toFixed(2)}</span>
//         </div>
//       ` : ""}

//       <!-- PAYMENT LEFT / EXTRA PAID -->
//       ${paymentLeft !== 0 ? `
//         <div class="summary-row">
//           <span>
//             ${paymentLeft < 0 ? "Extra Paid" : "Payment Left"}
//           </span>
//           <span>₹${Math.abs(paymentLeft).toFixed(2)}</span>
//         </div>
//       ` : ""}

//     </div>

//     <!-- FOOTER -->
//     <div class="footer">
//       <b>THANK YOU!</b><br>
//       Please Visit Again
//     </div>

//   </div>
// </body>
// </html>`;

//     // CREATE HIDDEN IFRAME
//     const iframe = document.createElement("iframe");

//     iframe.style.position = "fixed";
//     iframe.style.right = "0";
//     iframe.style.bottom = "0";
//     iframe.style.width = "0";
//     iframe.style.height = "0";
//     iframe.style.border = "0";

//     document.body.appendChild(iframe);

//     const doc = iframe.contentWindow.document;

//     iframe.onload = () => {
//       iframe.contentWindow.focus();
//       iframe.contentWindow.print();
//     };

//     doc.open();
//     doc.write(html);
//     doc.close();

//     // CLEANUP AFTER PRINT
//     iframe.contentWindow.onafterprint = () => {
//       if (document.body.contains(iframe)) {
//         document.body.removeChild(iframe);
//       }
//     };

//     // Fallback cleanup
//     setTimeout(() => {
//       if (document.body.contains(iframe)) {
//         document.body.removeChild(iframe);
//       }
//     }, 10000);
//   };

const printInvoiceWindow = (invoice) => {
  const getCurrentDate = () =>
    new Date().toLocaleDateString("en-GB");

  const getCurrentTime = () =>
    new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

  // Use backend-generated invoice values
  const subtotal = Number(invoice?.Sub_Total ?? 0);
  const discount = Number(invoice?.Actual_Discount_Amount ?? 0);
  const serviceCharge = Number(invoice?.Service_Charge ?? 0);

  const taxableAmount = Number(invoice?.Taxable_Amount ?? 0);

  const cgstAmount = Number(invoice?.CGST_Amount ?? 0);
  const sgstAmount = Number(invoice?.SGST_Amount ?? 0);
  const taxAmount = Number(invoice?.Tax_Amount ?? 0);

  const amount = Number(invoice?.Amount ?? 0);
  const roundOff = Number(invoice?.Round_Off ?? 0);
  const finalAmount = Number(invoice?.Final_Amount ?? 0);

  const advance = Number(invoice?.Advance_Payment ?? 0);
  const paymentLeft = Number(invoice?.Payment_Left ?? 0);

  const invoiceNumber =
    invoice?.Pre_Book_Invoice_Id || "-";

  const taxType = String(invoice?.Tax_Type || "")
    .trim()
    .toUpperCase();

  const gstMatch = taxType.match(
    /^GST\s*(\d+(?:\.\d+)?)\s*%?$/
  );

  const gstRate = gstMatch ? Number(gstMatch[1]) : 0;
  const showGST = taxAmount > 0;

  // CGST / SGST rows
  const taxRowsHtml = showGST && gstRate > 0
    ? `
      <div class="summary-row">
        <span>CGST (${gstRate / 2}%)</span>
        <span>₹${cgstAmount.toFixed(2)}</span>
      </div>

      <div class="summary-row">
        <span>SGST (${gstRate / 2}%)</span>
        <span>₹${sgstAmount.toFixed(2)}</span>
      </div>
    `
    : "";

  // Order items
  const itemsHtml = (orderDetails?.items || [])
    .map((it, i) => `
      <div class="item-row">
        <div class="col-no">${i + 1}</div>

        <div class="item-name">
          ${it.Item_Name || ""}
        </div>

        <div class="item-qty">
          ${it.Item_Quantity || 0}
        </div>

        <div class="item-amount">
          ₹${Number(it.Amount || 0).toFixed(2)}
        </div>
      </div>
    `)
    .join("");

  const roundOffHtml = roundOff !== 0
    ? `
      <div class="summary-row">
        <span>Round Off</span>
        <span>
          ${
            roundOff > 0
              ? `+₹${roundOff.toFixed(2)}`
              : `-₹${Math.abs(roundOff).toFixed(2)}`
          }
        </span>
      </div>
    `
    : "";

  const html = `<!DOCTYPE html>
<html>
<head>
  <title>Invoice - ${invoiceNumber}</title>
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
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    .invoice {
      width: 48mm;
      margin: 0 auto;
      padding: 2mm;
    }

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
      justify-content: space-between;
      width: 100%;
      font-size: 10px;
      margin: 2px 0;
    }

    .info-row.date-time {
      font-size: 9px;
      font-weight: 700;
    }

    .info-row.date-time span {
      white-space: nowrap;
    }

    .info-label {
      font-weight: 800;
    }

    /* ITEMS */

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
      padding-right: 2mm;
      word-break: break-word;
    }

    .item-qty {
      width: 6mm;
      text-align: center;
      flex-shrink: 0;
    }

    .item-amount {
      width: 10mm;
      text-align: right;
      flex-shrink: 0;
    }

    /* SUMMARY */

    .summary {
      margin-top: 6px;
      font-size: 11px;
      width: 100%;
    }

    .summary-row {
      display: flex;
      justify-content: space-between;
      gap: 3px;
      margin: 2px 0;
    }

    .summary-row span:first-child {
      flex: 1;
    }

    .summary-row span:last-child {
      white-space: nowrap;
      text-align: right;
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
      @page {
        size: 58mm auto;
        margin: 0;
      }
    }
  </style>
</head>

<body>
  <div class="invoice">

    <!-- RESTAURANT HEADER -->

    <div class="header-center">
      <div class="brand">HELLO GUYS</div>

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
      watchedCustomerName
        ? `
          <div class="info-row">
            <span class="info-label">Customer:</span>
            <span>${watchedCustomerName}</span>
          </div>
        `
        : ""
    }

    ${
      watchedCustomerPhone
        ? `
          <div class="info-row">
            <span class="info-label">Phone:</span>
            <span>${watchedCustomerPhone}</span>
          </div>
        `
        : ""
    }

    <div class="line"></div>

    <!-- TABLE DETAILS -->

    ${
      selectedTables?.length > 0
        ? `
          <div class="header-middle">
            <b>
              TABLE: ${
                Array.isArray(selectedTables)
                  ? selectedTables.join(", ")
                  : ""
              }
            </b>
          </div>
        `
        : ""
    }

    <!-- DATE AND TIME -->

    <div class="info-row date-time">
      <span>
        <b>Date:</b> ${getCurrentDate()}
      </span>

      <span>
        <b>Time:</b> ${getCurrentTime()}
      </span>
    </div>

    <!-- INVOICE NUMBER -->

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

    ${itemsHtml}

    <div class="line-solid"></div>

    <!-- BILL SUMMARY -->

    <div class="summary">

      <!-- SUBTOTAL -->

      <div class="summary-row">
        <span>Subtotal</span>
        <span>₹${subtotal.toFixed(2)}</span>
      </div>

      <!-- DISCOUNT -->

      ${
        discount > 0
          ? `
            <div class="summary-row">
              <span>Discount</span>
              <span>-₹${discount.toFixed(2)}</span>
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

      <!-- TAXABLE AMOUNT -->

      <div class="summary-row">
        <span>Taxable Amount</span>
        <span>₹${taxableAmount.toFixed(2)}</span>
      </div>

      <!-- CGST / SGST -->

      ${taxRowsHtml}

      <div class="line"></div>

      <!-- AMOUNT BEFORE ROUND OFF -->

      <div class="summary-row">
        <span>Amount</span>
        <span>₹${amount.toFixed(2)}</span>
      </div>

      <!-- ROUND OFF -->

      ${roundOffHtml}

      <!-- GRAND TOTAL -->

      <div class="summary-row total">
        <span>GRAND TOTAL</span>
        <span>₹${finalAmount.toFixed(2)}</span>
      </div>

      <!-- ADVANCE -->

      ${
        advance > 0
          ? `
            <div class="summary-row">
              <span>Advance</span>
              <span>₹${advance.toFixed(2)}</span>
            </div>
          `
          : ""
      }

      <!-- PAYMENT LEFT -->

      ${
        paymentLeft > 0
          ? `
            <div class="summary-row">
              <span>Payment Left</span>
              <span>₹${paymentLeft.toFixed(2)}</span>
            </div>
          `
          : paymentLeft < 0
            ? `
              <div class="summary-row">
                <span>Extra Paid</span>
                <span>₹${Math.abs(paymentLeft).toFixed(2)}</span>
              </div>
            `
            : ""
      }

    </div>

    <!-- FOOTER -->

    <div class="footer">
      <b>THANK YOU!</b><br>
      Please Visit Again
    </div>

  </div>
</body>
</html>`;

  // CREATE HIDDEN IFRAME

  const iframe = document.createElement("iframe");

  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";

  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;

  iframe.onload = () => {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
  };

  doc.open();
  doc.write(html);
  doc.close();

  // CLEANUP AFTER PRINT

  iframe.contentWindow.onafterprint = () => {
    if (document.body.contains(iframe)) {
      document.body.removeChild(iframe);
    }
  };

  // FALLBACK CLEANUP

  setTimeout(() => {
    if (document.body.contains(iframe)) {
      document.body.removeChild(iframe);
    }
  }, 10000);
};

  useEffect(() => {
    if (orderDetails?.Customer_Phone) {
      setCustomerSearch(orderDetails.Customer_Phone);

      setValue("Customer_Phone", orderDetails.Customer_Phone);
      setValue("Customer_Name", orderDetails.Customer_Name || "");

      setIsExistingCustomer(true);
    }
  }, [
    orderDetails?.Customer_Phone,
    orderDetails?.Customer_Name,
    setValue,
  ]);
  const isInvoiceCustomerLocked = Boolean(
    orderDetails?.Customer_Phone
  );


  console.log(invoiceNumber, "invoiceNumber");
  return (
    <div
      style={{
        position: "fixed",
        marginTop: "4rem",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(0,0,0,0.3)", // dim background
        backdropFilter: "blur(4px)", // blur effect
        zIndex: 50,
        padding: "1rem", // ensures spacing on small screens
      }}
    >


      <div
        className="
    bg-white 
    w-full
    max-w-4xl rounded-lg 
    shadow-lg p-6

    max-h-[85vh]        /* 🔥 mobile height */
    overflow-y-auto     /* 🔥 enable scroll */

    sm:max-h-[90vh]    /* desktop unchanged */
    sm:overflow-visible /* desktop unchanged */
  "
      >
        <div className="flex justify-end items-center "
        >
          <h4 className="text-xl font-semibold text-gray-900">
            {/* {editingDailyExpense ? "Edit Daily Expense" : "View Daily Expense"} */}
          </h4>
          <button
            type="button"
            style={{
              backgroundColor: "transparent", height: "30px", width: "30px",
              fontSize: "20px"
            }}
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 "
          >
            ✕
          </button>
        </div>


        <div className="w-full mb-4 pb-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* REMOVE THE TAB BUTTONS - NO MORE TABS */}

          {/* ORDER DETAILS SECTION - Always Visible */}
          <div className="bg-white mb-4 border rounded-lg p-2  max-h-[80vh]">
            <h3 className="text-xl text-center font-bold mb-2 text-gray-800">Order Details</h3>

            <div className="bg-gray-50 p-2 max-h-[70vh]">


              <div className="row flex gap-2">
                <div style={{ marginTop: "0px" }} className="input-field relative">
                  <span className="active">
                    Customer Phone
                  </span>


                  <input
                    ref={inputRef}
                    type="number"
                    id="Customer_Phone"
                    placeholder="Search by phone"
                    value={customerSearch}
                    readOnly={isInvoiceCustomerLocked}
                    // disabled={isInvoiceCustomerLocked}
                    // {...register("Customer_Phone")}
                    onChange={(e) => {
                      if (isInvoiceCustomerLocked) return;

                      let val = e.target.value.replace(/[^0-9]/g, "").slice(0, 10);
                      setCustomerSearch(val);
                      setValue("Customer_Phone", val, { shouldValidate: true });
                      // setInvoiceDetails({ ...invoiceDetails, Customer_Phone: val });
                      setIsExistingCustomer(false);
                      setCustomerDropdownOpen(true);
                    }}
                    onFocus={() => {
                      if (!isInvoiceCustomerLocked) {
                        setCustomerDropdownOpen(true);
                      }
                    }}
                    className={`w-full outline-none border-b-2 text-gray-900 ${isInvoiceCustomerLocked ? "bg-gray-100 cursor-not-allowed" : ""
                      }`}
                  />


                  {customerDropdownOpen && (

                    <div
                      ref={dropdownRef}
                      className="
        absolute z-50 mt-1 w-full
        bg-white border border-gray-300 rounded-md shadow-lg
        max-h-48 overflow-y-auto
      "
                    >
                      {customers
                        ?.filter(
                          (c) =>
                            c.Customer_Phone.includes(customerSearch) ||
                            c.Customer_Name?.toLowerCase().includes(customerSearch.toLowerCase())
                        )
                        .map((c, i) => (
                          <div
                            key={i}
                            onClick={() => {
                              setCustomerSearch(c.Customer_Phone);

                              setValue("Customer_Phone", c.Customer_Phone, {
                                shouldValidate: true,
                              });

                              setValue(
                                "Customer_Name",
                                c.Customer_Name || null,
                                { shouldValidate: true }
                              );
                              // setValue("Customer_Address", c.Customer_Address, {
                              //   shouldValidate: true,
                              // });
                              // setValue("Customer_Date", c.Special_Date, {
                              //   shouldValidate: true,
                              // });


                              setIsExistingCustomer(true);
                              setCustomerDropdownOpen(false);
                            }}
                            className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                          >
                            <span className="font-medium">
                              {c.Customer_Name ?? ""}
                            </span>{" "}
                            <span className="text-gray-500">
                              ({c.Customer_Phone})
                            </span>
                          </div>
                        ))}

                      {customers?.length === 0 && (
                        <p className="px-3 py-2 text-gray-500">No customers found</p>
                      )}
                    </div>
                  )}

                  {errors?.Customer_Phone && (
                    <p className="text-red-500 text-xs mt-1">
                      Phone number is required
                    </p>
                  )}
                </div>

                <div style={{ marginTop: "0px" }} className="input-field  ">
                  <span className="active">Customer Name</span>


                  <input
                    type="text"
                    id="Customer_Name"
                    placeholder="Customer Name"
                    readOnly={isInvoiceCustomerLocked || isExistingCustomer}
                    // {...register("Customer_Name")}
                    value={watchedCustomerName}
                    className={`w-full outline-none border-b-2 text-gray-900 ${isInvoiceCustomerLocked || isExistingCustomer
                      ? "bg-gray-100 cursor-not-allowed"
                      : ""
                      }`}
                    onChange={(e) => {
                      if (isInvoiceCustomerLocked || isExistingCustomer) return;

                      setValue("Customer_Name", e.target.value || null, {
                        shouldValidate: true,
                      });
                      // setInvoiceDetails({ ...invoiceDetails, Customer_Name: e.target.value });
                    }}

                  />


                  {errors?.Customer_Name && (
                    <p className="text-red-500 text-xs mt-1">
                      {errors.Customer_Name.message}
                    </p>
                  )}
                </div>
              </div>
              <div className="grid grid-rows-3  ">
                <div className="flex gap-4  w-full" style={{ width: "100%", marginTop: "5px" }}>
                  {/* PAYMENT LEFT */}
                  {/* <div className="flex flex-col gap-1 w-1/2">
    <span className="active">Payment Left</span>
    <input
      type="text"
      value={invoiceDetails.Payment_Left}
      readOnly
      className="border-b-2 outline-none pb-1 text-gray-500 bg-gray-50 cursor-not-allowed"
    />
  </div> */}
                  {/* {Number(invoiceDetails?.Payment_Left) < 0 */}
                  <div className="flex flex-col gap-1 w-1/2">
                    <span className="active">
                      {currentPaymentLeft < 0

                        ? "Extra Paid"
                        : "Payment Left"}
                    </span>

                    <input
                      type="text"
                      value={Math.abs(currentPaymentLeft).toFixed(2)}
                      //value={Math.abs(Number(invoiceDetails?.Payment_Left || 0)).toFixed(2)}
                      readOnly
                      className="
      border-b-2 outline-none pb-1 text-gray-500  bg-gray-50 cursor-not-allowed"


                    />
                  </div>

                  {/* ADVANCE PAYMENT */}
                  <div className="flex flex-col gap-1 w-1/2">
                    <span className="active">Advance Payment</span>
                    <input
                      type="text"
                      value={invoiceDetails.Advance_Payment}
                      readOnly
                      //   onChange={(e) => {
                      //     let val = e.target.value.replace(/[^0-9.]/g, "");
                      //     const parts = val.split(".");
                      //     if (parts.length > 2) {
                      //       val = parts[0] + "." + parts.slice(1).join("");
                      //     }
                      //     if (val.includes(".")) {
                      //       const [int, dec] = val.split(".");
                      //       val = int + "." + dec.slice(0, 2);
                      //     }

                      //     const finalAmount = Number(invoiceDetails.Final_Amount || 0);
                      //     if (Number(val) > finalAmount) {
                      //       val = finalAmount.toString();
                      //     }

                      //     const paymentLeft = finalAmount - Number(val || 0);

                      //     setInvoiceDetails({
                      //       ...invoiceDetails,
                      //       Advance_Payment: val,
                      //       Payment_Left: paymentLeft.toFixed(2),
                      //     });
                      //   }}
                      placeholder="0.00"
                      className="border-b-2 outline-none pb-1 text-gray-900 cursor-not-allowed"
                    />
                  </div>



                </div>

                <div style={{ width: "100%", marginTop: "5px" }}
                  className="  flex flex-col gap-1">
                  <span className="active">
                    Discount
                  </span>
                  <div className="flex items-center gap-2 w-full">
                    <input
                      type="text"
                      id="Discount"
                      value={invoiceDetails.Discount}
                      onChange={(e) => {
                        let val = e.target.value.replace(/[^0-9.]/g, "");
                        const parts = val.split(".");
                        if (parts.length > 2) {
                          val = parts[0] + "." + parts.slice(1).join("");
                        }
                        if (val.includes(".")) {
                          const [int, dec] = val.split(".");
                          val = int + "." + dec.slice(0, 2);
                        }
                        if (invoiceDetails.Discount_Type === "percentage" && parseFloat(val) > 100) {
                          val = "100";
                        }
                        setInvoiceDetails({ ...invoiceDetails, Discount: val });
                      }}
                      placeholder={
                        invoiceDetails.Discount_Type === "percentage" ? "0 %" : "0.00"
                      }
                      className="flex-grow border-b-2 outline-none pb-1 text-gray-900"
                    />
                    <select
                      className="border rounded-md px-1 py-1 text-sm w-28"
                      value={invoiceDetails.Discount_Type || "amount"}
                      onChange={(e) =>
                        setInvoiceDetails({
                          ...invoiceDetails,
                          Discount_Type: e.target.value,
                          Discount: "0.00"
                        })
                      }
                    >
                      <option value="amount">Amount</option>
                      <option value="percentage">%</option>
                    </select>
                  </div>
                </div>
                <div className="flex gap-4  w-full" style={{ width: "100%", marginTop: "5px" }} >
                  <div style={{ width: "100%" }}
                    className="flex flex-col  ">
                    <span className="active">
                      Service Charge
                    </span>
                    <input
                      type="text"
                      id="Service_Charge"
                      value={invoiceDetails?.Service_Charge}
                      onChange={(e) => {
                        let val = e.target.value;
                        val = val.replace(/[^0-9.]/g, "");
                        const parts = val.split(".");
                        if (parts.length > 2) {
                          val = parts[0] + "." + parts.slice(1).join("");
                        }
                        if (val.includes(".")) {
                          const [int, dec] = val.split(".");
                          val = int + "." + dec.slice(0, 2);
                        }
                        e.target.value = val;
                        setInvoiceDetails({ ...invoiceDetails, Service_Charge: val });
                      }}
                      placeholder="0.00"
                      className="w-full outline-none border-b-2 text-gray-900"
                    />
                  </div>

                  <div style={{ width: "100%" }}
                    className=" ">
                    <span className="active">Payment Type</span>
                    <select
                      id="Payment Mode"
                      onChange={(e) => setInvoiceDetails({
                        ...invoiceDetails,
                        Payment_Type: e.target.value
                      })}
                      value={invoiceDetails?.Payment_Type}
                      className="w-full border border-gray-300 text-gray-900 bg-white rounded-md p-2"
                    >
                      <option value="Cash">Cash</option>
                      <option value="Online">Online</option>
                      <option value="Upi">Upi</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* INVOICE DETAILS SECTION - Always Visible Below */}
          <div className="bg-white mb-4 border rounded-lg p-2">
            <div className="flex flex-col w-full items-center">
              <div className="flex">
                <h3 className="text-xl font-bold mb-2 text-gray-800">Invoice Preview</h3>
              </div>

              {/* INVOICE PREVIEW */}
              <div className="w-full max-w-md bg-white shadow-md border rounded-lg p-6
                      max-h-[60vh] overflow-y-auto">

                {/* HEADER */}


                <h4 className="text-xl font-bold text-center">
                  HELLO GUYS
                </h4>

                <div className="border-t my-1"></div>


                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "12px",      // 🔥 smaller text
                    lineHeight: "1.2",     // 🔥 tight rows
                    marginBottom: "4px",
                  }}
                >
                  <div>
                    <div>
                      <strong>Name:</strong> {invoiceDetails.Customer_Name || "-"}
                    </div>
                    <div>
                      <strong>Phone:</strong> {invoiceDetails.Customer_Phone || "-"}
                    </div>
                  </div>

                  <div style={{ textAlign: "right" }}>
                    <div>
                      <strong>Date:</strong>{" "}
                      {new Date().toLocaleDateString("en-GB")}
                    </div>
                    <div>
                      <strong>Time:</strong>{" "}
                      {new Date().toLocaleTimeString("en-US", {
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: true,
                      })}
                    </div>
                  </div>
                </div>


                <div className="border-t my-1"></div>


                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    fontSize: "12px",        // 🔥 smaller text
                    lineHeight: "1.2",       // 🔥 tighter rows
                  }}
                >
                  <thead>
                    <tr>
                      <th style={{ width: "6%", padding: "2px 4px", textAlign: "left" }}>
                        No.
                      </th>
                      <th style={{ width: "44%", padding: "2px 4px", textAlign: "left" }}>
                        Item
                      </th>
                      <th style={{ width: "10%", padding: "2px 4px", textAlign: "center" }}>
                        Qty
                      </th>
                      <th style={{ width: "20%", padding: "2px 4px", textAlign: "right" }}>
                        Price
                      </th>
                      <th style={{ width: "20%", padding: "2px 4px", textAlign: "right" }}>
                        Amount
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {orderDetails?.items?.map((item, index) => (
                      <tr key={index}>
                        <td style={{ padding: "2px 4px" }}>{index + 1}</td>
                        <td style={{ padding: "2px 4px" }}>
                          {item?.Item_Name ?? "-"}
                        </td>
                        <td style={{ padding: "2px 4px", textAlign: "center" }}>
                          {item?.Item_Quantity ?? 1}
                        </td>
                        {/* <td style={{ padding: "2px 4px", textAlign: "right" }}>
                          ₹{Number(item?.Item_Price ?? 0).toFixed(2)}
                        </td> */}
                        <td style={{ padding: "2px 4px", textAlign: "right" }}>
                          <div>
                           ₹{Number(item?.Item_Price_Without_GST ?? 0).toFixed(2)}
                          </div>
                          <div className="text-[9px] text-gray-500 whitespace-nowrap">
                            Including GST: ₹{Number(item?.Original_Item_Price?? 0).toFixed(2)}
                          </div>
                        </td>

                        <td style={{ padding: "2px 4px", textAlign: "right" }}>
                          ₹{Number(item?.Amount ?? 0).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* SUMMARY TABLE */}

                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    fontSize: "11px",
                    lineHeight: "1.2",
                  }}
                >
                  <tbody>
                    {(() => {
                      const bill = getPreBookTotals();

                      return (
                        <>
                          {/* SUBTOTAL */}
                          <tr style={{ borderTop: "1px solid #000" }}>
                            <td style={{ padding: "2px 4px" }}>
                              <strong>Subtotal</strong>
                            </td>
                            <td style={{ padding: "2px 4px", textAlign: "right" }}>
                              <strong>₹{bill.subTotal.toFixed(2)}</strong>
                            </td>
                          </tr>

                          {/* MANUAL DISCOUNT */}
                          {bill.manualDiscount > 0 && (
                            <tr>
                              <td style={{ padding: "2px 4px" }}>
                                Discount
                                {invoiceDetails.Discount_Type === "percentage"
                                  ? ` (${invoiceDetails.Discount}%)`
                                  : ""}
                              </td>

                              <td style={{ padding: "2px 4px", textAlign: "right" }}>
                                -₹{bill.manualDiscount.toFixed(2)}
                              </td>
                            </tr>
                          )}

                          {/* SERVICE CHARGE */}
                          {bill.serviceAmount > 0 && (
                            <tr>
                              <td style={{ padding: "2px 4px" }}>
                                Service Charge
                                {invoiceDetails.Service_Charge_Type === "percentage"
                                  ? ` (${invoiceDetails.Service_Charge}%)`
                                  : ""}
                              </td>

                              <td style={{ padding: "2px 4px", textAlign: "right" }}>
                                ₹{bill.serviceAmount.toFixed(2)}
                              </td>
                            </tr>
                          )}

                          {/* TAXABLE AMOUNT */}
                          <tr>
                            <td style={{ padding: "2px 4px" }}>
                              Taxable Amount
                            </td>

                            <td style={{ padding: "2px 4px", textAlign: "right" }}>
                              ₹{bill.taxableAmount.toFixed(2)}
                            </td>
                          </tr>

                          {/* CGST / SGST / IGST */}
                          {bill.taxBreakdown.map((tax, index) => (
                            <tr key={index}>
                              <td style={{ padding: "2px 4px" }}>
                                {tax.label}
                              </td>

                              <td style={{ padding: "2px 4px", textAlign: "right" }}>
                                ₹{tax.amount.toFixed(2)}
                              </td>
                            </tr>
                          ))}

                          {/* AMOUNT BEFORE ROUND OFF */}
                          <tr>
                            <td style={{ padding: "2px 4px" }}>
                              Amount
                            </td>

                            <td style={{ padding: "2px 4px", textAlign: "right" }}>
                              ₹{bill.amount.toFixed(2)}
                            </td>
                          </tr>

                          {/* ROUND OFF */}
                          <tr>
                            <td style={{ padding: "2px 4px" }}>
                              Round Off
                            </td>

                            <td style={{ padding: "2px 4px", textAlign: "right" }}>
                              {bill.roundOff >= 0 ? "+" : "-"}
                              ₹{Math.abs(bill.roundOff).toFixed(2)}
                            </td>
                          </tr>

                          {/* GRAND TOTAL */}
                          <tr style={{ borderTop: "1px solid #000" }}>
                            <td
                              style={{
                                padding: "4px",
                                fontWeight: "bold",
                                fontSize: "13px",
                              }}
                            >
                              GRAND TOTAL
                            </td>

                            <td
                              style={{
                                padding: "4px",
                                fontWeight: "bold",
                                fontSize: "13px",
                                textAlign: "right",
                              }}
                            >
                              ₹{bill.finalAmount.toFixed(2)}
                            </td>
                          </tr>

                          {/* ADVANCE */}
                          {currentAdvance > 0 && (
                            <tr>
                              <td style={{ padding: "2px 4px" }}>
                                Advance
                              </td>

                              <td style={{ padding: "2px 4px", textAlign: "right" }}>
                                ₹{currentAdvance.toFixed(2)}
                              </td>
                            </tr>
                          )}

                          {/* PAYMENT LEFT / EXTRA PAID */}
                          {currentPaymentLeft !== 0 && (
                            <tr>
                              <td style={{ padding: "2px 4px" }}>
                                {currentPaymentLeft < 0
                                  ? "Extra Paid"
                                  : "Payment Left"}
                              </td>

                              <td style={{ padding: "2px 4px", textAlign: "right" }}>
                                ₹{Math.abs(currentPaymentLeft).toFixed(2)}
                              </td>
                            </tr>
                          )}
                        </>
                      );
                    })()}
                  </tbody>
                </table>


                <div className="border-t my-1"></div>

                {/* BUTTONS */}
                {/* <div className="flex justify-center gap-3">
         
        </div> */}

              </div>
              <div className="relative flex w-full mt-4 fixed bottom-0  gap-4 mb-2">
                {/* <img
            style={{backgroundColor:"black",padding:"4px"}}
            src="/assets/images/restaurant-logo.png"
            alt="logo"
            className="w-16 h-auto"
          /> */}
                <button
                  type="button"
                  disabled={isConfirmingPreOrderBillAndInvoiceGeneratedLoading}
                  onClick={handleConfirmBillAndGenerateInvoice}
                  className="px-5 py-2 bg-green-600 text-white rounded-lg shadow hover:bg-green-700 transition"
                >
                  {isConfirmingPreOrderBillAndInvoiceGeneratedLoading ? "Generating..." : "Print Bill"}
                </button>
                <button
                  type="button"

                  disabled={isGenerateSmsForPreBookedLoading}
                  onClick={() => handleShareSMS()}
                  className="absolute right-0 top-0 px-4 py-2 bg-green-600 text-white 
                       rounded-lg shadow hover:bg-green-700 transition"
                >
                  {isGenerateSmsForPreBookedLoading ? "Sharing..." : "Share"}
                </button>
              </div>
            </div>
          </div>
        </div>

      </div>

    </div>
  );

}
