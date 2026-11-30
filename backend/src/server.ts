
import "dotenv/config";

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import connectDatabase from "./config/database.js";

import { startInventoryExpiryScheduler } from "./modules/inventory/inventory-expiry.scheduler.js";

// Route imports
import authRoutes from "./modules/auth/auth.routes.js";
import paymentRoutes from "./modules/payments/payment.routes.js";
import orderRoutes from "./modules/orders/order.routes.js";
import shippingRoutes from "./modules/shipping/shipping.routes.js";
import returnsRoutes from "./modules/returns/returns.routes.js";
import notificationRoutes from "./modules/notifications/notification.routes.js";
import analyticsRoutes from "./modules/analytics/analytics.routes.js";
import reviewsRoutes from "./modules/reviews/reviews.routes.js";
import couponRoutes from "./modules/coupons/coupon.routes.js";
import adminRoutes from "./modules/admin/admin.routes.js";
import searchRoutes from "./modules/search/search.routes.js";
import productRoutes from "./modules/products/product.routes.js";
import sellerRoutes from "./modules/sellers/seller.routes.js";
import cartRoutes from "./modules/cart/cart.routes.js";
import wishlistRoutes from "./modules/wishlist/wishlist.routes.js";
import categoryRoutes from "./modules/categories/category.routes.js";
import mediaRoutes from "./modules/media/media.routes.js";
import userRoutes from "./modules/users/user.routes.js";
import inventoryRoutes from "./modules/inventory/inventory.routes.js";

const app = express();

const PORT = Number(process.env.PORT) || 5000;

const FRONTEND_URL =
  process.env.FRONTEND_URL || "http://localhost:5173";

// --------------------------------------------------
// 1. CORS
// --------------------------------------------------

app.use(
  cors({
    origin: FRONTEND_URL,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// --------------------------------------------------
// 2. Cookie parsing
// --------------------------------------------------

app.use(cookieParser());

// --------------------------------------------------
// 3. Stripe webhook
// IMPORTANT: Must run before global body parsers.
// Stripe requires the original raw request body.
// --------------------------------------------------

app.use("/api/payments", paymentRoutes);

// --------------------------------------------------
// 4. Global body parsers
// --------------------------------------------------

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

// --------------------------------------------------
// 5. Authentication routes
// --------------------------------------------------

app.use("/api/auth", authRoutes);

// --------------------------------------------------
// 6. Marketplace routes
// --------------------------------------------------

app.use("/api/orders", orderRoutes);

app.use("/api/shipping", shippingRoutes);

app.use("/api/returns", returnsRoutes);

app.use("/api/notifications", notificationRoutes);

app.use("/api/analytics", analyticsRoutes);

app.use("/api/reviews", reviewsRoutes);

app.use("/api/coupons", couponRoutes);

app.use("/api/admin", adminRoutes);

app.use("/api/search", searchRoutes);

app.use("/api/products", productRoutes);

app.use("/api/sellers", sellerRoutes);

app.use("/api/cart", cartRoutes);

app.use("/api/wishlist", wishlistRoutes);

app.use("/api/categories", categoryRoutes);

app.use("/api/media", mediaRoutes);

app.use("/api/users", userRoutes);

app.use("/api/inventory", inventoryRoutes);

// --------------------------------------------------
// 7. Root endpoint
// --------------------------------------------------

app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "Marketplace API is running!",
  });
});

// --------------------------------------------------
// 8. Health check
// --------------------------------------------------

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    status: "OK",
    environment: process.env.NODE_ENV || "development",
    message: "Backend is healthy",
  });
});

// --------------------------------------------------
// 9. 404 handler
// --------------------------------------------------

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found.",
  });
});

// --------------------------------------------------
// 10. Server startup
// --------------------------------------------------

const startServer = async (): Promise<void> => {
  try {
    await connectDatabase();

    // Start inventory reservation expiry scheduler.
    startInventoryExpiryScheduler();

    app.listen(PORT, () => {
      console.log("------------------------------------");
      console.log("Marketplace backend started");
      console.log(`Server: http://localhost:${PORT}`);
      console.log(`Frontend: ${FRONTEND_URL}`);
      console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
      console.log("------------------------------------");
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();
