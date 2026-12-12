import { memo, useState } from "react";
import {
  FileText,
  Calendar,
  DollarSign,
  ShoppingCart,
  Users,
  Table2,
  ChevronDown,
  User,
  ChevronUp,
  Trash2,
} from "lucide-react";
import { useParams } from "react-router-dom";
import {
  useDeleteInvoiceMutation,
  useGetAllInvoicesOfOrdersAndTakeawaysInDateRangeQuery,
  useUpdateTakeawayAndDineInDeliveryStatusMutation,
} from "../../redux/api/Staff/orderApi";
import Spinner from "../../components/Layout/Spinner";
import { useEffect } from "react";
import { toast } from "react-toastify";
import { useGetUserQuery } from "../../redux/api/userApi";
import DeleteFoodItemModal from "../../components/Modal/DeleteFoodItemModal";

import {
  checkCleanterReady,
  printViaCleanter,
  isMobileDevice,
} from "../../utils/cleanter";

export default function AllOrdersTakeawayDateRange() {
  const InvoiceSkeleton = () => {
    return (
      <div className="bg-white rounded-lg p-4 mb-3 shadow-sm animate-pulse">
        {/* TOP ROW */}

        {/* CONTENT */}
        <div
          className="flex flex-col 
          sm:flex-row sm:justify-between sm:items-center mb-3 gap-2"
        >
          {/* LEFT CONTENT */}
          <div className="space-y-2 w-full">
            <div className="h-3 bg-gray-200 rounded w-1/2" />
          </div>

          {/* RIGHT SIDE (AMOUNT + BUTTONS) */}
          <div className="flex flex-col items-end gap-2 ml-4">
            {/* 3 BUTTONS BELOW */}
            <div className="flex gap-2 mt-2">
              <div className="h-6 w-16 bg-gray-300 rounded" />
              <div className="h-6 w-16 bg-gray-300 rounded" />
              <div className="h-6 w-16 bg-gray-300 rounded" />
            </div>
            {/* Amount */}
            <div className="flex gap-2">
              <div className="h-4 bg-gray-300 rounded w-16" />
              <div className="h-3 bg-gray-200 rounded w-10" />
            </div>
          </div>
        </div>
      </div>
    );
  };
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [expandedInvoice, setExpandedInvoice] = useState(null);
  const [page, setPage] = useState(1);
  const { fromDate, toDate } = useParams();
  //   const {date}=useParams();
  console.log(fromDate, toDate);
  const [updateTakeawayAndDineInDeliveryStatus] =
    useUpdateTakeawayAndDineInDeliveryStatusMutation();
  const { data: userMe } = useGetUserQuery();
  console.log(userMe, "userMe");
  // const dispatch=useDispatch()
  // Format date
  const FILTERS = [
    { key: "all", label: "All" },
    { key: "dine", label: "Dine-In" },
    { key: "takeaway", label: "Takeaway" },
  ];
  const [activeFilter, setActiveFilter] = useState("all");
  const getFilterLabel = () => {
    switch (activeFilter) {
      case "dine":
        return "Total Dine-In Invoices";
      case "takeaway":
        return "Total Takeaway Invoices";
      default:
        return "Total Invoices";
    }
  };
  const {
    data: allInvoicesAndOrderInDateRange,
    isLoading: isLoadingInvoicesAndOrdersInDateRange,
    isFetching: isFetchingAllInvoicesAndOrderInDateRange,
  } = useGetAllInvoicesOfOrdersAndTakeawaysInDateRangeQuery({
    fromDate,
    toDate,
    page,
    search: debouncedSearch,
    filter: activeFilter,
  });
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);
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

  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);

  const [deleteInvoice, { isLoading: isInvoiceDeleting }] =
    useDeleteInvoiceMutation();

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
  const invoiceData = allInvoicesAndOrderInDateRange?.data ?? [];
  console.log(invoiceData);
  console.log(allInvoicesAndOrderInDateRange, "allInvoicesAndOrderInDateRange");
  //console.log(dineInvoices, takeAwayInvoices, "dineInvoices", "takeAwayInvoices");

  // Toggle expand/collapse

  const toggleExpand = (invoiceId) => {
    setExpandedInvoice(expandedInvoice === invoiceId ? null : invoiceId);
  };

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

  const roundMoney = (value) =>
    Number(Number(value || 0).toFixed(2));

    const getActualDiscountAmount = (invoice, subtotal) => {
    const subTotal = Number(subtotal || 0);
    const discountValue = Number(invoice?.Discount || 0);

    const discountAmount =
      invoice?.Discount_Type === "percentage"
        ? (subTotal * discountValue) / 100
        : discountValue;

    return roundMoney(
      Math.min(subTotal, Math.max(0, discountAmount))
    );
  };

  const getInvoiceTaxableAmount = (invoice, order, orderType) => {
    const subtotal = Number(
      invoice?.Sub_Total ?? order?.Sub_Total ?? 0
    );

    const discountAmount = getActualDiscountAmount(
      invoice,
      subtotal
    );

    const couponDiscount = Number(
      invoice?.Coupon_Discount_Amount || 0
    );

    const deliveryCharges =
      orderType === "takeaway"
        ? Number(invoice?.Delivery_Charges || 0)
        : 0;

    const dineInCharge = Number(
      invoice?.Service_Charge_Amount || 0
    );

    return roundMoney(
      Math.max(
        0,
        subtotal -
        discountAmount -
        couponDiscount +
        deliveryCharges +
        dineInCharge
      )
    );
  };

  const getTaxBreakdownFromTaxableAmount = (taxType, taxableAmount) => {
    const type = String(taxType || "NONE")
      .trim()
      .toUpperCase();

    const amount = roundMoney(Number(taxableAmount || 0));

    if (type === "NONE" || amount <= 0) return [];

    const gstMatch = type.match(/^GST\s*(\d+(?:\.\d+)?)\s*%?$/);

    if (gstMatch) {
      const rate = Number(gstMatch[1]);
      const halfRate = rate / 2;

      const cgst = roundMoney((amount * halfRate) / 100);
      const sgst = roundMoney((amount * halfRate) / 100);

      return [
        { label: `CGST (${halfRate}%)`, amount: cgst },
        { label: `SGST (${halfRate}%)`, amount: sgst },
      ];
    }

    // const igstMatch = type.match(/^IGST\s*(\d+(?:\.\d+)?)\s*%?$/);

    // if (igstMatch) {
    //   const rate = Number(igstMatch[1]);

    //   return [
    //     {
    //       label: `IGST (${rate}%)`,
    //       amount: roundMoney((amount * rate) / 100),
    //     },
    //   ];
    // }

    return [];
  };
  // const hasGST = (invoice) => {
  //   const taxBreakdown = getTaxBreakdown(
  //     invoice?.Tax_Type,
  //     invoice?.Tax_Amount
  //   );

  //   return taxBreakdown.length > 0 &&
  //     taxBreakdown.some((tax) => Number(tax.amount) > 0);
  // };
  
const printBillInvoice = (data) => {
  if (!data) return;

  const { invoice, order, items = [], tables = [], orderType } = data;

  const subtotal = Number(
    invoice?.Sub_Total ?? order?.Sub_Total ?? 0
  );

  const discountAmount = getActualDiscountAmount(invoice, subtotal);
  const couponDiscount = Number(invoice?.Coupon_Discount_Amount || 0);

  const deliveryCharges =
    orderType === "takeaway"
      ? Number(invoice?.Delivery_Charges || 0)
      : 0;

  const serviceCharge = Number(invoice?.Service_Charge_Amount || 0);

  const taxableAmount = getInvoiceTaxableAmount(
    invoice,
    order,
    orderType
  );

  const taxBreakdown = getTaxBreakdownFromTaxableAmount(
    invoice?.Tax_Type,
    taxableAmount
  );

  const showGST = taxBreakdown.length > 0;

  const getCurrentDate = () =>
    new Date().toLocaleDateString("en-GB");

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
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  body {
    font-family: 'Courier New', monospace;
    font-size: 11px;
    font-weight: 700;
    width: 58mm;
    margin: 0;
    padding: 0;
  }

  .invoice {
    width: 48mm;
    padding: 2mm;
    margin: 0 auto;
  }

  .header-center {
    text-align: center;
    border-bottom: 1px dashed #000;
    padding-bottom: 6px;
    margin-bottom: 6px;
  }

  .brand {
    font-size: 15px;
    font-weight: 900;
  }

  .line {
    border-top: 1px dashed #000;
    margin: 5px 0;
  }

  .line-solid {
    border-top: 1px solid #000;
    margin: 5px 0;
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
    font-weight: 800;
    padding-bottom: 3px;
  }

  .item-row {
    border-bottom: 1px dashed #ccc;
    padding: 2px 0;
  }

  .col-no {
    width: 5mm;
  }

  .item-name {
    flex: 1;
    padding-right: 2mm;
  }

  .item-qty {
    width: 6mm;
    text-align: center;
  }

  .item-amount {
    width: 10mm;
    text-align: right;
  }

  .summary {
    margin-top: 6px;
    font-size: 11px;
  }

  .summary-row {
    display: flex;
    justify-content: space-between;
    margin: 2px 0;
    gap: 4px;
  }

  .summary-row span:first-child {
    flex: 1;
  }

  .summary-row span:last-child {
    text-align: right;
    white-space: nowrap;
  }

  .service-percentage,
  .discount-percentage {
    white-space: nowrap;
  }

  .summary-row.taxable {
    border-top: 1px dashed #000;
    padding-top: 4px;
    margin-top: 4px;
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

    <div class="header-center">
      <div class="brand" style="font-weight:900;">HELLO GUYS</div>
      <div>Ph: +91 9903106989</div>

      <div style="font-size:9px">
        Address:Shakuntala Park, Kolkata 700061
      </div>

      <div style="font-size:9px">
        FSSAI No: 12826019000014
      </div>

      ${showGST ? `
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
        </div>
      `
      : ""
    }

    ${invoice.Customer_Phone
      ? `
        <div class="info-row">
          <span class="info-label">Phone:</span>
          <span>${invoice.Customer_Phone}</span>
        </div>
      `
      : ""
    }

    <div class="line"></div>

    ${orderType === "dine"
      ? `
        <div class="header-center">
          <b>TABLE:${tableNames}</b>
        </div>
      `
      : `
        <div class="header-center">
          <b>TAKEAWAY</b>
        </div>
      `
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

    ${items.map((it, i) => `
      <div class="item-row">
        <div class="col-no">${i + 1}</div>
        <div class="item-name">${it.Item_Name}</div>
        <div class="item-qty">${it.Quantity}</div>
        <div class="item-amount">
          ₹${Number(it.Amount || 0).toFixed(2)}
        </div>
      </div>
    `).join("")}

    <div class="line-solid"></div>

    <div class="summary">

      <!-- SUBTOTAL -->
      <div class="summary-row">
        <span>Subtotal</span>
        <span>₹${subtotal.toFixed(2)}</span>
      </div>

      <!-- MANUAL DISCOUNT -->
      ${discountAmount > 0 ? `
        <div class="summary-row">
          <span>Discount</span>
          <span class="discount-percentage">
            ${
              invoice?.Discount_Type === "percentage"
                ? `${Number(invoice?.Discount || 0)}% `
                : ""
            }
            -₹${discountAmount.toFixed(2)}
          </span>
        </div>
      ` : ""}

      <!-- COUPON DISCOUNT -->
      ${couponDiscount > 0 ? `
        <div class="summary-row">
          <span>Coupon Discount</span>
          <span class="discount-percentage">
            ${
              invoice?.Coupon_Discount_Type === "PERCENT"
                ? `${Number(invoice?.Coupon_Discount_Value || 0)}% `
                : ""
            }
            -₹${couponDiscount.toFixed(2)}
          </span>
        </div>
      ` : ""}

      <!-- DELIVERY CHARGES -->
      ${deliveryCharges > 0 ? `
        <div class="summary-row">
          <span>Delivery Charges</span>
          <span>₹${deliveryCharges.toFixed(2)}</span>
        </div>
      ` : ""}

      <!-- DINE-IN CHARGE -->
      ${serviceCharge > 0 ? `
        <div class="summary-row">
          <span>Dine-In Charge</span>
          <span class="service-percentage">
            ${
              invoice?.Service_Charge_Type === "percentage"
                ? `${Number(invoice?.Service_Charge || 0)}% `
                : ""
            }
            ₹${serviceCharge.toFixed(2)}
          </span>
        </div>
      ` : ""}

      <!-- TAXABLE AMOUNT -->
      <div class="summary-row taxable">
        <span>Taxable Amount</span>
        <span>₹${taxableAmount.toFixed(2)}</span>
      </div>

      <!-- GST BREAKDOWN -->
      ${taxBreakdown.map((tax) => `
        <div class="summary-row">
          <span>${tax.label}</span>
          <span>₹${Number(tax.amount || 0).toFixed(2)}</span>
        </div>
      `).join("")}

      <!-- TOTAL -->
      <div class="summary-row total">
        <span>TOTAL</span>
        <span>₹${Number(invoice.Amount || 0).toFixed(2)}</span>
      </div>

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

  setTimeout(() => {
    if (document.body.contains(iframe)) {
      document.body.removeChild(iframe);
    }
  }, 1000);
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
    } = data;

    const subtotal = Number(
      invoice?.Sub_Total ?? order?.Sub_Total ?? 0
    );

    const discountAmount = getActualDiscountAmount(
      invoice,
      subtotal
    );

    const couponDiscount = Number(
      invoice?.Coupon_Discount_Amount || 0
    );

    const deliveryCharges =
      orderType === "takeaway"
        ? Number(invoice?.Delivery_Charges || 0)
        : 0;

    const serviceCharge = Number(
      invoice?.Service_Charge_Amount || 0
    );

    const taxableAmount = getInvoiceTaxableAmount(
      invoice,
      order,
      orderType
    );

    const taxBreakdown = getTaxBreakdownFromTaxableAmount(
      invoice?.Tax_Type,
      taxableAmount
    );

    const showGST = taxBreakdown.length > 0;

    const getCurrentDate = () =>
      new Date().toLocaleDateString("en-GB");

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

    if (showGST) {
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
        left: `${item?.Item_Name || ""} x${Number(
          item?.Quantity || 0
        )}`,
        right: `Rs.${Number(item?.Amount || 0).toFixed(2)}`,
      });
    });

    content.push({ type: "divider" });

    // SUBTOTAL
    content.push({
      type: "row",
      left: "Subtotal",
      right: `Rs.${subtotal.toFixed(2)}`,
    });

    // MANUAL DISCOUNT
    if (discountAmount > 0) {
      content.push({
        type: "row",
        left: "Discount",
        right:
          invoice?.Discount_Type === "percentage"
            ? `${Number(invoice?.Discount || 0)}% -Rs.${discountAmount.toFixed(2)}`
            : `-Rs.${discountAmount.toFixed(2)}`,
      });
    }

    // COUPON DISCOUNT
    if (couponDiscount > 0) {
      content.push({
        type: "row",
        left: "Coupon Discount",
        right:
          invoice?.Coupon_Discount_Type === "PERCENT"
            ? `${Number(invoice?.Coupon_Discount_Value || 0)}% -Rs.${couponDiscount.toFixed(2)}`
            : `-Rs.${couponDiscount.toFixed(2)}`,
      });
    }

    // DELIVERY CHARGES
    if (deliveryCharges > 0) {
      content.push({
        type: "row",
        left: "Delivery Charges",
        right: `Rs.${deliveryCharges.toFixed(2)}`,
      });
    }

    // DINE-IN CHARGE
    if (serviceCharge > 0) {
      content.push({
        type: "row",
        left: "Dine-In Charge",
        right:
          invoice?.Service_Charge_Type === "percentage"
            ? `${Number(invoice?.Service_Charge || 0)}% Rs.${serviceCharge.toFixed(2)}`
            : `Rs.${serviceCharge.toFixed(2)}`,
      });
    }

    // TAXABLE AMOUNT
    content.push({
      type: "divider",
    });

    content.push({
      type: "row",
      left: "Taxable Amount",
      right: `Rs.${taxableAmount.toFixed(2)}`,
      bold: true,
    });

    // GST BREAKDOWN
    taxBreakdown.forEach((tax) => {
      content.push({
        type: "row",
        left: tax.label,
        right: `Rs.${Number(tax.amount || 0).toFixed(2)}`,
      });
    });

    // TOTAL
    content.push({ type: "divider" });

    content.push({
      type: "row",
      left: "TOTAL",
      right: `Rs.${Number(invoice?.Amount || 0).toFixed(2)}`,
      bold: true,
    });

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

    content.push({
      type: "feed",
      lines: 3,
    });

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
      //refetch(); // ✅ FORCE immediate refresh
      // dispatch(orderApi.util.invalidateTags(["Order"]));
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

  const InvoiceCard = memo(({ data }) => {
    const isTakeawayOrDineInDelivered =
      data?.order?.Delivery_Status?.toLowerCase() === "delivered";
    const isExpanded = expandedInvoice === data.invoice.Invoice_Id;
    const invoice = data?.invoice;

    //const isTakeaway = data?.orderType === "takeaway";




    const taxableAmount = getInvoiceTaxableAmount(
      invoice,
      data?.order,
      data?.orderType
    );

    const taxBreakdown = getTaxBreakdownFromTaxableAmount(
      invoice?.Tax_Type,
      taxableAmount
    );
    // const isTakeaway = data?.orderType === "takeaway";

    const deliveryStatus =
      data?.order?.Delivery_Status?.toLowerCase() || "pending";
    // const taxBreakdown = getTaxBreakdown(
    //   data?.invoice?.Tax_Type,
    //   data?.invoice?.Tax_Amount
    // );
    console.log(data);
    return (
      <div
        style={{
          backgroundColor: isTakeawayOrDineInDelivered ? "#e9ffea" : "#ffa600",
          borderRadius: "8px",
          overflow: "hidden",
          marginBottom: "10px",

          // ✅ GREEN BORDER WHEN DELIVERED TAKEAWAY
          border: isTakeawayOrDineInDelivered
            ? "1px solid #22c55e"
            : "1px solid #fff",

          transition: "all 0.2s ease",
        }}
      >
        {/* INVOICE HEADER */}
        <div
          style={{
            padding: "16px",
            cursor: "pointer",

            backgroundColor: isTakeawayOrDineInDelivered ? "#e9ffea" : "#fff ",

            transition: "background-color 0.2s",
          }}
        >
          <div
            className="flex flex-col 
          sm:flex-row sm:justify-between sm:items-center mb-3 gap-2"
          >
            {/* LEFT: PRE ORDER TITLE */}
            <div className=" flex items-center justify-center sm:items-left">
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
              {data?.orderType === "takeaway" &&
                data?.originalOrderType !== "pre-book" && (
                  <button
                    type="button"
                    disabled={deliveryStatus === "delivered"}
                    style={{
                      backgroundColor:
                        deliveryStatus === "pending" ? "#7e89eeff" : "#16a34a",
                      // backgroundColor:
                      //   deliveryStatus === "pending" ? "#f59e0b" : "#16a34a",
                      whiteSpace: "nowrap",
                      cursor: deliveryStatus === "delivered" ? "default" : "pointer",
                    }}
                    onClick={() => {
                      if (deliveryStatus === "delivered") return;

                      handleDeliveryStatus(
                        {
                          Takeaway_Order_Id: data?.order?.Takeaway_Order_Id,
                        },
                        "delivered",
                        data?.orderType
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
                  backgroundColor: getStatusColor(data.order.Status),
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
                  ₹{parseFloat(data?.invoice?.Amount).toFixed(2)}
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
                    {data?.items?.map((item, idx) => (
                      <tr
                        key={idx}
                        style={{ borderBottom: "1px solid #f0f0f0" }}
                      >
                        <td style={{ padding: "12px", fontWeight: "500" }}>
                          {item?.Item_Name}
                        </td>
                        <td style={{ padding: "12px", textAlign: "center" }}>
                          {item?.Quantity}
                        </td>
                        <td style={{ padding: "12px", textAlign: "right" }}>
                          ₹{parseFloat(item?.Price).toFixed(2)}
                        </td>
                        <td
                          style={{
                            padding: "12px",
                            textAlign: "right",
                            fontWeight: "bold",
                          }}
                        >
                          ₹{parseFloat(item?.Amount).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Summary */}
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                borderTop: "2px solid #e0e0e0",
                paddingTop: "15px",
              }}
            >
              <div
                style={{
                  minWidth: "220px",
                  width: "100%",
                  maxWidth: "360px",
                }}
              >
                {/* SUBTOTAL */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "8px 0",
                    fontSize: "14px",
                  }}
                >
                  <span style={{ color: "#666" }}>Subtotal:</span>
                  <span style={{ fontWeight: "500" }}>
                    ₹
                    {Number(
                      data?.invoice?.Sub_Total ?? data?.order?.Sub_Total ?? 0
                    ).toFixed(2)}
                  </span>
                </div>

                {/* DISCOUNT */}
               {/* DISCOUNT */}
{Number(data?.invoice?.Discount_Amount || 0) > 0 && (
  <div
    style={{
      display: "flex",
      justifyContent: "space-between",
      padding: "8px 0",
      fontSize: "14px",
    }}
  >
    <span style={{ color: "#666" }}>
      Discount
      {data?.invoice?.Discount_Type === "percentage"
        ? ` (${data?.invoice?.Discount}%)`
        : ""}
      :
    </span>

    <span style={{ fontWeight: "500" }}>
      ₹{Number(data?.invoice?.Discount_Amount || 0).toFixed(2)}
    </span>
  </div>
)}

                {/* COUPON DISCOUNT */}
                {Number(data?.invoice?.Coupon_Discount_Amount || 0) > 0 && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "8px 0",
                      fontSize: "14px",
                    }}
                  >
                    <span style={{ color: "#666" }}>
                      Coupon Discount
                      {data?.invoice?.Coupon_Code && (
                        <span style={{ fontSize: "12px", color: "#666" }}>
                          {" "}({data.invoice.Coupon_Code}{" "}
                          {data.invoice.Coupon_Discount_Type === "PERCENT"
                            ? `• ${data.invoice.Coupon_Discount_Value}%`
                            : `• ₹${Number(
                              data.invoice.Coupon_Discount_Value || 0
                            ).toFixed(2)}`}
                          )
                        </span>
                      )}
                    </span>

                    <span style={{ fontWeight: "500" }}>
                      -₹{Number(data?.invoice?.Coupon_Discount_Amount || 0).toFixed(2)}
                    </span>
                  </div>
                )}

                {/* DELIVERY CHARGES */}
                {data?.orderType === "takeaway" &&
                  Number(data?.invoice?.Delivery_Charges || 0) > 0 && (
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        padding: "8px 0",
                        fontSize: "14px",
                      }}
                    >
                      <span style={{ color: "#666" }}>Delivery Charges:</span>
                      <span style={{ fontWeight: "500" }}>
                        ₹{Number(data.invoice.Delivery_Charges).toFixed(2)}
                      </span>
                    </div>
                  )}

                {/* DINE-IN CHARGE */}
                {Number(data?.invoice?.Service_Charge_Amount || 0) > 0 && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "8px 0",
                      fontSize: "14px",
                    }}
                  >
                    <span style={{ color: "#666" }}>Dine-In Charge:</span>
                    <span style={{ fontWeight: "500" }}>
                      ₹{Number(data.invoice.Service_Charge_Amount).toFixed(2)}
                    </span>
                  </div>
                )}

                {/* TAXABLE AMOUNT */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "8px 0",
                    fontSize: "14px",
                    borderTop: "1px dashed #ccc",
                    marginTop: "4px",
                  }}
                >
                  <span style={{ color: "#666", fontWeight: "600" }}>
                    Taxable Amount:
                  </span>
                  <span style={{ fontWeight: "600" }}>
                    ₹{Number(taxableAmount || 0).toFixed(2)}
                  </span>
                </div>

                {/* GST BREAKDOWN */}
                {taxBreakdown.map((tax) => (
                  <div
                    key={tax.label}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "8px 0",
                      fontSize: "14px",
                    }}
                  >
                    <span style={{ color: "#666" }}>{tax.label}:</span>
                    <span style={{ fontWeight: "500" }}>
                      ₹{Number(tax.amount || 0).toFixed(2)}
                    </span>
                  </div>
                ))}

                {/* TOTAL */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "12px 0",
                    fontSize: "18px",
                    fontWeight: "bold",
                    borderTop: "2px solid #ff0000",
                    marginTop: "8px",
                  }}
                >
                  <span>Total:</span>
                  <span style={{ color: "#ff0000" }}>
                    ₹{Number(data?.invoice?.Amount || 0).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  });

  return (
    <>
      <div className="sb2-2-3">
        <div className="row" style={{ margin: "0px" }}>
          <div className="col-md-12">
            <div style={{ padding: "20px" }} className="box-inn-sp">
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
                  {/* LEFT + CENTER grouped for desktop */}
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
                    {/* Title */}
                    <h3 className="text-lg font-semibold">
                      DATE RANGE REPORT ({fromDate} → {toDate})
                    </h3>

                    {/* Total invoices */}
                    <h4 className="text-uppercase mt-2 text-gray-700">
                      {getFilterLabel()}:{" "}
                      {allInvoicesAndOrderInDateRange?.totalCount}
                    </h4>
                  </div>

                  {/* SEARCH (Desktop Right) */}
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

              <div className="flex flex-wrap gap-2 mt-4 mb-2 px-1">
                {FILTERS.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setActiveFilter(f.key)}
                    style={{
                      padding: "6px 18px",
                      borderRadius: "20px",
                      border:
                        activeFilter === f.key
                          ? "2px solid #ff0000"
                          : "1.5px solid #e0e0e0",
                      backgroundColor:
                        activeFilter === f.key ? "#ff0000" : "#fff",
                      color: activeFilter === f.key ? "#fff" : "#333",
                      fontWeight: activeFilter === f.key ? "bold" : "normal",
                      fontSize: "13px",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              {!isLoadingInvoicesAndOrdersInDateRange ? (
                <div
                  style={{ padding: "20px", backgroundColor: "#f1f1f19d" }}
                  className="tab-inn"
                >
                  <div className="grid grid-cols-1  gap-6">
                    {/* LEFT COLUMN - DINE IN INVOICES */}
                    <div>
                      <div className="flex justify-center items-center mb-4"></div>

                      {isLoadingInvoicesAndOrdersInDateRange ||
                        isFetchingAllInvoicesAndOrderInDateRange ? (
                        /* 🔥 LOADING */
                        <div>
                          {[...Array(5)].map((_, i) => (
                            <InvoiceSkeleton key={i} />
                          ))}
                        </div>
                      ) : invoiceData?.length > 0 ? (
                        /* 🔥 DATA EXISTS */
                        <div>
                          <div>
                            {invoiceData.map((data) => (
                              <InvoiceCard
                                key={data.invoice.Invoice_Id}
                                data={data}
                              />
                            ))}
                          </div>
                        </div>
                      ) : (
                        /* 🔥 EMPTY STATE */
                        <div
                          style={{
                            textAlign: "center",
                            padding: "60px 20px",
                            backgroundColor: "#fff",
                            borderRadius: "8px",
                          }}
                          className="flex justify-center items-center"
                        >
                          <FileText
                            size={48}
                            style={{ color: "#ccc", marginBottom: "16px" }}
                          />
                          <p style={{ fontSize: "16px", color: "#999" }}>
                            No table invoices found
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-center align-center p-4">
                    <div className="flex items-center space-x-2 flex-wrap justify-center">
                      {/* PREVIOUS */}
                      <button
                        type="button"
                        onClick={() => handlePreviousPage()}
                        disabled={page === 1}
                        className={`px-3 py-1 bg-gray-200 hover:bg-gray-300 rounded
        ${page === 1 ? "opacity-50 " : ""}
      `}
                      >
                        ← Previous
                      </button>

                      {/* PAGE NUMBERS — HIDDEN ON SMALL SCREENS */}
                      <div
                        style={{ marginRight: "0px" }}
                        className="hidden sm:flex space-x-2"
                      >
                        {(() => {
                          const totalPages =
                            allInvoicesAndOrderInDateRange?.totalPages || 1;
                          const maxVisible = 5; // how many pages around current
                          const pages = [];

                          let start = Math.max(1, page - 2);
                          let end = Math.min(totalPages, page + 2);

                          // Adjust if near start
                          if (page <= 3) {
                            end = Math.min(totalPages, maxVisible);
                          }

                          // Adjust if near end
                          if (page > totalPages - 3) {
                            start = Math.max(1, totalPages - maxVisible + 1);
                          }

                          // First page + dots
                          if (start > 1) {
                            pages.push(
                              <button
                                key={1}
                                onClick={() => handlePageChange(1)}
                                className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300"
                              >
                                1
                              </button>,
                            );

                            if (start > 2) {
                              pages.push(
                                <span key="start-dots" className="px-2">
                                  ...
                                </span>,
                              );
                            }
                          }

                          // Middle pages
                          for (let i = start; i <= end; i++) {
                            pages.push(
                              <button
                                key={i}
                                onClick={() => handlePageChange(i)}
                                className={`px-3 py-1 rounded ${page === i
                                  ? "bg-[#ff0000] text-white"
                                  : "bg-gray-200 hover:bg-gray-300"
                                  }`}
                              >
                                {i}
                              </button>,
                            );
                          }

                          // Last page + dots
                          if (end < totalPages) {
                            if (end < totalPages - 1) {
                              pages.push(
                                <span key="end-dots" className="px-2">
                                  ...
                                </span>,
                              );
                            }

                            pages.push(
                              <button
                                key={totalPages}
                                onClick={() => handlePageChange(totalPages)}
                                className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300"
                              >
                                {totalPages}
                              </button>,
                            );
                          }

                          return pages;
                        })()}
                      </div>

                      {/* CURRENT PAGE — ONLY ON SMALL SCREENS */}
                      <div className="sm:hidden px-3 py-1 bg-gray-100 rounded text-sm">
                        Page {page} /{" "}
                        {allInvoicesAndOrderInDateRange?.totalPages || 1}
                      </div>

                      {/* NEXT */}
                      <button
                        type="button"
                        onClick={() => handleNextPage()}
                        disabled={
                          page === allInvoicesAndOrderInDateRange?.totalPages ||
                          allInvoicesAndOrderInDateRange?.totalPages === 0
                        }
                        className={`px-3 py-1 bg-gray-200 hover:bg-gray-300 rounded
        ${page === allInvoicesAndOrderInDateRange?.totalPages ||
                            allInvoicesAndOrderInDateRange?.totalPages === 0
                            ? "opacity-50 "
                            : ""
                          }
      `}
                      >
                        Next →
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex justify-center align-center">
                  <h4>
                    <Spinner />
                  </h4>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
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
