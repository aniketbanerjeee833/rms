
import errorHandler from "./middleware/errorHandler.js";
import userRoutes from "./routes/userRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import partyRoutes from "./routes/partyRoutes.js";
import itemRoutes from "./routes/itemRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";

import purchaseRoutes from "./routes/purchaseRoutes.js";

import staffRoutes from "./routes/staffRoutes.js";
import tableRoutes from "./routes/tableRoutes.js";
import dailyExpenseRoutes from "./routes/dailyExpenseRoutes.js";
import foodRoutes from "./routes/foodItemRoutes.js";
import materialRoutes from "./routes/materialRoutes.js";
import financialYearRoutes from "./routes/financialYearRoutes.js";
import orderRoutes from "./routes/Staff/orderItemRoutes.js"
import kitchenStaffRoutes from "./routes/KitchenStaff/KitchenStaffRoutes.js"
import waiterRoutes from "./routes/Waiter/waiterRoutes.js"
import couponRoutes from "./routes/couponRoutes.js"
import customerOrderRoutes from "./routes/customerOrderRoutes.js"
import itemsRoutes from "./routes/StockManagement/itemsRoutes.js"
import purchasesRoutes from "./routes/StockManagement/purchasesRoutes.js"
import kitchenIssueRoutes from "./routes/StockManagement/kitchenIssueRoutes.js"
import stockAdjustmentRoutes from "./routes/StockManagement/stockAdjustmentRoutes.js"
import "dotenv/config";
import express from "express";

import cors from "cors";
import helmet from "helmet";  
import cookieParser from "cookie-parser";

import { clearExpiredLoginAttempts, clearExpiredSessions } from "./utils/cronJobs.js";
import path from "path";
import http from "http";
import { Server } from "socket.io";   // <-- MUST COME FROM socket.io

import { fileURLToPath } from "url";
import dailyStockCarryForward from "./cron/dailyStockCarryForward.js";







const app = express();
app.use(express.json());

const isProduction=false

const server = http.createServer(app);
export const io = new Server(server, {
  cors: {
    origin: [
      "http://localhost:5173",
      "http://localhost:3000",
      "http://localhost:5174",
      "http://192.168.1.45:5173",
    ],
    methods: ["GET", "POST", "PATCH"],
    credentials: true,
  },
});

// app.use(helmet());
if (isProduction) {
  console.log("🚀 Running Helmet in PRODUCTION mode with strict CSP");

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
      crossOriginEmbedderPolicy: false,
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: [
            "'self'",
            "'unsafe-inline'",
            "'unsafe-eval'",
            "https://cdn.jsdelivr.net",
            "https://cdnjs.cloudflare.com",
          ],
          styleSrc: [
            "'self'",
            "'unsafe-inline'",
            "https://fonts.googleapis.com",
            "https://cdn.jsdelivr.net",
            "https://cdnjs.cloudflare.com",
          ],
          fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
          imgSrc: [
            "'self'",
            "data:",
            "blob:",
            "https://cdn.jsdelivr.net",
            "https://cdnjs.cloudflare.com",
            "https://ancoinnovation.com",
          ],
          connectSrc: [
            "'self'",
            "https://cdn.jsdelivr.net",
            "https://ancoinnovation.com",
          ],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          upgradeInsecureRequests: [],
        },
      },
      referrerPolicy: { policy: "strict-origin-when-cross-origin" },
      hsts: { maxAge: 63072000, includeSubDomains: true, preload: true },
      noSniff: true,
    })
  );
} else {
  console.log("🧩 Running Helmet in DEVELOPMENT mode (relaxed CSP)");

  // More permissive CSP for Vite dev
  app.use(
    helmet({
      contentSecurityPolicy: false, // disable CSP locally
      crossOriginResourcePolicy: { policy: "cross-origin" },
      crossOriginEmbedderPolicy: false,
      noSniff: true,
    })
  );
}
app.use(cookieParser());
// app.use(cors({
//   origin: process.env.CLIENT_URL, // allow requests from 'http://localhost:5173','http://localhost:5174'
//   methods: ['GET', 'POST',"PUT","DELETE","PATCH",'OPTIONS'],  // your React app port
//   credentials: true                // allow cookies
// }));
//"https://192.168.29.2:5173"
const allowedOrigins = [
  // process.env.CLIENT_URL,               // e.g. http://localhost:5173
  "http://localhost:5173", 
  "http://localhost:5174",              // second allowed origin
"http://192.168.1.45:5173",


];

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    } else {
      return callback(new Error("Not allowed by CORS"));
    }
  },
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  credentials: true
}));



const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/public", express.static(path.join(process.cwd(), "public")));


app.use("/api/user",userRoutes)
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/report", reportRoutes);
app.use("/api/party", partyRoutes);
app.use("/api/item", itemRoutes);
app.use("/api/purchase", purchaseRoutes);
// app.use("/api/sale", saleRoutes);
app.use("/api/staff", staffRoutes);
app.use("/api/food-item",foodRoutes)

app.use("/api/table", tableRoutes);
app.use("/api/daily-expense", dailyExpenseRoutes);
app.use("/api/material", materialRoutes);

app.use("/api/staff/order",orderRoutes)
app.use("/api/financial-year",financialYearRoutes)
app.use("/api/kitchen-staff",kitchenStaffRoutes)
app.use("/api/waiter",waiterRoutes)
app.use("/api/coupon",couponRoutes)
app.use("/api/customer",customerOrderRoutes)

app.use("/api/stock/items", itemsRoutes);
app.use("/api/stock/purchase", purchasesRoutes);
app.use("/api/stock/kitchen-issue", kitchenIssueRoutes);
app.use("/api/stock/adjustments", stockAdjustmentRoutes);
// ------------------------------
// SOCKET.IO — GLOBAL CONNECTION
// ------------------------------
// io.on("connection", (socket) => {
//   console.log("🔥 Socket connected:", socket.id);

//   socket.on("disconnect", () => {
//     console.log("❌ Socket disconnected:", socket.id);
//   });
// });
io.on("connection", (socket) => {
  //console.log("📡 A user connected:", socket.id);
    // ── STAFF ROOM ─────────────────────────────
  socket.on("join_staff_room", () => {
    socket.join("staff");
    console.log(`👨‍💼 Staff ${socket.id} joined staff room`);
  });

  socket.on("leave_staff_room", () => {
    socket.leave("staff");
    console.log(`👨‍💼 Staff ${socket.id} left staff room`);
  });

  // Join a specific order room
  socket.on("join_order_room", (KOT_Id) => {
    console.log(`👤 User ${socket.id} joined room order_${KOT_Id}`);
    socket.join(`order_${KOT_Id}`);
  });

  // Leave the order room (when modal/page closed)
  socket.on("leave_order_room", (KOT_Id) => {
    console.log(`👤 User ${socket.id} left room order_${KOT_Id}`);
    socket.leave(`order_${KOT_Id}`);
  });
  //   socket.on("join_kot_room", (room) => {
  //   socket.join(room);
  //   console.log("Client joined:", room);
  // });
socket.on("join_kitchen_categories", (categories = []) => {
    categories.forEach((cat) => {
      const room = `category_${cat}`;
      socket.join(room);
      console.log(`🍳 Staff joined ${room}`);
    });
  });

  socket.on("leave_kitchen_categories", (categories = []) => {
    categories.forEach((cat) => {
      socket.leave(`category_${cat}`);
      console.log(`🍳 Staff left category_${cat}`);
    });
  });
  //  socket.on("join_kitchen_staff", (User_Id) => {
  //   socket.join(User_Id); // room name = User_Id
  //   console.log(`🍳 Kitchen staff ${User_Id} joined personal room`);
  // });

  // socket.on("leave_kitchen_staff", (User_Id) => {
  //   socket.leave(User_Id);
  //   console.log(`🍳 Kitchen staff ${User_Id} left personal room`);
  // });
 /* ---------------- 🧑‍🍳 WAITER ROOM ---------------- */


// Individual waiter room
socket.on("join_waiter_room", (Waiter_Id) => {
  socket.join(`waiter_${Waiter_Id}`);
  console.log(`🧑‍🍳 Waiter ${Waiter_Id} joined waiter_${Waiter_Id}`);
});

socket.on("leave_waiter_room", (Waiter_Id) => {
  socket.leave(`waiter_${Waiter_Id}`);
  console.log(`🧑‍🍳 Waiter ${Waiter_Id} left waiter_${Waiter_Id}`);
});

// All waiters room
socket.on("join_all_waiters", () => {
  socket.join("all_waiters");
  console.log(`🧑‍🍳 Waiter ${socket.id} joined all_waiters`);
});

socket.on("leave_all_waiters", () => {
  socket.leave("all_waiters");
  console.log(`🧑‍🍳 Waiter ${socket.id} left all_waiters`);
});
//   socket.on("join_customer_session", (token) => {
//   socket.join(`customer_session_${token}`);

//   console.log(`📱 Customer ${socket.id} joined customer_session_${token}`);
// });

// socket.on("leave_customer_session", (token) => {
//   socket.leave(`customer_session_${token}`);

//   console.log(`📱 Customer ${socket.id} left customer_session_${token}`);
// });
  // On disconnect
  socket.on("disconnect", () => {
    console.log("❌ User disconnected:", socket.id);
  });
});

app.use(errorHandler)
const PORT = process.env.PORT || 4000;
clearExpiredSessions();
clearExpiredLoginAttempts();
dailyStockCarryForward();
// server.listen(PORT, (err) => {
//   if (err) {
//     logger.error(`❌ Failed to start server on port ${PORT}`, err);
//     process.exit(1);
//   } else {
//     console.log(`Server running on port ${PORT}`); // optional plain console
//   }
// });

server.listen(PORT,"0.0.0.0", (err) => {
  if (err) {
    logger.error(`❌ Failed to start server on port ${PORT}`, err);
    process.exit(1);
  } else {
    console.log(`Server running on port ${PORT}`); // optional plain console
  }
});



