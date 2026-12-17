import { memo, useState } from "react";
import {
  FileText,
  Calendar,
  DollarSign,
  ShoppingCart,
  Users,
  Table2,
  ChevronDown,
  ChevronUp,
  User,
  Trash2,
} from "lucide-react";
import { useParams } from "react-router-dom";
import {
  orderApi,
  useDeleteInvoiceMutation,
  useGetAllInvoicesAndOrdersEachDayQuery,
  useUpdateTakeawayAndDineInDeliveryStatusMutation,
} from "../../redux/api/Staff/orderApi";
import { useEffect } from "react";
import { toast } from "react-toastify";
import { useGetUserQuery } from "../../redux/api/userApi";
import DeleteFoodItemModal from "../../components/Modal/DeleteFoodItemModal";
import { useDispatch } from "react-redux";

import {
  checkCleanterReady,
  printViaCleanter,
  isMobileDevice,
} from "../../utils/cleanter";

export default function AllOrdersDayWise() {
  const InvoiceSkeleton = () => {
    return (
      <div className="bg-white rounded-lg p-4 mb-3 shadow-sm animate-pulse">
        <div className="flex justify-between items-center mb-3">
          <div className="h-4 bg-gray-200 rounded w-1/4" />
          <div className="h-4 bg-gray-200 rounded w-16" />
        </div>

        <div className="space-y-2">
          <div className="h-3 bg-gray-200 rounded w-1/2" />
          <div className="h-3 bg-gray-200 rounded w-1/3" />
          <div className="h-3 bg-gray-200 rounded w-2/3" />
        </div>
      </div>
    );
  };

  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [expandedInvoice, setExpandedInvoice] = useState(null);
  const [page, setPage] = useState(1);
  const { date } = useParams();
  console.log(date);
  const { data: userMe } = useGetUserQuery();
  //console.log(userMe,"userMe")
  const dispatch = useDispatch();

  // Format date
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };
  const handlePageChange = (newPage) => {
    setPage(newPage);
  };
  const handleNextPage = () => {
    setPage(page + 1);
  };
  const handlePreviousPage = () => {
    setPage(page - 1);
  };
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 400); // 400ms is perfect for POS

    return () => clearTimeout(timer);
  }, [searchTerm]);
  console.log(searchTerm, "searchTerm");
  const {
    data: allInvoicesAndOrderEachDay,
    isLoading: isLoadingAllInvoicesAndOrderEachDay,
    isFetching: isFetchingAllInvoicesAndOrderEachDay,
  } = useGetAllInvoicesAndOrdersEachDayQuery({
    page,
    search: debouncedSearch,
    date,
  });
  console.log(debouncedSearch);
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const [updateTakeawayAndDineInDeliveryStatus] =
    useUpdateTakeawayAndDineInDeliveryStatusMutation();
  const [deleteInvoice, { isLoading: isInvoiceDeleting }] =
    useDeleteInvoiceMutation();

  // Filter invoices
  const invoiceData = allInvoicesAndOrderEachDay?.data ?? [];
  console.log(allInvoicesAndOrderEachDay, "allInvoicesAndOrderEachDay");

  /* ================= DINE-IN ================= */
  const dineInvoices = invoiceData.filter((inv) => {
    // normal dine
    if (inv.originalOrderType !== "pre-book" && inv.orderType === "dine") {
      return true;
    }

    // pre-book with tables
    if (inv.originalOrderType === "pre-book" && inv.tables?.length > 0) {
      return true;
    }

    return false;
  });

  /* ================= TAKEAWAY ================= */
  const takeAwayInvoices = invoiceData.filter((inv) => {
    // normal takeaway
    if (inv.originalOrderType !== "pre-book" && inv.orderType === "takeaway") {
      return true;
    }

    // pre-book without tables
    if (
      inv.originalOrderType === "pre-book" &&
      (!inv.tables || inv.tables.length === 0)
    ) {
      return true;
    }

    return false;
  });

  console.log(invoiceData);

  console.log(
    dineInvoices,
    takeAwayInvoices,
    "dineInvoices",
    "takeAwayInvoices",
  );

  const isExpanded = expandedInvoice === invoiceData?.invoice?.Invoice_Id;
  console.log(isExpanded, "isExpanded");

  const printKOTInvoice = (kitchens, orderType, tables) => {
    console.log(kitchens, "kitchens");
    const getCurrentDate = () => new Date().toLocaleDateString("en-GB");

    const getCurrentTime = () =>
      new Date().toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });

    const tableNames =
      orderType === "dine" && Array.isArray(tables)
        ? tables.map((t) => t.Table_Name).join(", ")
        : "";
    const kitchenSections = Object.entries(kitchens)
      .map(
        ([kitchenName, items], index) => `
      ${index > 0 ? `<div class="line"></div>` : ``}

      <div class="invoice-kitchen">
        
             <div class="header-center">
        ${orderType == "takeaway"
            ? `<div class="brand">TAKEAWAY</div>`
            : `<div class="brand">DINE-IN</div>`
          }
           ${orderType === "dine" && tableNames
            ? `<div style="font-size:16px;font-weight:800">TABLE: ${tableNames}</div>`
            : ``
          }
        <div class="brand">${kitchenName}</div>
      </div>

        <div class="info-row date-time">
          <span><b>Date:</b> ${getCurrentDate()}</span>
          <span><b>Time:</b> ${getCurrentTime()}</span>
        </div>

        <div class="line-solid"></div>

        <div class="items-header">
          <div class="col-no">No</div>
          <div class="item-name">ITEM</div>
          <div class="item-qty">QTY</div>
        </div>

        ${items
            .map(
              (it, i) => `
          <div class="item-row">
            <div class="col-no">${i + 1}</div>
            <div class="item-name">${it.Item_Name}</div>
            <div class="item-qty">${it.Item_Quantity}</div>
          </div>
        `,
            )
            .join("")}
      </div>
    `,
      )
      .join("");

    const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  body {
    font-family: 'Courier New', monospace;
    font-size: 16px;
    font-weight: 700;
    width: 58mm;
    margin: 0;
  }
  .invoice { width: 48mm; padding: 2mm; }
  .invoice-kitchen { margin-top: 8px; }
  .header-center {
    text-align: center;
    border-bottom: 1px dashed #000;
    margin-bottom: 6px;
    padding-bottom: 6px;
  }
  .brand { font-size: 20px; font-weight: 800; }
  .line { border-top: 1px dashed #000; margin: 6px 0; }
  .line-solid { border-top: 1px solid #000; margin: 5px 0; }
  .items-header, .item-row {
    display: flex;
    justify-content: space-between;
    font-size: 15px;
  }
  .items-header { border-bottom: 1px solid #000; font-weight: 800; gap: 4px; padding-bottom: 4px; }
  .col-no { width: 5mm; }
  .item-name { flex: 1; }
  .item-qty { width: 6mm; text-align: center; }
  .info-row.date-time {
    display: flex;
    
    justify-content: space-between;
    font-size: 12px;
  }
  
  @page { size: 48mm auto; margin: 0; }
            /* PRINT STYLES */
          @media print {
            body {
              width: 58mm;
              margin: 0;
              padding: 0;
            }
            
            .invoice {
              width: 58mm;
              padding: 8px;
            }
            
            @page {
              size: 58mm auto;
              margin: 0;
            }
            
            .no-print {
              display: none !important;
            }
          }
</style>
</head>
<body>
  <div class="invoice">
    ${kitchenSections}
  </div>
</body>
</html>`;

    const iframe = document.createElement("iframe");
    iframe.style.display = "none";
    document.body.appendChild(iframe);

    iframe.contentDocument.open();
    iframe.contentDocument.write(html);
    iframe.contentDocument.close();

    iframe.onload = () => {
      iframe.contentWindow.print();
    };

    setTimeout(() => document.body.removeChild(iframe), 1000);
  };
  // const roundMoney = (value) =>
  //   Number(Number(value || 0).toFixed(2));

  // const getActualDiscountAmount = (invoice, subtotal) => {
  //   const subTotal = Number(subtotal || 0);
  //   const discountValue = Number(invoice?.Discount || 0);

  //   const discountAmount =
  //     invoice?.Discount_Type === "percentage"
  //       ? (subTotal * discountValue) / 100
  //       : discountValue;

  //   return roundMoney(
  //     Math.min(subTotal, Math.max(0, discountAmount))
  //   );
  // };
const getSavedTaxDetails = (invoice) => {
  const taxableAmount =
    invoice?.Taxable_Amount != null
      ? Number(invoice.Taxable_Amount)
      : null;

  const cgstAmount =
    invoice?.CGST_Amount != null
      ? Number(invoice.CGST_Amount)
      : null;

  const sgstAmount =
    invoice?.SGST_Amount != null
      ? Number(invoice.SGST_Amount)
      : null;

  const taxAmount = Number(invoice?.Tax_Amount || 0);

  const taxBreakdown =
    cgstAmount !== null && sgstAmount !== null && taxAmount > 0
      ? [
          { label: "CGST (2.5%)", amount: cgstAmount },
          { label: "SGST (2.5%)", amount: sgstAmount },
        ]
      : [];

  return {
    taxableAmount,
    cgstAmount,
    sgstAmount,
    taxAmount,
    taxBreakdown,
    hasGST: taxBreakdown.length > 0,
  };
};
  const printKOTViaCleanter = async (kitchens, orderType, tables) => {
    try {
      const getCurrentDate = () => new Date().toLocaleDateString("en-GB");

      const getCurrentTime = () =>
        new Date().toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        });

      const tableNames =
        orderType === "dine" && Array.isArray(tables)
          ? tables.map((table) => table.Table_Name).join(", ")
          : "";

      const content = [];

      Object.entries(kitchens || {}).forEach(
        ([kitchenName, items], kitchenIndex) => {
          if (kitchenIndex > 0) {
            content.push({ type: "divider" });
          }

          content.push({
            type: "text",
            text: orderType === "takeaway" ? "TAKEAWAY" : "DINE-IN",
            align: "center",
            bold: true,
          });

          if (orderType === "dine" && tableNames) {
            content.push({
              type: "text",
              text: `TABLE: ${tableNames}`,
              align: "center",
              bold: true,
            });
          }

          content.push({
            type: "text",
            text: kitchenName,
            align: "center",
            bold: true,
            size: "large",
          });

          content.push({
            type: "row",
            left: `Date: ${getCurrentDate()}`,
            right: getCurrentTime(),
          });

          content.push({ type: "divider" });

          content.push({
            type: "row",
            left: "NO. ITEM",
            right: "QTY",
            bold: true,
          });

          (items || []).forEach((item, index) => {
            content.push({
              type: "row",
              left: `${index + 1}. ${item?.Item_Name || ""}`,
              right: `${item?.Item_Quantity || 0}`,
            });
          });
        },
      );

      content.push({ type: "feed", lines: 3 });

      await printViaCleanter(content);
    } catch (error) {
      console.error("Cleanter KOT print error:", error);
      throw error;
    }
  };
  // const hasGST = (invoice) => {
  //   const taxAmount = Number(invoice?.Tax_Amount || 0);

  //   if (!invoice?.Tax_Type || taxAmount <= 0) {
  //     return false;
  //   }

  //   const taxBreakdown = getTaxBreakdown(
  //     invoice.Tax_Type,
  //     invoice.Tax_Amount
  //   );

  //   return taxBreakdown.length > 0 &&
  //     taxBreakdown.some((tax) => Number(tax.amount) > 0);
  // };

  const printBillInvoice = (data) => {
    if (!data) return;

    const {
      invoice,
      order,
      items = [],
      tables = [],
      orderType,
      originalOrderType,
    } = data;

    console.log(data, "datainvoice", invoice);

    // const subtotal = Number(
    //   invoice?.Sub_Total ?? order?.Sub_Total ?? 0
    // );

    // const discountAmount = getActualDiscountAmount(
    //   invoice,
    //   subtotal
    // );
    const subtotal = Number(invoice?.Sub_Total || 0);

    const discountAmount = Number(invoice?.Discount_Amount || 0);

    const couponDiscount = Number(
      invoice?.Coupon_Discount_Amount || 0
    );

    const deliveryCharges =
      orderType === "takeaway"
        ? Number(invoice?.Delivery_Charges || 0)
        : 0;

    // Common calculation for normal and pre-book bills
    const {
      taxableAmount,
      taxBreakdown,
      hasGST,
    } = getSavedTaxDetails(invoice);

    const amountBeforeRoundOff = Number(
      invoice?.Amount ?? invoice?.Final_Amount ?? 0
    );

    const roundOff =
      invoice?.Round_Off == null
        ? null
        : Number(invoice.Round_Off);

    const grandTotal = Number(
      invoice?.Final_Amount ?? invoice?.Amount ?? 0
    );
    const isNewBill =
      invoice?.Final_Amount != null &&
      invoice?.Round_Off != null;

    const getCurrentDate = () => new Date().toLocaleDateString("en-GB");

    const getCurrentTime = () =>
      new Date().toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });

    const tableNames =
      orderType === "dine" && tables.length
        ? tables.map((t) => t.Table_Name).join(", ")
        : "TAKEAWAY";

    const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Invoice ${invoice.Invoice_Id}</title>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }

  body {
    font-family: 'Courier New', monospace;
    font-size: 11px;
    font-weight: 700;
    width: 58mm;
    margin: 0;
  }

  .invoice { width: 48mm; padding: 2mm; margin: auto; }

  .header-center {
    text-align: center;
    border-bottom: 1px dashed #000;
    padding-bottom: 6px;
    margin-bottom: 6px;
  }

  .brand { font-size: 15px; font-weight: 900; }

  .line { border-top: 1px dashed #000; margin: 5px 0; }
  .line-solid { border-top: 1px solid #000; margin: 5px 0; }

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

  .info-label { font-weight: 800; }

  .items-header, .item-row {
    display: flex;
    justify-content: space-between;
    font-size: 10px;
    width: 100%;
  }

  .items-header {
    border-bottom: 1px solid #000;
    font-weight: 800;
    padding-bottom: 3px;
  }

  .item-row {
    border-bottom: 1px dashed #ccc;
    padding: 2px 0;
  }

  .col-no { width: 5mm; }
  .item-name { flex: 1; padding-right: 2mm; }
  .item-qty { width: 6mm; text-align: center; }
  .item-amount { width: 10mm; text-align: right; }

  .summary {
    margin-top: 6px;
    font-size: 11px;
  }

  .summary-row {
    display: flex;
    justify-content: space-between;
    margin: 2px 0;
  }

  .service-percentage,
  .discount-percentage {
    white-space: nowrap;
  }

  .summary-row.total {
    font-size: 13px;
    font-weight: 900;
    border-top: 1px solid #000;
    border-bottom: 2px solid #000;
    padding: 4px 0;
  }

  .footer {
    text-align: center;
    margin-top: 8px;
    border-top: 1px dashed #000;
    padding-top: 6px;
    font-size: 10px;
  }

  @page { size: 58mm auto; margin: 0; }
</style>
</head>

<body>
  <div class="invoice">

    <div class="header-center">
      <div class="brand" style="font-weight:900;">HELLO GUYS</div>
      <div>Ph: +91 9903106989</div>

      <div style="font-size:9px">
        Address:Shakuntala Park, Kolkata 700061
      </div>

      <div style="font-size:9px">
        FSSAI No: 12826019000014
      </div>
      ${hasGST ? `
  <div style="font-size:9px">
    GSTIN: 19XXXXXXXXXXXXX
  </div>
` : ""}
    </div>

    ${invoice.Customer_Name
        ? `
      <div class="info-row">
        <span class="info-label">Customer:</span>
        <span>${invoice.Customer_Name}</span>
      </div>`
        : ``
      }

    ${invoice.Customer_Phone
        ? `
      <div class="info-row">
        <span class="info-label">Phone:</span>
        <span>${invoice.Customer_Phone}</span>
      </div>`
        : ``
      }

    <div class="line"></div>

    ${orderType == "dine"
        ? `<div class="header-center">
          <b>TABLE:${tableNames}</b>
        </div>`
        : `<div class="header-center">
          <b>TAKEAWAY</b>
        </div>`
      }

    <div class="info-row date-time">
      <span>Date: ${getCurrentDate()}</span>
      <span>Time: ${getCurrentTime()}</span>
    </div>

    <div class="info-row">
      <span><b>Invoice:</b> ${invoice.Invoice_Id || "-"}</span>
    </div>

    <div class="line-solid"></div>

    <div class="items-header">
      <div class="col-no">No</div>
      <div class="item-name">ITEM</div>
      <div class="item-qty">QTY</div>
      <div class="item-amount">AMT</div>
    </div>

    ${items
        .map(
          (it, i) => `
      <div class="item-row">
        <div class="col-no">${i + 1}</div>
        <div class="item-name">${it.Item_Name}</div>
        <div class="item-qty">${it.Quantity}</div>
        <div class="item-amount">₹${Number(it.Amount).toFixed(2)}</div>
      </div>
    `
        )
        .join("")}

    <div class="line-solid"></div>

    <div class="summary">

      <!-- SUBTOTAL -->
      <div class="summary-row">
        <span>Subtotal</span>
        <span>₹${subtotal.toFixed(2)}</span>
      </div>

      <!-- DISCOUNT -->
      ${discountAmount > 0
        ? `
        <div class="summary-row">
          <span>Discount</span>
          <span class="discount-percentage">
            ${invoice?.Discount_Type === "percentage"
          ? `${invoice.Discount}% ₹${discountAmount.toFixed(2)}`
          : `₹${discountAmount.toFixed(2)}`
        }
          </span>
        </div>
        `
        : ``
      }

      <!-- COUPON DISCOUNT -->
      ${couponDiscount > 0
        ? `
        <div class="summary-row">
          <span>Coupon Discount&nbsp;</span>
          <span class="discount-percentage">
            ${invoice?.Coupon_Discount_Type === "PERCENT"
          ? `${String(invoice?.Coupon_Discount_Value).padStart(2, " ")}% ₹${couponDiscount.toFixed(2)}`
          : `₹${couponDiscount.toFixed(2)}`
        }
          </span>
        </div>
        `
        : ``
      }

      <!-- DELIVERY CHARGES -->
      ${deliveryCharges > 0
        ? `
        <div class="summary-row">
          <span>Delivery Charges</span>
          <span>₹${deliveryCharges.toFixed(2)}</span>
        </div>
        `
        : ``
      }

      <!-- SERVICE / DINE-IN CHARGE -->
      ${Number(invoice?.Service_Charge || 0) > 0
        ? `
        <div class="summary-row">
          <span>
            ${originalOrderType === "pre-book"
          ? "Service Charge"
          : "Dine-In Charge"
        }&nbsp;
          </span>
          <span class="service-percentage">
            ${invoice?.Service_Charge_Type === "percentage"
          ? `${String(invoice.Service_Charge).padStart(2, " ")}% ₹${Number(invoice?.Service_Charge_Amount || 0).toFixed(2)}`
          : `₹${Number(invoice?.Service_Charge_Amount || 0).toFixed(2)}`
        }
          </span>
        </div>
        `
        : ``
      }

      <!-- TAXABLE AMOUNT -->
      ${hasGST ? `
  <div class="summary-row">
    <span>Taxable Amount</span>
    <span>₹${taxableAmount.toFixed(2)}</span>
  </div>

  ${taxBreakdown.map((tax) => `
    <div class="summary-row">
      <span>${tax.label}</span>
      <span>₹${tax.amount.toFixed(2)}</span>
    </div>
  `).join("")}
` : ""}

     <!-- TOTAL BEFORE ROUND OFF -->

<div class="summary-row ${!isNewBill ? "total" : ""}">
  <span>TOTAL</span>
   <span>₹${amountBeforeRoundOff.toFixed(2)}</span>
 
</div>

<!-- ROUND OFF AND GRAND TOTAL: NEW BILLS ONLY -->
${isNewBill
        ? `
    <div class="summary-row">
      <span>Round Off</span>
      <span>
      ${roundOff < 0 ? "-₹" : "₹"}${Math.abs(roundOff).toFixed(2)}
       
      </span>
    </div>

    <div class="summary-row total">
      <span>GRAND TOTAL</span>
      <span>₹${grandTotal.toFixed(2)}</span>
   
    </div>
  `
        : ""
      }

    </div>

    <div class="footer">
      <b>THANK YOU!</b><br/>
      Please Visit Again
    </div>

  </div>
</body>
</html>`;

    /* -------- SILENT PRINT -------- */
    const iframe = document.createElement("iframe");
    iframe.style.display = "none";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(html);
    doc.close();

    iframe.onload = () => iframe.contentWindow.print();

    setTimeout(() => document.body.removeChild(iframe), 1000);
  };




  const printBillViaCleanter = async (data) => {
    try {
      if (!data) {
        throw new Error("Invoice data is unavailable.");
      }

      const {
        invoice,
        order,
        items = [],
        tables = [],
        orderType,
        originalOrderType,
      } = data;

      // const subtotal = Number(
      //   invoice?.Sub_Total ?? order?.Sub_Total ?? 0
      // );

      // const discountAmount = getActualDiscountAmount(
      //   invoice,
      //   subtotal
      // );
      const subtotal = Number(invoice?.Sub_Total || 0);

      const discountAmount = Number(invoice?.Discount_Amount || 0);

      const couponDiscount = Number(
        invoice?.Coupon_Discount_Amount || 0
      );

      const deliveryCharges =
        orderType === "takeaway"
          ? Number(invoice?.Delivery_Charges || 0)
          : 0;

      const {
        taxableAmount,
        taxBreakdown,
        hasGST,
      } = getSavedTaxDetails(invoice);
      const amountBeforeRoundOff = Number(
        invoice?.Amount ?? invoice?.Final_Amount ?? 0
      );

      const roundOff =
        invoice?.Round_Off == null
          ? null
          : Number(invoice.Round_Off);

      const grandTotal = Number(
        invoice?.Final_Amount ?? invoice?.Amount ?? 0
      );

      const isNewBill =
        invoice?.Final_Amount != null &&
        invoice?.Round_Off != null;

      const getCurrentDate = () => new Date().toLocaleDateString("en-GB");

      const getCurrentTime = () =>
        new Date().toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        });

      const tableNames =
        orderType === "dine" && tables.length
          ? tables.map((table) => table.Table_Name).join(", ")
          : "TAKEAWAY";

      const content = [];

      // HEADER
      content.push({
        type: "text",
        text: "HELLO GUYS",
        align: "center",
        bold: true,
        size: "large",
      });

      content.push({
        type: "text",
        text: "Ph: +91 9903106989",
        align: "center",
      });

      content.push({
        type: "text",
        text: "Address: Shakuntala Park, Kolkata 700061",
        align: "center",
      });

      content.push({
        type: "text",
        text: "FSSAI No: 12826019000014",
        align: "center",
      });
      if (hasGST) {
        content.push({
          type: "text",
          text: "GSTIN: 19XXXXXXXXXXXXX",
          align: "center",
        });
      }

      content.push({ type: "divider" });

      // CUSTOMER DETAILS
      if (invoice?.Customer_Name) {
        content.push({
          type: "row",
          left: "Customer:",
          right: invoice.Customer_Name,
        });
      }

      if (invoice?.Customer_Phone) {
        content.push({
          type: "row",
          left: "Phone:",
          right: invoice.Customer_Phone,
        });
      }

      content.push({ type: "divider" });

      // ORDER TYPE AND TABLE
      content.push({
        type: "text",
        text: orderType === "dine" ? "DINE-IN" : "TAKEAWAY",
        align: "center",
        bold: true,
      });

      if (orderType === "dine") {
        content.push({
          type: "text",
          text: `TABLE: ${tableNames}`,
          align: "center",
          bold: true,
        });
      }

      content.push({
        type: "row",
        left: `Date: ${getCurrentDate()}`,
        right: getCurrentTime(),
      });

      content.push({
        type: "row",
        left: "Invoice:",
        right: invoice?.Invoice_Id ?? "-",
      });

      content.push({ type: "divider" });

      // ITEMS
      content.push({
        type: "row",
        left: "ITEM / QTY",
        right: "AMT",
        bold: true,
      });

      (items || []).forEach((item) => {
        content.push({
          type: "row",
          left: `${item?.Item_Name || ""} x${Number(item?.Quantity || 0)}`,
          right: `Rs.${Number(item?.Amount || 0).toFixed(2)}`,
        });
      });

      content.push({ type: "divider" });

      // SUBTOTAL
      content.push({
        type: "row",
        left: "Subtotal",
        right: `₹${subtotal.toFixed(2)}`,
      });

      // MANUAL DISCOUNT
      if (discountAmount > 0) {
        content.push({
          type: "row",
          left: "Discount",
          right:
            invoice?.Discount_Type === "percentage"
              ? `${invoice.Discount}% ₹${discountAmount.toFixed(2)}`
              : `₹${discountAmount.toFixed(2)}`,
        });
      }

      // COUPON DISCOUNT
      if (couponDiscount > 0) {
        content.push({
          type: "row",
          left: "Coupon Discount",
          right:
            invoice?.Coupon_Discount_Type === "PERCENT"
              ? `${invoice?.Coupon_Discount_Value}% Rs.${couponDiscount.toFixed(2)}`
              : `₹${couponDiscount.toFixed(2)}`,
        });
      }

      // DELIVERY CHARGES
      if (deliveryCharges > 0) {
        content.push({
          type: "row",
          left: "Delivery Charges",
          right: `₹${deliveryCharges.toFixed(2)}`,
        });
      }

      // SERVICE / DINE-IN CHARGE
      if (Number(invoice?.Service_Charge || 0) > 0) {
        content.push({
          type: "row",
          left:
            originalOrderType === "pre-book"
              ? "Service Charge"
              : "Dine-In Charge",
          right:
            invoice?.Service_Charge_Type === "percentage"
              ? `${invoice.Service_Charge}% Rs.${Number(
                invoice?.Service_Charge_Amount || 0
              ).toFixed(2)}`
              : `₹${Number(invoice?.Service_Charge_Amount || 0).toFixed(2)}`,
        });
      }

      // TAXABLE AMOUNT
      if (hasGST) {
        content.push({
          type: "row",
          left: "Taxable Amount",
          right: `₹${taxableAmount.toFixed(2)}`,
        });

        taxBreakdown.forEach((tax) => {
          content.push({
            type: "row",
            left: tax.label,
            right: `₹${tax.amount.toFixed(2)}`,
          });
        });
      }

      // TOTAL
      // TOTAL
      content.push({ type: "divider" });

      content.push({
        type: "row",
        left: "TOTAL",
        right: `₹${amountBeforeRoundOff.toFixed(2)}`,

        bold: !isNewBill,
      });

      // ROUND OFF AND GRAND TOTAL: NEW BILLS ONLY
      if (isNewBill) {
        content.push({
          type: "row",
          left: "Round Off",
          right: `${roundOff < 0 ? "-₹" : "₹"}${Math.abs(roundOff).toFixed(2)}`,


        });

        content.push({
          type: "row",
          left: "GRAND TOTAL",
          right: `₹${grandTotal.toFixed(2)}`,

          bold: true,
        });
      }

      // FOOTER
      content.push({ type: "divider" });

      content.push({
        type: "text",
        text: "THANK YOU!",
        align: "center",
        bold: true,
      });

      content.push({
        type: "text",
        text: "Please Visit Again",
        align: "center",
      });

      content.push({ type: "feed", lines: 3 });

      await printViaCleanter(content);
    } catch (error) {
      console.error("Cleanter bill print error:", error);
      throw error;
    }
  };


  const handleInvoiceDelete = async () => {
    try {
      await deleteInvoice({
        Invoice_Id: selectedInvoice.Invoice_Id,
        orderType: selectedInvoice.orderType, // "dine" | "takeaway"
      }).unwrap();

      toast.success("Invoice deleted");
      setShowDeleteConfirmation(false);
      dispatch(orderApi.util.invalidateTags(["Order"]));
    } catch (err) {
      console.error(err);
      toast.error("Invoice deletion failed");
    }
  };

  const handleDeliveryStatus = async (order, Delivery_Status, orderType) => {
    if (!order || !orderType) return;
    console.log("handleDeliveryStatus", order, Delivery_Status, orderType);
    const payload = {
      orderType: "takeaway",
      Takeaway_Order_Id: order.Takeaway_Order_Id,
      Delivery_Status,
    };
    console.log(payload);
    try {
      const res = await updateTakeawayAndDineInDeliveryStatus(payload).unwrap();

      toast.success(res.message || "Status updated successfully!");
      console.log("✅ Status updated:", res);
    } catch (error) {
      console.error("❌ Failed to update delivery status", error);
      toast.error("Failed to update delivery status");
    }
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "paid":
        return "#4CAF50";
      case "pending":
        return "#ff9800";
      case "cancelled":
        return "#f44336";
      case "completed":
        return "#4CAF50";
      default:
        return "#9e9e9e";
    }
  };

  const toggleExpand = (invoiceId) => {
    setExpandedInvoice(expandedInvoice === invoiceId ? null : invoiceId);
  };

  const InvoiceCard = memo(({ data }) => {
    // const isTakeawayOrDineInDelivered =
    //   data?.order?.Delivery_Status?.toLowerCase() === "delivered";
    console.log(data, "invoice card memo")
    const isTakeaway = data?.orderType === "takeaway";

    const deliveryStatus =
      data?.order?.Delivery_Status?.toLowerCase() || "pending";

    const isDelivered = isTakeaway && deliveryStatus === "delivered";
    const isExpanded = expandedInvoice === data.invoice.Invoice_Id;
    // const taxBreakdown = getTaxBreakdown(
    //   data?.invoice?.Tax_Type,
    //   data?.invoice?.Tax_Amount
    // );
    console.log(data);
    const invoice = data?.invoice;
    const amountBeforeRoundOff = Number(
      invoice?.Amount ?? invoice?.Final_Amount ?? 0
    );

    const roundOff =
      invoice?.Round_Off == null
        ? null
        : Number(invoice.Round_Off);

    const grandTotal = Number(
      invoice?.Final_Amount ?? invoice?.Amount ?? 0
    );
    // const subtotal = Number(
    //   invoice?.Sub_Total ?? data?.order?.Sub_Total ?? 0
    // );

    // const discountAmount = getActualDiscountAmount(
    //   invoice,
    //   subtotal
    // );
    const subtotal = Number(invoice?.Sub_Total || 0);

    const discountAmount = Number(invoice?.Discount_Amount || 0);

    const couponDiscount = Number(
      invoice?.Coupon_Discount_Amount || 0
    );

    const deliveryCharges =
      isTakeaway
        ? Number(invoice?.Delivery_Charges || 0)
        : 0;

    const serviceCharge = Number(
      invoice?.Service_Charge_Amount || 0
    );

    const {
      taxableAmount,
      taxBreakdown,
      hasGST,
    } = getSavedTaxDetails(invoice);
    return (
      <div
        style={{
          backgroundColor: isDelivered ? "#e9ffea" : "#fff",
          borderRadius: "8px",
          overflow: "hidden",
          marginBottom: "10px",
          border: isDelivered
            ? "1px solid #22c55e"
            : "1px solid #e5e7eb",
          transition: "all 0.2s ease",
        }}

      >
        <div
          style={{
            padding: "16px",
            cursor: "pointer",
            backgroundColor: isDelivered ? "#e9ffea" : "#fff",

            //backgroundColor: isTakeawayOrDineInDelivered ? "#e9ffea" : "#fff ",

            transition: "background-color 0.2s",
          }}
        >
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-3 gap-2">
            {/* LEFT: PRE ORDER TITLE */}
            <div className="flex items-center justify-center sm:items-left">
              {data?.originalOrderType === "pre-book" && (
                <h6
                  className="text-2xl font-bold uppercase"
                  style={{
                    color: "#ebb811", // 🟣 Pre Order
                  }}
                >
                  PRE ORDER
                </h6>
              )}
            </div>

            {/* RIGHT: ACTION BUTTONS */}
            <div className="flex flex-wrap gap-2 justify-end items-end">
              {/* DELETE — ADMIN ONLY */}
              {userMe?.user.role === "admin" && (
                <div className="flex gap-2">
                  <Trash2
                    onClick={() => {
                      setSelectedInvoice({
                        Invoice_Id: data.invoice.Invoice_Id,
                        orderType: data.invoice.orderType, // "dine" | "takeaway"
                      });
                      setShowDeleteConfirmation(true);
                    }}
                    style={{
                      cursor: "pointer",
                      backgroundColor: "transparent",
                      color: "#ff0000",
                    }}
                  />
                </div>
              )}

              {/* TAKEAWAY DELIVERY STATUS */}
              {/* {data?.orderType === "takeaway" && (
                <button
                  type="button"
                  disabled={data?.order?.Delivery_Status === "delivered"}
                  style={{
                    backgroundColor:
                      data?.order?.Delivery_Status === "pending"
                        ? "#7e89eeff"
                        : "#4CAF50",
                    whiteSpace: "nowrap",
                  }}
                  onClick={() => {
                    const nextStatus =
                      data?.order?.Delivery_Status === "pending"
                        ? "delivered"
                        : "pending";

                    handleDeliveryStatus(
                      {
                        Order_Id: data?.order?.Order_Id,
                        Takeaway_Order_Id: data?.order?.Takeaway_Order_Id,
                      },
                      nextStatus,
                      data?.orderType,
                    );
                  }}
                  className="px-2 py-1 text-sm font-semibold text-white
                   cursor-pointer sm:px-3 sm:py-1 sm:text-xs"
                >
                  {data?.order?.Delivery_Status === "pending"
                    ? "Pending"
                    : "Delivered"}
                </button>
              )} */}
              {isTakeaway && data?.originalOrderType !== "pre-book" && (
                <button
                  type="button"
                  disabled={deliveryStatus === "delivered"}
                  style={{
                    backgroundColor:
                      deliveryStatus === "pending" ? "#7e89eeff" : "#16a34a",
                    whiteSpace: "nowrap",
                    opacity: deliveryStatus === "delivered" ? 1 : 1,
                    cursor:
                      deliveryStatus === "delivered" ? "default" : "pointer",
                  }}
                  onClick={() => {
                    if (deliveryStatus === "delivered") return;

                    handleDeliveryStatus(
                      {
                        Takeaway_Order_Id: data?.order?.Takeaway_Order_Id,
                      },
                      "delivered",
                      data?.orderType,
                    );
                  }}
                  className="px-2 py-1 text-sm font-semibold text-white rounded sm:px-3 sm:py-1 sm:text-xs"
                >
                  {deliveryStatus === "pending" ? "Pending" : "Delivered"}
                </button>
              )}

              {/* PRINT KOT */}
              {data?.originalOrderType !== "pre-book" &&
                (data?.orderType === "takeaway" ||
                  data?.orderType === "dine") && (
                  <button
                    type="button"
                    style={{ backgroundColor: "#ffa600", whiteSpace: "nowrap" }}
                    onClick={async () => {
                      if (isMobileDevice()) {
                        try {
                          await checkCleanterReady();

                          await printKOTViaCleanter(
                            data.kitchens,
                            data.orderType,
                            data.tables,
                          );

                          toast.success("KOT printed successfully!");
                        } catch (error) {
                          console.error("Mobile KOT printing failed:", error);

                          toast.error(
                            error?.message ||
                            "Failed to print KOT using Cleanter.",
                          );
                        }
                      } else {
                        printKOTInvoice(
                          data.kitchens,
                          data.orderType,
                          data.tables,
                        );
                      }
                    }}
                    className="px-2 py-1 text-sm font-semibold text-white
               cursor-pointer sm:px-3 sm:py-1 sm:text-xs"
                  >
                    Print KOT
                  </button>
                )}

              {/* PRINT BILL */}
              {(data?.orderType === "takeaway" ||
                data?.orderType === "dine") && (
                  <button
                    type="button"
                    style={{ backgroundColor: "#ff0000", whiteSpace: "nowrap" }}
                    onClick={async () => {
                      if (isMobileDevice()) {
                        try {
                          await checkCleanterReady();

                          await printBillViaCleanter(data);

                          toast.success("Bill printed successfully!");
                        } catch (error) {
                          console.error("Mobile bill printing failed:", error);

                          toast.error(
                            error?.message ||
                            "Failed to print bill using Cleanter.",
                          );
                        }
                      } else {
                        printBillInvoice(data);
                      }
                    }}
                    className="px-2 py-1 text-sm font-semibold text-white
                   cursor-pointer sm:px-3 sm:py-1 sm:text-xs"
                  >
                    Print Bill
                  </button>
                )}
            </div>
          </div>

          <div
            className="
    grid
    grid-cols-3
    
    gap-y-3
    sm:grid-cols-6
    
    sm:gap-y-0
    items-center
  "
          >
            {/* Invoice ID */}
            <div style={{ marginBottom: "10px" }}>
              <div
                style={{ display: "flex", alignItems: "center", gap: "8px" }}
              >
                <FileText size={20} style={{ color: "#ff0000" }} />
                <div>
                  <div
                    style={{
                      fontSize: "12px",
                      fontWeight: "bold",
                      color: "#333",
                    }}
                  >
                    {data.invoice.Invoice_Id}
                  </div>
                </div>
              </div>
            </div>

            {/* Date */}
            <div style={{ marginBottom: "10px" }}>
              <div
                style={{ display: "flex", alignItems: "center", gap: "8px" }}
              >
                <Calendar size={18} style={{ color: "#666" }} />
                <div style={{ fontSize: "12px", color: "#666" }}>
                  {formatDate(data?.invoice?.Invoice_Date)}
                </div>
              </div>
            </div>

            {/* Status */}
            <div
              className="grid justify-items-end sm:justify-items-start"
              style={{ marginBottom: "10px" }}
            >
              <span
                style={{
                  backgroundColor: getStatusColor(data?.order?.Status),
                  color: "#fff",
                  padding: "6px 14px",
                  borderRadius: "20px",
                  fontSize: "12px",
                  fontWeight: "bold",
                  textTransform: "uppercase",
                  display: "inline-block",
                }}
              >
                {data?.order?.Status === "completed"
                  ? "Paid"
                  : data?.order?.Status}
              </span>
            </div>

            {/* Customer Info */}
            <div style={{ marginBottom: "10px" }}>
              <div
                style={{ display: "flex", alignItems: "center", gap: "8px" }}
              >
                <User size={18} style={{ color: "#666" }} />
                <div style={{ fontSize: "12px", color: "#666" }}>
                  <span>{data?.invoice?.Customer_Name}</span>
                  <span> - {data?.invoice?.Customer_Phone}</span>
                </div>
              </div>
            </div>

            {/* Tables (COLUMN ALWAYS EXISTS) */}
            <div
              style={{
                marginBottom: "10px",
                visibility: data?.orderType === "dine" ? "visible" : "hidden",
              }}
            >
              {data?.orderType === "dine" && data?.tables && (
                <div
                  style={{ display: "flex", alignItems: "center", gap: "8px" }}
                >
                  <Table2 size={18} style={{ color: "#666" }} />
                  <div style={{ fontSize: "12px", color: "#666" }}>
                    {data.tables.map((t) => t.Table_Name).join(", ")}
                  </div>
                </div>
              )}
            </div>

            {/* Amount */}
            <div
              className="flex justify-end gap-2"
              style={{ marginBottom: "10px" }}
            >
              <div style={{ textAlign: "right" }}>
                <div
                  style={{
                    fontSize: "16px",
                    fontWeight: "bold",
                    color: "#ff0000",
                  }}
                >
                  {/* ₹{parseFloat(data?.invoice?.Amount).toFixed(2)} */}
                  ₹{grandTotal.toFixed(2)}
                </div>
                <div style={{ fontSize: "12px", color: "#666" }}>
                  {data.items?.length || 0} items
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                {isExpanded ? (
                  <ChevronUp
                    onClick={() => toggleExpand(data?.invoice?.Invoice_Id)}
                  />
                ) : (
                  <ChevronDown
                    onClick={() => toggleExpand(data?.invoice?.Invoice_Id)}
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* EXPANDED DETAILS */}
        {isExpanded && (
          <div style={{ padding: "16px", backgroundColor: "#fff" }}>
            {/* Items Table */}
            <div style={{ marginBottom: "20px" }}>
              <h5
                style={{
                  fontSize: "16px",
                  fontWeight: "bold",
                  marginBottom: "15px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <ShoppingCart size={18} style={{ color: "#ff0000" }} />
                Order Items
              </h5>

              <div style={{ overflowX: "auto" }}>
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    fontSize: "14px",
                  }}
                >
                  <thead>
                    <tr style={{ backgroundColor: "#f5f5f5" }}>
                      <th
                        style={{
                          padding: "12px",
                          textAlign: "left",
                          borderBottom: "2px solid #ddd",
                        }}
                      >
                        Item Name
                      </th>
                      <th
                        style={{
                          padding: "12px",
                          textAlign: "center",
                          borderBottom: "2px solid #ddd",
                        }}
                      >
                        Quantity
                      </th>
                      <th
                        style={{
                          padding: "12px",
                          textAlign: "right",
                          borderBottom: "2px solid #ddd",
                        }}
                      >
                        Price
                      </th>
                      <th
                        style={{
                          padding: "12px",
                          textAlign: "right",
                          borderBottom: "2px solid #ddd",
                        }}
                      >
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.items?.map((item, idx) => {
                      const itemPrice = Number(item?.Price || 0);
                      const quantity = Number(item?.Quantity || 0);

                      const priceIncludingGST =
                        item?.Item_Price != null
                          ? Number(item.Item_Price)
                          : null;


                      return (
                        <tr
                          key={idx}
                          style={{ borderBottom: "1px solid #f0f0f0" }}
                        >
                          <td style={{ padding: "12px", fontWeight: "500" }}>
                            {item?.Item_Name}
                          </td>

                          <td style={{ padding: "12px", textAlign: "center" }}>
                            {quantity}
                          </td>

                          <td style={{ padding: "12px", textAlign: "right" }}>
                            ₹{itemPrice.toFixed(2)}

                            {hasGST && (
                              <div style={{ fontSize: "11px", color: "#16a34a" }}>
                                Incl. GST: ₹{priceIncludingGST.toFixed(2)}
                              </div>
                            )}
                          </td>

                          <td
                            style={{
                              padding: "12px",
                              textAlign: "right",
                              fontWeight: "bold",
                            }}
                          >
                            ₹{Number(item?.Amount || 0).toFixed(2)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Summary */}
            <div
              className="flex justify-center sm:justify-end"
              style={{
                display: "flex",
                borderTop: "2px solid #e0e0e0",
                paddingTop: "15px",
              }}
            >
              <div
                style={{
                  minWidth: "220px",
                  width: "100%",
                  maxWidth: "360px", // 👈 prevents overflow on small screens
                }}
              >
                {/* SUBTOTAL */}
                <div className="flex justify-between py-2 text-sm">
                  <span className="text-gray-600">Subtotal:</span>
                  <span>₹{subtotal.toFixed(2)}</span>
                </div>

                {/* DISCOUNT */}
                {discountAmount > 0 && (
                  <div className="flex justify-between py-2 text-sm">
                    <span className="text-gray-600">
                      Discount
                      {invoice?.Discount_Type === "percentage"
                        ? ` (${invoice?.Discount}%)`
                        : ""}
                    </span>
                    <span>
                      ₹{discountAmount.toFixed(2)}
                    </span>
                  </div>
                )}

                {/* COUPON DISCOUNT */}
                {couponDiscount > 0 && (
                  <div className="flex justify-between py-2 text-sm">
                    <span className="text-gray-600">
                      Coupon Discount
                    </span>
                    <span>- ₹{couponDiscount.toFixed(2)}</span>
                  </div>
                )}

                {/* DELIVERY CHARGES */}
                {deliveryCharges > 0 && (
                  <div className="flex justify-between py-2 text-sm">
                    <span className="text-gray-600">Delivery Charges:</span>
                    <span>₹{deliveryCharges.toFixed(2)}</span>
                  </div>
                )}

                {/* SERVICE CHARGE */}
                {serviceCharge > 0 && (
                  <div className="flex justify-between py-2 text-sm">
                    <span className="text-gray-600">
                      {data?.originalOrderType === "pre-book"
                        ? "Service Charge:"
                        : "Dine-In Charge:"}
                    </span>
                    <span>₹{serviceCharge.toFixed(2)}</span>
                  </div>
                )}

                {/* TAXABLE AMOUNT */}
                {hasGST && (
                  <>
                    {/* TAXABLE AMOUNT */}
                    <div className="flex justify-between py-2 text-sm font-semibold border-t border-gray-200">
                      <span>Taxable Amount:</span>
                      <span>₹{taxableAmount.toFixed(2)}</span>
                    </div>

                    {/* CGST / SGST */}
                    {taxBreakdown.map((tax) => (
                      <div
                        key={tax.label}
                        className="flex justify-between py-2 text-sm"
                      >
                        <span className="text-gray-600">{tax.label}:</span>
                        <span>₹{tax.amount.toFixed(2)}</span>
                      </div>
                    ))}
                  </>
                )}

                {/* TOTAL */}
                {/* <div
                  className="flex justify-between py-3 text-lg font-bold"
                  style={{
                    borderTop: "2px solid #ff0000",
                    marginTop: "8px",
                  }}
                >
                  <span>Total:</span>
                  <span className="text-red-600">
                    ₹{Number(invoice?.Amount || 0).toFixed(2)}
                  </span>
                </div> */}
                {/* TOTAL BEFORE ROUND OFF */}
                <div className="flex justify-between py-2 text-sm font-semibold">
                  <span>Total:</span>
                  <span>₹{amountBeforeRoundOff.toFixed(2)}</span>
                  {/* <span>₹{amountBeforeRoundOff.toFixed(3)}</span> */}
                </div>

                {/* ROUND OFF */}
                {roundOff !== null && (
                  <div className="flex justify-between py-2 text-sm">
                    <span className="text-gray-600">Round Off:</span>
                    <span>
                      {roundOff < 0 ? "-₹" : "₹"}
                      {Math.abs(roundOff).toFixed(2)}
                      {/* {Math.abs(roundOff).toFixed(3)} */}
                    </span>
                  </div>
                )}

                {/* GRAND TOTAL */}
                <div
                  className="flex justify-between py-3 text-lg font-bold"
                  style={{
                    borderTop: "2px solid #ff0000",
                    marginTop: "8px",
                  }}
                >
                  <span>Grand Total:</span>
                  <span className="text-red-600">
                    ₹{grandTotal.toFixed(2)}


                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  });
  // console.log(filteredInvoices)
  // return (
  //   <>
  //     <div className="sb2-2-3">
  //       <div className="row" style={{ margin: "0px" }}>
  //         <div className="col-md-12">
  //           <div style={{ padding: "20px" }} className="box-inn-sp">
  //             <div className="inn-title w-full">
  //               <div
  //                 className="
  //     flex flex-col
  //     lg:flex-row 
  //     lg:items-center 
  //     lg:justify-between 
  //     gap-4
  //   "
  //               >
  //                 {/* LEFT + CENTER grouped for desktop */}
  //                 <div
  //                   className="
  //       flex flex-col 
  //       items-center 
  //       text-center 
  //       gap-2 
  //       flex-1
  //       sm:ml-56
  //     "
  //                 >
  //                   {/* Title */}
  //                   <h3 className="text-lg font-semibold">DAILY REPORT</h3>

  //                   {/* Total invoices */}
  //                   <h4 className="text-uppercase mt-2 text-gray-700">
  //                     Total Invoices:{" "}
  //                     {allInvoicesAndOrderEachDay?.totalInvoices}
  //                   </h4>
  //                 </div>

  //                 {/* SEARCH (Desktop Right) */}

  //                 <div className="w-full lg:w-56">
  //                   <input
  //                     type="text"
  //                     placeholder="Search ..."
  //                     value={searchTerm}
  //                     onChange={(e) => setSearchTerm(e.target.value)}
  //                     className="w-full"
  //                   />
  //                 </div>

  //                 {/* SEARCH (Mobile full width) */}
  //               </div>
  //             </div>

  //             <div
  //               style={{ padding: "20px", backgroundColor: "#f1f1f19d" }}
  //               className="tab-inn"
  //             >
  //               <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
  //                 {/* LEFT COLUMN - DINE IN INVOICES */}

  //                 <div>
  //                   <div className="flex justify-center items-center mb-4">
  //                     <h4 className="text-2xl font-bold uppercase">
  //                       Dine-In Invoices
  //                     </h4>
  //                   </div>

  //                   {/* 🔥 Loading State */}
  //                   {isLoadingAllInvoicesAndOrderEachDay ||
  //                     isFetchingAllInvoicesAndOrderEachDay ? (
  //                     <div>
  //                       {[...Array(5)].map((_, i) => (
  //                         <InvoiceSkeleton key={i} />
  //                       ))}
  //                     </div>
  //                   ) : dineInvoices?.length > 0 ? (
  //                     /* 🔥 DATA EXISTS */
  //                     <div>
  //                       {dineInvoices.map((data) => (
  //                         <InvoiceCard
  //                           key={data.invoice.Invoice_Id}
  //                           data={data}
  //                         />
  //                       ))}
  //                     </div>
  //                   ) : (
  //                     /* 🔥 EMPTY STATE */
  //                     <div
  //                       style={{
  //                         textAlign: "center",
  //                         padding: "60px 20px",
  //                         backgroundColor: "#fff",
  //                         borderRadius: "8px",
  //                       }}
  //                       className="flex justify-center items-center"
  //                     >
  //                       <FileText
  //                         size={48}
  //                         style={{ color: "#ccc", marginBottom: "16px" }}
  //                       />
  //                       <p style={{ fontSize: "16px", color: "#999" }}>
  //                         No table invoices found
  //                       </p>
  //                     </div>
  //                   )}
  //                 </div>

  //                 {/* RIGHT COLUMN - TAKEAWAY INVOICES */}

  //                 <div>
  //                   <div className="flex justify-center items-center mb-4">
  //                     <h4 className="text-2xl font-bold uppercase">
  //                       Takeaway Invoices
  //                     </h4>
  //                   </div>

  //                   {isLoadingAllInvoicesAndOrderEachDay ||
  //                     isFetchingAllInvoicesAndOrderEachDay ? (
  //                     /* 🔥 LOADING STATE */
  //                     <div>
  //                       {[...Array(5)].map((_, i) => (
  //                         <InvoiceSkeleton key={i} />
  //                       ))}
  //                     </div>
  //                   ) : takeAwayInvoices?.length > 0 ? (
  //                     /* 🔥 DATA EXISTS */
  //                     <div>
  //                       {takeAwayInvoices.map((data) => (
  //                         <InvoiceCard
  //                           key={data.invoice.Invoice_Id}
  //                           data={data}
  //                         />
  //                       ))}
  //                     </div>
  //                   ) : (
  //                     /* 🔥 EMPTY STATE */
  //                     <div
  //                       style={{
  //                         textAlign: "center",
  //                         padding: "60px 20px",
  //                         backgroundColor: "#fff",
  //                         borderRadius: "8px",
  //                       }}
  //                       className="flex justify-center items-center"
  //                     >
  //                       <FileText
  //                         size={48}
  //                         style={{ color: "#ccc", marginBottom: "16px" }}
  //                       />
  //                       <p style={{ fontSize: "16px", color: "#999" }}>
  //                         No takeaway invoices found
  //                       </p>
  //                     </div>
  //                   )}
  //                 </div>
  //               </div>

  //               <div className="flex justify-center align-center p-4">
  //                 <div className="flex items-center space-x-2 flex-wrap justify-center">
  //                   {/* PREVIOUS */}
  //                   <button
  //                     type="button"
  //                     onClick={() => handlePreviousPage()}
  //                     disabled={page === 1}
  //                     className={`px-3 py-1 bg-gray-200 hover:bg-gray-300 rounded
  //       ${page === 1 ? "opacity-50 " : ""}
  //     `}
  //                   >
  //                     ← Previous
  //                   </button>

  //                   {/* PAGE NUMBERS — HIDE ON SMALL SCREENS */}
  //                   <div
  //                     style={{ marginRight: "0px" }}
  //                     className="hidden sm:flex space-x-2"
  //                   >
  //                     {(() => {
  //                       const totalPages =
  //                         allInvoicesAndOrderEachDay?.totalPages || 1;
  //                       const maxVisible = 5; // how many pages around current
  //                       const pages = [];

  //                       let start = Math.max(1, page - 2);
  //                       let end = Math.min(totalPages, page + 2);

  //                       // Adjust if near start
  //                       if (page <= 3) {
  //                         end = Math.min(totalPages, maxVisible);
  //                       }

  //                       // Adjust if near end
  //                       if (page > totalPages - 3) {
  //                         start = Math.max(1, totalPages - maxVisible + 1);
  //                       }

  //                       // First page + dots
  //                       if (start > 1) {
  //                         pages.push(
  //                           <button
  //                             key={1}
  //                             onClick={() => handlePageChange(1)}
  //                             className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300"
  //                           >
  //                             1
  //                           </button>,
  //                         );

  //                         if (start > 2) {
  //                           pages.push(
  //                             <span key="start-dots" className="px-2">
  //                               ...
  //                             </span>,
  //                           );
  //                         }
  //                       }

  //                       // Middle pages
  //                       for (let i = start; i <= end; i++) {
  //                         pages.push(
  //                           <button
  //                             key={i}
  //                             onClick={() => handlePageChange(i)}
  //                             className={`px-3 py-1 rounded ${page === i
  //                               ? "bg-[#ff0000] text-white"
  //                               : "bg-gray-200 hover:bg-gray-300"
  //                               }`}
  //                           >
  //                             {i}
  //                           </button>,
  //                         );
  //                       }

  //                       // Last page + dots
  //                       if (end < totalPages) {
  //                         if (end < totalPages - 1) {
  //                           pages.push(
  //                             <span key="end-dots" className="px-2">
  //                               ...
  //                             </span>,
  //                           );
  //                         }

  //                         pages.push(
  //                           <button
  //                             key={totalPages}
  //                             onClick={() => handlePageChange(totalPages)}
  //                             className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300"
  //                           >
  //                             {totalPages}
  //                           </button>,
  //                         );
  //                       }

  //                       return pages;
  //                     })()}
  //                   </div>

  //                   {/* CURRENT PAGE — ONLY ON SMALL SCREENS */}
  //                   <div className="sm:hidden px-3 py-1 bg-gray-100 rounded text-sm">
  //                     Page {page} /{" "}
  //                     {allInvoicesAndOrderEachDay?.totalPages || 1}
  //                   </div>

  //                   {/* NEXT */}
  //                   <button
  //                     type="button"
  //                     onClick={() => handleNextPage()}
  //                     disabled={
  //                       page === allInvoicesAndOrderEachDay?.totalPages ||
  //                       allInvoicesAndOrderEachDay?.totalPages === 0
  //                     }
  //                     className={`px-3 py-1 bg-gray-200 hover:bg-gray-300 rounded
  //       ${page === allInvoicesAndOrderEachDay?.totalPages ||
  //                         allInvoicesAndOrderEachDay?.totalPages === 0
  //                         ? "opacity-50 "
  //                         : ""
  //                       }
  //     `}
  //                   >
  //                     Next →
  //                   </button>
  //                 </div>
  //               </div>
  //             </div>
  //           </div>
  //         </div>
  //       </div>
  //     </div>

  //     {showDeleteConfirmation && (
  //       <DeleteFoodItemModal
  //         title="Are you sure you want to delete Invoice?"
  //         description={`Invoice #${selectedInvoice.Invoice_Number} will be deleted`}
  //         onClose={() => setShowDeleteConfirmation(false)}
  //         onConfirm={handleInvoiceDelete}
  //         isLoading={isInvoiceDeleting}
  //       />
  //     )}
  //   </>
  // );

return (
  <>
    <div className="sb2-2-3">
      <div className="row" style={{ margin: "0px" }}>
        <div className="col-md-12">
          <div style={{ padding: "20px" }} className="box-inn-sp">

            {/* HEADER */}
            <div className="inn-title w-full">
              <div
                className="
                  flex flex-col
                  lg:flex-row
                  lg:items-center
                  lg:justify-between
                  gap-4
                "
              >
                {/* TITLE */}
                <div
                  className="
                    flex flex-col
                    items-center
                    text-center
                    gap-2
                    flex-1
                    sm:ml-56
                  "
                >
                  <h3 className="text-lg font-semibold">
                    DAILY REPORT
                  </h3>

                  <h4 className="text-uppercase mt-2 text-gray-700">
                    Total Invoices:{" "}
                    {allInvoicesAndOrderEachDay?.totalInvoices}
                  </h4>
                </div>

                {/* SEARCH */}
                <div className="w-full lg:w-56">
                  <input
                    type="text"
                    placeholder="Search ..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full"
                  />
                </div>
              </div>
            </div>

            {/* MAIN CONTENT */}
            <div
              style={{
                padding: "20px",
                backgroundColor: "#f1f1f19d",
              }}
              className="tab-inn"
            >
              {/* INVOICE GRID */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">

                {/* LEFT COLUMN - DINE IN */}
                <div className="flex flex-col min-w-0">

                  <div className="flex justify-center items-center mb-4">
                    <h4 className="text-2xl font-bold uppercase">
                      Dine-In Invoices
                    </h4>
                  </div>

                  {/* LOADING */}
                  {isLoadingAllInvoicesAndOrderEachDay ||
                  isFetchingAllInvoicesAndOrderEachDay ? (
                    <div>
                      {[...Array(5)].map((_, i) => (
                        <InvoiceSkeleton key={i} />
                      ))}
                    </div>
                  ) : dineInvoices?.length > 0 ? (

                    /* DATA EXISTS */
                    <div>
                      {dineInvoices.map((data) => (
                        <InvoiceCard
                          key={data.invoice.Invoice_Id}
                          data={data}
                        />
                      ))}
                    </div>

                  ) : (

                    /* EMPTY STATE */
                    <div
                      style={{
                        minHeight: "320px",
                        padding: "40px 20px",
                        backgroundColor: "#fff",
                        borderRadius: "8px",
                        textAlign: "center",
                      }}
                      className="flex flex-1 justify-center items-center"
                    >
                      <FileText
                        size={48}
                        style={{ color: "#ccc" }}
                      />

                      <p
                        style={{
                          fontSize: "16px",
                          color: "#999",
                        }}
                      >
                        No table invoices found
                      </p>
                    </div>
                  )}
                </div>

                {/* RIGHT COLUMN - TAKEAWAY */}
                <div className="flex flex-col min-w-0">

                  <div className="flex justify-center items-center mb-4">
                    <h4 className="text-2xl font-bold uppercase">
                      Takeaway Invoices
                    </h4>
                  </div>

                  {/* LOADING */}
                  {isLoadingAllInvoicesAndOrderEachDay ||
                  isFetchingAllInvoicesAndOrderEachDay ? (
                    <div>
                      {[...Array(5)].map((_, i) => (
                        <InvoiceSkeleton key={i} />
                      ))}
                    </div>
                  ) : takeAwayInvoices?.length > 0 ? (

                    /* DATA EXISTS */
                    <div>
                      {takeAwayInvoices.map((data) => (
                        <InvoiceCard
                          key={data.invoice.Invoice_Id}
                          data={data}
                        />
                      ))}
                    </div>

                  ) : (

                    /* EMPTY STATE */
                    <div
                      style={{
                        minHeight: "320px",
                        padding: "40px 20px",
                        backgroundColor: "#fff",
                        borderRadius: "8px",
                        textAlign: "center",
                      }}
                      className="flex flex-1 justify-center items-center"
                    >
                      <FileText
                        size={48}
                        style={{ color: "#ccc" }}
                      />

                      <p
                        style={{
                          fontSize: "16px",
                          color: "#999",
                        }}
                      >
                        No takeaway invoices found
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* PAGINATION - SEPARATE ROW BELOW BOTH COLUMNS */}
              <div
                className="
                  w-full
                  flex
                  justify-center
                  items-center
                  mt-6
                  pt-4
                  pb-2
                "
              >
                <div className="flex items-center gap-2 flex-wrap justify-center">

                  {/* PREVIOUS */}
                  <button
                    type="button"
                    onClick={() => handlePreviousPage()}
                    disabled={page === 1}
                    className={`
                      px-3 py-1
                      bg-gray-200
                      hover:bg-gray-300
                      rounded
                      ${page === 1 ? "opacity-50 cursor-not-allowed" : ""}
                    `}
                  >
                    ← Previous
                  </button>

                  {/* PAGE NUMBERS - DESKTOP */}
                  <div className="hidden sm:flex items-center gap-2">
                    {(() => {
                      const totalPages =
                        allInvoicesAndOrderEachDay?.totalPages || 1;

                      const maxVisible = 5;
                      const pages = [];

                      let start = Math.max(1, page - 2);
                      let end = Math.min(totalPages, page + 2);

                      // Adjust near start
                      if (page <= 3) {
                        end = Math.min(totalPages, maxVisible);
                      }

                      // Adjust near end
                      if (page > totalPages - 3) {
                        start = Math.max(
                          1,
                          totalPages - maxVisible + 1
                        );
                      }

                      // First page + dots
                      if (start > 1) {
                        pages.push(
                          <button
                            key={1}
                            type="button"
                            onClick={() => handlePageChange(1)}
                            className={`
                              px-3 py-1 rounded
                              ${
                                page === 1
                                  ? "bg-[#ff0000] text-white"
                                  : "bg-gray-200 hover:bg-gray-300"
                              }
                            `}
                          >
                            1
                          </button>
                        );

                        if (start > 2) {
                          pages.push(
                            <span
                              key="start-dots"
                              className="px-2"
                            >
                              ...
                            </span>
                          );
                        }
                      }

                      // Middle pages
                      for (let i = start; i <= end; i++) {
                        pages.push(
                          <button
                            key={i}
                            type="button"
                            onClick={() => handlePageChange(i)}
                            className={`
                              px-3 py-1 rounded
                              ${
                                page === i
                                  ? "bg-[#ff0000] text-white"
                                  : "bg-gray-200 hover:bg-gray-300"
                              }
                            `}
                          >
                            {i}
                          </button>
                        );
                      }

                      // Last page + dots
                      if (end < totalPages) {
                        if (end < totalPages - 1) {
                          pages.push(
                            <span
                              key="end-dots"
                              className="px-2"
                            >
                              ...
                            </span>
                          );
                        }

                        pages.push(
                          <button
                            key={totalPages}
                            type="button"
                            onClick={() =>
                              handlePageChange(totalPages)
                            }
                            className={`
                              px-3 py-1 rounded
                              ${
                                page === totalPages
                                  ? "bg-[#ff0000] text-white"
                                  : "bg-gray-200 hover:bg-gray-300"
                              }
                            `}
                          >
                            {totalPages}
                          </button>
                        );
                      }

                      return pages;
                    })()}
                  </div>

                  {/* CURRENT PAGE - MOBILE */}
                  <div className="sm:hidden px-3 py-1 bg-gray-100 rounded text-sm">
                    Page {page} /{" "}
                    {allInvoicesAndOrderEachDay?.totalPages || 1}
                  </div>

                  {/* NEXT */}
                  <button
                    type="button"
                    onClick={() => handleNextPage()}
                    disabled={
                      page ===
                        allInvoicesAndOrderEachDay?.totalPages ||
                      allInvoicesAndOrderEachDay?.totalPages === 0
                    }
                    className={`
                      px-3 py-1
                      bg-gray-200
                      hover:bg-gray-300
                      rounded
                      ${
                        page ===
                          allInvoicesAndOrderEachDay?.totalPages ||
                        allInvoicesAndOrderEachDay?.totalPages === 0
                          ? "opacity-50 cursor-not-allowed"
                          : ""
                      }
                    `}
                  >
                    Next →
                  </button>

                </div>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>

    {/* DELETE CONFIRMATION */}
    {showDeleteConfirmation && (
      <DeleteFoodItemModal
        title="Are you sure you want to delete Invoice?"
        description={`Invoice #${selectedInvoice.Invoice_Number} will be deleted`}
        onClose={() => setShowDeleteConfirmation(false)}
        onConfirm={handleInvoiceDelete}
        isLoading={isInvoiceDeleting}
      />
    )}
  </>
);

}
