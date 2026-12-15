





import { useState, useEffect, useRef } from 'react';
import { Clock, Armchair } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  orderApi,
  useKOTOfOrdersTakenByWaiterMutation,
  useGetTablesHavingOrdersQuery,
  useRejectCustomerOrderMutation,
  useGetUpcomingPreBookingsQuery
} from '../../redux/api/Staff/orderApi';
import { io } from 'socket.io-client';
import { useDispatch } from 'react-redux';
import { toast } from 'react-toastify';
import { useGetAllTablesQuery } from '../../redux/api/tableApi';
import Spinner from '../../components/Layout/Spinner';

// const socket = io("http://192.168.1.45:4000", {
//   transports: ["websocket"],
// });

export default function OrderDetails() {



  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [searchTerm, setSearchTerm] = useState("");
  const [currentTime, setCurrentTime] = useState(new Date());
  const [kotNotifications, setKotNotifications] = useState({});

  const socketRef = useRef(null);
  const orderKotIdsRef = useRef([]);
  const joinedKotIdsRef = useRef(new Set());

  // const {
  //   data: tableHavingOrders,
  //   refetch: refetchTablesHavingOrders,
  // } = useGetTablesHavingOrdersQuery();
  const {
    data: tableHavingOrders,
    refetch: refetchTablesHavingOrders,
    isFetching: isOrdersFetching,
  } = useGetTablesHavingOrdersQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const {
    data: upcomingPreBookingsData,
    refetch: refetchUpcomingPreBookings,
  } = useGetUpcomingPreBookingsQuery(undefined, {
    pollingInterval: 60 * 60 * 1000,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });

  const {
    data: tables,
    refetch: refetchTables,
    isLoading: isLoadingTables,
    isFetching: isFetchingTables,
  } = useGetAllTablesQuery({});

  const [rejectCustomerOrder] = useRejectCustomerOrderMutation();
  const [waiterOrdersToBePrinted] =
    useKOTOfOrdersTakenByWaiterMutation();

  // Keep the latest order room IDs available to the socket
  // without recreating the socket whenever query data changes.
  orderKotIdsRef.current = [
    ...new Set(
      (tableHavingOrders?.tableHavingOrders ?? [])
        .map((order) => order.KOT_Id)
        .filter(Boolean)
    ),
  ];

  const handleReject = async (order) => {
    const ok = window.confirm(
      `Reject the customer's order on ${order.Tables.join(", ")}?\n\n` +
      `Everything on it will be cancelled and the table freed. Use this only if nobody is seated there.`
    );

    if (!ok) return;

    try {
      await rejectCustomerOrder({
        Order_Id: order.Order_Id,
        reason: "No customer at table",
      }).unwrap();

      toast.success("Customer order rejected");
      refetchTablesHavingOrders();
    } catch (e) {
      toast.error(e?.data?.message || "Could not reject the order");
    }
  };

  // ---------------------------------------------------------
  // SOCKET CONNECTION AND ALL SOCKET EVENT LISTENERS
  // ---------------------------------------------------------
  useEffect(() => {
    const socket = io("http://192.168.1.45:4000", {
      transports: ["websocket"],
    });

    socketRef.current = socket;

    const joinRooms = () => {
      console.log("Socket connected:", socket.id);

      socket.emit("join_staff_room");

      // Join every currently active order room.
      orderKotIdsRef.current.forEach((kotId) => {
        socket.emit("join_order_room", kotId);
        joinedKotIdsRef.current.add(kotId);
      });

      console.log("Staff and order rooms joined");
    };

    const handlePreBookingUpdated = (data) => {
      console.log("Pre-book update received by cashier:", data);

      dispatch(
        orderApi.util.invalidateTags(["PreBookOrder", "Order"])
      );

      refetchUpcomingPreBookings();
      refetchTablesHavingOrders();
      refetchTables();
    };

    const handleFrontdeskOrderUpdate = (data) => {
      console.log("Dashboard received updated order:", data);
    };

    const handleCustomerOrderRejected = () => {
      refetchTablesHavingOrders();
    };

    const handleCustomerOrder = (data) => {
      console.log("Customer QR order received:", data);

      refetchTablesHavingOrders();

      toast.success(
        `New customer order received for ${data.Table_Name}`
      );
    };


    // const handleWaiterOrder = (data) => {
    //   console.log("Waiter order received:", data);

    //   refetchTablesHavingOrders();
    //   refetchTables();

    //   toast.success(
    //     `New waiter order received for ${data.Table_Names?.join(", ")}`
    //   );
    // };
    const handleNewOrder = (data) => {
      console.log("New order received:", data);

      refetchTablesHavingOrders();
      refetchTables();

      const source = String(data.Source || "staff")
        .trim()
        .toLowerCase();

      const sourceLabel =
        source === "waiter"
          ? "waiter"
          : source === "cashier"
            ? "cashier"
            : source;

      toast.success(
        `New ${sourceLabel} order received for ${data.Table_Names?.join(", ") || "a table"
        }`
      );
    };
    // const handleWaiterOrderUpdate = (data) => {
    //   console.log("Waiter order updated:", data);

    //   dispatch(orderApi.util.invalidateTags(["Order"]));

    //   toast.info(`Order ${data.Order_Id} was updated by waiter`);
    // };
    const showOrderUpdateNotification = (data, fallbackSource) => {
      console.log("Order updated:", data);

      refetchTablesHavingOrders();
      refetchTables();

      const source = String(data.Source || fallbackSource)
        .trim()
        .toLowerCase();

      const sourceLabel = source === "waiter" ? "waiter" : "staff";

      toast.info(
        `Order ${data.Order_Id} updated by ${sourceLabel}`
      );
    };

    const handleWaiterOrderUpdate = (data) => {
      showOrderUpdateNotification(data, "waiter");
    };

    const handleStaffOrderUpdate = (data) => {
      showOrderUpdateNotification(data, "staff");
    };
    const handleOrderPaymentCompleted = (data) => {
      console.log("Payment completed on another screen:", data);

      refetchTablesHavingOrders();
      refetchTables();

      dispatch(orderApi.util.invalidateTags(["Order"]));

      toast.success(
        data.message || `Order ${data.Order_Id} paid and completed.`
      );
    };

    const handleKotUpdate = (data) => {
      if (data.orderType !== "takeaway") return;

      const orderId = data.Order_Id;

      setKotNotifications((prev) => {
        const previous = prev[orderId] || [];

        const idx = previous.findIndex(
          (item) =>
            String(item.KOT_Item_Id) === String(data.KOT_Item_Id)
        );

        let updatedList;

        if (idx !== -1) {
          updatedList = [...previous];

          updatedList[idx] = {
            ...updatedList[idx],
            status: data.status,
            time: data.updated_at,
          };
        } else {
          updatedList = [
            ...previous,
            {
              KOT_Item_Id: data.KOT_Item_Id,
              itemName: data.itemName,
              status: data.status,
              time: data.updated_at,
            },
          ];
        }

        return {
          ...prev,
          [orderId]: updatedList,
        };
      });

      dispatch(orderApi.util.invalidateTags(["Order"]));

      toast.info(`${data.itemName} → ${data.status}`);
    };
    const handleTakeawayOrderCompleted = (data) => {
      console.log(
        "Takeaway order completed:",
        data
      );

      dispatch(
        orderApi.util.invalidateTags(["Order"])
      );

      toast.success(
        data.message ||
        `Takeaway order ${data.Takeaway_Order_Id} completed and paid.`
      );
    };

    // Register listeners.
    socket.on("connect", joinRooms);
    socket.on("prebooking_updated", handlePreBookingUpdated);
    socket.on("frontdesk_order_update", handleFrontdeskOrderUpdate);
    socket.on("customer_order_rejected", handleCustomerOrderRejected);
    socket.on("customer_order", handleCustomerOrder);
    //socket.on("waiter_order", handleWaiterOrder);
    socket.on("waiter_order", handleNewOrder);
    socket.on("staff_order", handleNewOrder);
    socket.on("waiter_order_update", handleWaiterOrderUpdate);
    socket.on("order_updated", handleStaffOrderUpdate);
    //socket.on("waiter_order_update", handleWaiterOrderUpdate);
    socket.on("order_payment_completed", handleOrderPaymentCompleted);
    socket.on("frontend_kot_update", handleKotUpdate);
    socket.on("takeaway_order_completed", handleTakeawayOrderCompleted);
    // Handle the case where the connection is already established.
    if (socket.connected) {
      joinRooms();
    }

    return () => {
      socket.off("connect", joinRooms);
      socket.off("prebooking_updated", handlePreBookingUpdated);
      socket.off("frontdesk_order_update", handleFrontdeskOrderUpdate);
      socket.off("customer_order_rejected", handleCustomerOrderRejected);
      socket.off("customer_order", handleCustomerOrder);
      socket.off("waiter_order", handleNewOrder);
      socket.off("staff_order", handleNewOrder);
      //socket.off("waiter_order", handleWaiterOrder);
      socket.on("waiter_order_update", handleWaiterOrderUpdate);
      socket.on("order_updated", handleStaffOrderUpdate);
      //socket.off("waiter_order_update", handleWaiterOrderUpdate);
      socket.off("frontend_kot_update", handleKotUpdate);
      socket.off(
        "order_payment_completed",
        handleOrderPaymentCompleted
      );
      socket.off(
        "takeaway_order_completed",
        handleTakeawayOrderCompleted
      );
      if (socket.connected) {
        socket.emit("leave_staff_room");

        joinedKotIdsRef.current.forEach((kotId) => {
          socket.emit("leave_order_room", kotId);
        });
      }

      joinedKotIdsRef.current.clear();
      socket.disconnect();

      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };
  }, [
    dispatch,
    refetchUpcomingPreBookings,
    refetchTablesHavingOrders,
    refetchTables,
  ]);

  // Join newly loaded order rooms and leave rooms no longer needed.
  useEffect(() => {
    const socket = socketRef.current;

    if (!socket?.connected) return;

    const nextIds = new Set(orderKotIdsRef.current);

    joinedKotIdsRef.current.forEach((kotId) => {
      if (!nextIds.has(kotId)) {
        socket.emit("leave_order_room", kotId);
        joinedKotIdsRef.current.delete(kotId);
      }
    });

    nextIds.forEach((kotId) => {
      if (!joinedKotIdsRef.current.has(kotId)) {
        socket.emit("join_order_room", kotId);
        joinedKotIdsRef.current.add(kotId);
      }
    });
  }, [tableHavingOrders]);




  // ── Timer ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);
  const upcomingPreBookings =
    upcomingPreBookingsData?.bookings ?? [];


  const getUpcomingReservation = (tableName) => {
    const now = currentTime.getTime();

    const activeBookings = upcomingPreBookings
      .filter((booking) => {
        const status = String(booking.Status ?? "")
          .trim()
          .toLowerCase();

        return (
          String(booking.Table_Name) === String(tableName) &&
          String(booking.Order_Type ?? "").toLowerCase() === "dine-in" &&
          !["cancelled", "completed", "hold"].includes(status)
        );
      })
      .map((booking) => {
        const date = String(booking.Booking_Date).slice(0, 10);
        const time = String(booking.Booking_Time).slice(0, 8);

        const [year, month, day] = date.split("-").map(Number);
        const [hour, minute, second = 0] = time.split(":").map(Number);

        const bookingTimestamp = new Date(
          year,
          month - 1,
          day,
          hour,
          minute,
          second
        ).getTime();

        return {
          ...booking,
          bookingTimestamp,
          minutesUntil: (bookingTimestamp - now) / 60000,
        };
      })
      .filter(
        (booking) =>
          Number.isFinite(booking.bookingTimestamp) &&
          booking.minutesUntil <= 60
      )
      .sort((a, b) => a.bookingTimestamp - b.bookingTimestamp);

    return activeBookings[0] ?? null;
  };

  const getElapsedTime = (startTime) => {
    const start = new Date(startTime);
    const diff = Math.floor((currentTime - start) / 1000);
    const hours = Math.floor(diff / 3600);
    const minutes = Math.floor((diff % 3600) / 60);
    const seconds = diff % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  };

  // ── Group dine-in orders by Order_Id ──────────────────────────────────────
  const rawTables = tableHavingOrders?.tableHavingOrders ?? [];
  //const takeawayTables = tableHavingOrders?.takeawayOrders ?? [];

  const grouped = Object.values(
    rawTables.reduce((acc, row) => {
      if (!acc[row.Order_Id]) {
        acc[row.Order_Id] = {
          Order_Id: row.Order_Id,
          Amount: row.Amount,
          Status: row.Status,
          User_Id: row.User_Id,
          Tax_Type: row.Tax_Type,
          Tax_Amount: row.Tax_Amount,
          Sub_Total: row.Sub_Total,
          Payment_Type: row.Payment_Type,
          Payment_Status: row.Payment_Status,
          orderType: row.orderType,
          Tables: [],
          TableIds: [],
          Table_Start_Time: row.Table_Start_Time,
          name: row.name,
          role: row.role,
          orderBy: row.orderBy
        };
      }
      acc[row.Order_Id].Tables.push(row.Table_Name);
      acc[row.Order_Id].TableIds.push(row.Table_Id);
      return acc;
    }, {})
  );

  // ── Build a quick lookup: Table_Name → order ───────────────────────────────
  // e.g. { "T1": { Order_Id, Status, Amount, ... }, "T2": { ... } }
  const tableOrderMap = {};
  grouped.forEach((order) => {
    order.Tables.forEach((tableName) => {
      tableOrderMap[tableName] = order;
    });
  });

  // ── All restaurant tables from API ────────────────────────────────────────
  const allTables = tables?.tables ?? [];

  // ── Split into Available vs Occupied ─────────────────────────────────────
  // const availableTables = allTables.filter(
  //   (t) => !tableOrderMap[t.Table_Name]
  // );
  // const occupiedTables = allTables.filter(
  //   (t) => !!tableOrderMap[t.Table_Name]
  // );
  const isTableOccupied = (table) => {
    const status = String(table.Status || "")
      .trim()
      .toLowerCase();

    return (
      Boolean(tableOrderMap[table.Table_Name]) ||
      status === "occupied"
    );
  };

  const availableTables = allTables.filter(
    (table) => !isTableOccupied(table)
  );

  const occupiedTables = allTables.filter(
    (table) => isTableOccupied(table)
  );

  // ── Search filter helpers ─────────────────────────────────────────────────
  const matchesSearch = (tableName) => {
    if (!searchTerm) return true;
    const s = searchTerm.trim().toLowerCase();
    const order = tableOrderMap[tableName];
    if (tableName.toLowerCase().includes(s)) return true;
    if (!order) return false;
    return (
      order.Order_Id?.toLowerCase().includes(s) ||
      order.name?.toLowerCase().includes(s) ||
      order.role?.toLowerCase().includes(s) ||
      String(order.Amount || "").includes(s)
    );
  };

  const filteredAvailable = availableTables.filter((t) => matchesSearch(t.Table_Name));
  const filteredOccupied = occupiedTables.filter((t) => matchesSearch(t.Table_Name));



  // ── KOT print (unchanged) ─────────────────────────────────────────────────
  const printKOTInvoice = (kitchens) => {
    if (!kitchens || Object.keys(kitchens).length === 0) {
      console.log("No kitchens to print");
      return;
    }
    console.log("Preparing to print KOT invoice for kitchens:", kitchens);
    const getCurrentDate = () =>
      new Date().toLocaleDateString("en-GB");

    const getCurrentTime = () =>
      new Date().toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });

    const kitchenSections = Object.entries(kitchens).map(([kitchenName, items], index) => `
      ${index > 0 ? `<div class="line"></div>` : ``}

      <div class="invoice-kitchen">
        <div class="header-center">
        <div class="brand">DINE-IN</div>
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

        ${items.map((it, i) => `
          <div class="item-row">
            <div class="col-no">${i + 1}</div>
            <div class="item-name">${it.Item_Name}</div>
            <div class="item-qty">${it.Item_Quantity}</div>
          </div>
        `).join("")}
      </div>
    `)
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
  
  @page { size: 58mm auto; margin: 0; }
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

    iframe.onload = () => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    };

    iframe.contentDocument.open();
    iframe.contentDocument.write(html);
    iframe.contentDocument.close();


    setTimeout(() => document.body.removeChild(iframe), 1000);
  };

  const handleKOTOfOrderTakenByWaiter = async (Order_Id) => {
    if (!Order_Id) return;
    try {
      const res = await waiterOrdersToBePrinted({ Order_Id }).unwrap();
      console.log("KOT API response for Order_Id", Order_Id, ":", res);
      if (res?.elligibleItems && Object.keys(res.elligibleItems).length > 0) {
        printKOTInvoice(res.elligibleItems);
      } else {
        toast.info("No items available for KOT for this order.");
      }

    } catch (err) {
      console.log(err);
    }
  }

  // ── Shared occupied order card (reused for both sections) ─────────────────
  //   const OccupiedTableCard = ({ table }) => {
  //     const order = tableOrderMap[table.Table_Name];
  //     const isHoldOrPaid = order.Status === "hold" || order.Status === "paid";
  //     const borderColor = isHoldOrPaid ? "#ff9800" : "#22c55e"; // orange or green
  //     const badgeBg    = isHoldOrPaid ? "bg-orange-500" : "bg-green-500";

  //     return (
  //       <div
  //         className="bg-white rounded-lg p-4 shadow-md relative border-2 cursor-pointer"
  //         style={{ borderColor }}
  //         onClick={() =>
  //           navigate(`/staff/orders/table-order-details/${order.Order_Id}`)
  //         }
  //       >
  //         {/* Status badge */}
  //         <div className="flex justify-end items-center w-full gap-2 mb-2">
  //           <div className={`px-3 py-1 text-sm font-bold text-white ${badgeBg}`}>
  //             {order.Status}
  //           </div>
  //         </div>

  //         {/* Table name + waiter */}
  //         <div className="mt-2 flex justify-between items-start">
  //           <h5 className="text-xs sm:text-sm font-bold mb-1 text-gray-700">
  //             {order.Tables.join(", ")}
  //           </h5>
  //           {order.orderBy === "waiter" && (
  //             <h5 className="text-xs sm:text-sm font-bold mb-1" style={{ color: "#ff0000" }}>
  //               {order?.name} ({order?.role})
  //             </h5>
  //           )}
  //         </div>

  //         {/* Timer */}
  //         <div className="flex items-center bg-gray-100 p-3 rounded-md mb-4">
  //           <Clock size={18} className="text-teal-600 mr-2" />
  //           <span className="font-mono font-bold text-lg text-gray-800">
  //             {getElapsedTime(order?.Table_Start_Time)}
  //           </span>
  //         </div>

  //         {/* Amount */}
  //         <div className="border-t pt-3 flex justify-between items-center">
  //           <span className="text-sm text-gray-600">Amount:</span>
  //           <span className="text-xl font-bold text-teal-600">₹{order?.Amount}</span>
  //         </div>

  //         {/* Buttons */}
  //         <div
  //           className="flex justify-center items-center flex-col gap-2 mt-2"
  //           onClick={(e) => e.stopPropagation()} // prevent card click when clicking buttons
  //         >
  //           <button
  //             style={{ backgroundColor: "#ff0000" }}
  //             className="text-white mt-2 font-bold py-2 px-4 rounded whitespace-nowrap"
  //             onClick={() =>
  //               navigate(`/staff/orders/table-order-details/${order?.Order_Id}`)
  //             }
  //           >
  //             View Details
  //           </button>

  //           {/* {order?.orderBy === "waiter" && (
  //             <button
  //               type="button"
  //               style={{ backgroundColor: "#ffa600" }}
  //               onClick={() => handleKOTOfOrderTakenByWaiter(order?.Order_Id)}
  //               className="text-white mt-2 font-bold py-2 px-4 rounded whitespace-nowrap"
  //             >
  //               Print KOT
  //             </button>
  //           )} */}
  //           {(order?.orderBy === "waiter" || order?.orderBy === "customer") && (
  //   <button
  //     type="button"
  //     style={{ backgroundColor: "#ffa600" }}
  //     onClick={() => handleKOTOfOrderTakenByWaiter(order?.Order_Id)}
  //     className="text-white mt-2 font-bold py-2 px-4 rounded whitespace-nowrap"
  //   >
  //     Print KOT
  //   </button>
  // )}

  // {order?.orderBy === "customer" && (
  //   <button
  //     type="button"
  //     onClick={() => handleReject(order)}
  //     className="text-white mt-2 font-bold py-2 px-4 rounded whitespace-nowrap"
  //     style={{ backgroundColor: "black" }}
  //   >
  //     Reject order
  //   </button>
  // )}
  //         </div>
  //       </div>
  //     );
  //   };
  // ── Shared occupied table card ──────────────────────────────────
  const OccupiedTableCard = ({ table }) => {
    const order = tableOrderMap[table.Table_Name];

    const displayStatus =
      order?.Status || table?.Status || "occupied";

    const normalizedStatus = String(displayStatus).toLowerCase();

    const isHoldOrPaid = ["hold", "paid"].includes(normalizedStatus);

    const borderColor = isHoldOrPaid ? "#ff9800" : "#22c55e";
    const badgeBg = isHoldOrPaid ? "bg-orange-500" : "bg-green-500";

    const startTime =
      order?.Table_Start_Time || table?.Start_Time;

    // const openDetails = () => {
    //   if (order?.Order_Id) {
    //     // Regular order
    //     navigate(
    //       `/staff/orders/table-order-details/${order.Order_Id}`
    //     );
    //   } else {
    //     // Occupied through a pre-book order
    //     navigate("/staff/pre-book-order/all-pre-booked-orders");
    //   }
    // };


    // Find the pre-book order assigned to this table.
    const matchingPreBookings = upcomingPreBookings.filter((booking) => {
      const status = String(booking.Status || "").toLowerCase();

      return (
        String(booking.Table_Name) === String(table.Table_Name) &&
        !["cancelled", "completed"].includes(status)
      );
    });

    // a pre-book order that has actually started (the one that occupies the table)
    const heldPreBook = matchingPreBookings.find(
      (booking) => String(booking.Status).toLowerCase() === "hold"
    );

    const preBookOrder = heldPreBook || matchingPreBookings[0];

    // table says "occupied" but its order isn't loaded yet and no pre-book order is running
    const isSyncing = !order && !heldPreBook && isOrdersFetching;
    // const matchingPreBookings = upcomingPreBookings.filter((booking) => {
    //   const status = String(booking.Status || "").toLowerCase();

    //   return (
    //     String(booking.Table_Name) === String(table.Table_Name) &&
    //     !["cancelled", "completed"].includes(status)
    //   );
    // });

    // // Prefer a started pre-book order over a pending booking.
    // const preBookOrder =
    //   matchingPreBookings.find(
    //     (booking) => String(booking.Status).toLowerCase() === "hold"
    //   ) || matchingPreBookings[0];

    const openDetails = () => {
      // Regular order
      if (order?.Order_Id) {
        navigate(
          `/staff/orders/table-order-details/${order.Order_Id}`
        );
        return;
      }

      // Pre-book order: open the exact booking directly.
      if (preBookOrder?.Pre_Booked_Order_Id) {
        navigate(
          `/staff/pre-book-order/update-pre-booked-order/${preBookOrder.Pre_Booked_Order_Id}`
        );
        return;
      }

      // Fallback if the matching booking was not returned by the API.
      toast.warning("Could not find the pre-book order for this table.");
    };
    if (isSyncing) {
      return (
        <div
          className="bg-white rounded-lg p-4 shadow-md border-2 animate-pulse"
          style={{ borderColor: "#22c55e" }}
        >
          <div className="flex justify-end mb-2">
            <div className="px-3 py-1 text-sm font-bold text-white bg-green-500">
              {displayStatus}
            </div>
          </div>

          <h5 className="text-xs sm:text-sm font-bold mb-1 text-gray-700">
            {table.Table_Name}
          </h5>

          <div className="h-12 bg-gray-100 rounded-md my-4" />

          <p className="text-xs text-gray-500 text-center m-0">Loading order...</p>
        </div>
      );
    }
    return (
      <div
        className="bg-white rounded-lg p-4 shadow-md relative border-2 cursor-pointer"
        style={{ borderColor }}
        onClick={openDetails}
      >
        {/* Status badge */}
        <div className="flex justify-end items-center w-full gap-2 mb-2">
          <div
            className={`px-3 py-1 text-sm font-bold text-white ${badgeBg}`}
          >
            {displayStatus}
          </div>
        </div>

        {/* Table name and waiter details */}
        <div className="mt-2 flex justify-between items-start">
          <h5 className="text-xs sm:text-sm font-bold mb-1 text-gray-700">
            {order?.Tables?.join(", ") || table.Table_Name}
          </h5>

          {order?.orderBy === "waiter" && (
            <h5
              className="text-xs sm:text-sm font-bold mb-1"
              style={{ color: "#ff0000" }}
            >
              {order?.name} ({order?.role})
            </h5>
          )}
        </div>

        {/* Timer */}
        <div className="flex items-center bg-gray-100 p-3 rounded-md mb-4">
          <Clock size={18} className="text-teal-600 mr-2" />

          <span className="font-mono font-bold text-lg text-gray-800">
            {startTime ? getElapsedTime(startTime) : "--:--:--"}
          </span>
        </div>

        {/* Amount */}
        {/* Amount — show only when a regular order has an amount */}
        {order?.Amount != null && (
          <div className="border-t pt-3 flex justify-between items-center">
            <span className="text-sm text-gray-600">Amount:</span>
            <span className="text-xl font-bold text-teal-600">
              ₹{order.Amount}
            </span>
          </div>
        )}

        {/* Buttons */}
        <div
          className="flex justify-center items-center flex-col gap-2 mt-2"
          onClick={(e) => e.stopPropagation()}
        >
          {/* View regular order or pre-book orders */}
          <button
            type="button"
            style={{ backgroundColor: "#ff0000" }}
            className="text-white mt-2 font-bold py-2 px-4 rounded whitespace-nowrap"
            onClick={openDetails}
          >
            {order?.Order_Id
              ? "View Details"
              : "View Pre-book Orders"}
          </button>


          {/* Print KOT only for regular orders */}
          {(order?.orderBy === "waiter" ||
            order?.orderBy === "customer") && (
              <button
                type="button"
                style={{ backgroundColor: "#ffa600" }}
                onClick={() =>
                  handleKOTOfOrderTakenByWaiter(order.Order_Id)
                }
                className="text-white mt-2 font-bold py-2 px-4 rounded whitespace-nowrap"
              >
                Print KOT
              </button>
            )}

          {/* Reject only customer QR orders */}
          {order?.orderBy === "customer" && (
            <button
              type="button"
              onClick={() => handleReject(order)}
              className="text-white mt-2 font-bold py-2 px-4 rounded whitespace-nowrap"
              style={{ backgroundColor: "black" }}
            >
              Reject order
            </button>
          )}
        </div>
      </div>
    );
  };
  // ── Available table card ───────────────────────────────────────────────────

  const AvailableTableCard = ({ table }) => {
    const reservation = getUpcomingReservation(table.Table_Name);

    return (
      <div
        className="bg-white rounded-lg p-4 shadow-md relative border-2 cursor-pointer
                 hover:shadow-lg hover:-translate-y-1 transition-all duration-200"
        style={{
          borderColor: reservation ? "#f97316" : "#d1d5db",
        }}
        onClick={() =>
          navigate(
            `/staff/orders/add/${encodeURIComponent(table?.Table_Name)}`
          )
        }
      >
        {/* Available badge */}
        <div className="flex justify-end mb-2">
          <div className="px-3 py-1 text-sm font-bold text-white bg-green-600">
            Available
          </div>
        </div>

        {/* Table name */}
        <div className="flex items-center justify-center h-16">
          <h5 className="text-base sm:text-lg font-bold text-gray-700 text-center">
            {table?.Table_Name}
          </h5>
        </div>

        {/* One-hour reservation warning */}
        {reservation && (
          <div className="mt-3 rounded-md border border-orange-300 bg-orange-50 p-3">
            <p className="text-sm font-bold text-orange-800">
              ⚠️ Upcoming Reservation
            </p>

            <p className="mt-1 text-xs text-orange-700">
              Reserved for{" "}
              {new Date(
                reservation.bookingTimestamp
              ).toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
                timeZone: "Asia/Kolkata",
              })}
            </p>

            {/* <p className="mt-1 text-xs font-medium text-orange-800">
            Reservation is within the next hour.
          </p> */}
            <p className="mt-1 text-xs font-medium text-orange-800">
              {reservation.minutesUntil > 0
                ? "Reservation is within the next hour."
                : "Reservation time has passed. Awaiting customer arrival."}
            </p>
          </div>
        )}

        {/* Capacity */}
        {table?.Table_Capacity && (
          <div className="border-t pt-2 flex justify-between items-center mt-2">
            <span className="text-xs text-red-500">Capacity</span>
            <span className="text-sm font-semibold text-gray-600">
              {table?.Table_Capacity}
            </span>
          </div>
        )}

        {/* CTA */}
        <div className="flex justify-center mt-3">
          <span className="text-xs font-medium">
            Click to take order →
          </span>
        </div>
      </div>
    );
  };


  // const nothingFound =
  //   filteredAvailable.length === 0 &&
  //   filteredOccupied.length === 0

  const nothingFound =
    !isOrdersFetching &&
    !isLoadingTables &&
    filteredAvailable.length === 0 &&
    filteredOccupied.length === 0;

  // ══════════════════════════════════════════════════════════════════════════
  return (
    <>
      {/* <div style={{ padding: "20px", width: "100%" }} className="box-inn-sp"> */}
    <div
  className="box-inn-sp flex flex-col overflow-hidden"
  style={{
    padding: "20px",
    width: "100%",
    height: "calc(100vh - 85px)",
  }}
>
        {/* ── Header ── */}
        <div className="inn-title w-full px-1 py-1">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center w-full h-full">
            <div className="w-full sm:w-auto">
              <h4 className="text-xl sm:text-2xl font-bold mb-1 sm:mb-2">All Dine-In Details</h4>
            </div>
            <div className="w-full flex flex-col sm:flex-row sm:justify-end sm:items-center sm:w-1/2 gap-3">
              <input
                type="text"
                placeholder="Search ..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-1/2"
              />

            </div>
          </div>
        </div>

        {/* ── Legend ── */}
        <div className="flex flex-wrap gap-3 px-2 mt-4 mb-4">
          <div className="flex items-center gap-1.5">
            <div className="w-4 h-4 rounded-full bg-green-600" />
            <span className="text-sm ">Active order</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-4 h-4 rounded-full bg-orange-600" />
            <span className="text-sm ">Hold / Paid</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-4 h-4 rounded-full bg-gray-400" />
            <span className="text-sm ">Available</span>
          </div>
        </div>

        {/* <div className="p-2 bg-gray-100"> */}
        <div className="p-2 bg-gray-100 flex-1 min-h-0 overflow-y-auto overflow-x-hidden">

          {/* ══════════════════════════════════════════
              SECTION 1 — OCCUPIED TABLES (with orders)
          ══════════════════════════════════════════ */}
          {!isOrdersFetching && !isFetchingTables &&
          filteredOccupied.length > 0 && (
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-4 h-4 rounded-full bg-green-600 flex-shrink-0" />
                <h5 className="text-base font-bold text-gray-700">
                  Occupied Tables
                  <span className="ml-2  font-normal ">
                    ({filteredOccupied?.length})
                  </span>
                </h5>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {filteredOccupied.map((table) => (
                  <OccupiedTableCard key={table.Table_Id || table.Table_Name} table={table} />
                ))}
              </div>
            </div>
          )}


          {/* ══════════════════════════════════════════
              SECTION 3 — AVAILABLE TABLES
          ══════════════════════════════════════════ */}
          {!isOrdersFetching && !isFetchingTables &&
           filteredAvailable.length > 0 &&(
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-4 h-4 rounded-full bg-gray-400 flex-shrink-0" />
                <h5 className="text-base font-bold text-gray-700">
                  Available Tables
                  <span className="ml-2  font-normal ">
                    ({filteredAvailable.length})
                  </span>
                </h5>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {filteredAvailable.map((table) => (
                  <AvailableTableCard key={table.Table_Id || table.Table_Name} table={table} />
                ))}
              </div>
            </div>
          )}

          {/* ── Nothing found ── */}
          {/* Loading tables */}
          {(isOrdersFetching || isFetchingTables) && (
  <div className="flex justify-center items-center w-full py-16">
    <Spinner
  size="lg"
  text="Searching for tables..."
  fullScreen={false}
/>
  </div>
)}

          {/* Nothing found — only after fetching completes */}
          {nothingFound && (
            <div className="flex flex-col items-center justify-center w-full text-center py-16">
              <div className="bg-white rounded-full p-8 shadow-lg mb-6">
                <Armchair className="w-20 h-20 text-gray-300" />
              </div>

              <h2 className="text-2xl font-bold text-gray-700 mb-2">
                No tables found
              </h2>

              <p className="text-gray-500">
                {searchTerm.trim()
                  ? `No tables match "${searchTerm}".`
                  : "Waiting for new orders to arrive..."}
              </p>
            </div>
          )}
          {/* {nothingFound && (
            <div className="flex flex-col items-center justify-center w-full text-center py-16">
              <div className="bg-white rounded-full p-8 shadow-lg mb-6">
                <Armchair className="w-20 h-20 text-gray-300" />
              </div>
              <h2 className="text-2xl font-bold text-gray-700 mb-2">No tables found</h2>
              <p className="text-gray-500">Waiting for new orders to arrive...</p>
              <div className="mt-6 flex gap-2">
                <div className="w-3 h-3 bg-orange-400 rounded-full animate-bounce" />
                <div className="w-3 h-3 bg-red-400 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
                <div className="w-3 h-3 bg-yellow-400 rounded-full animate-bounce" style={{ animationDelay: "0.4s" }} />
              </div>
            </div>
          )} */}

        </div>
      </div>
    </>
  );
}






