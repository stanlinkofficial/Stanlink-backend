const express = require("express");
const path = require("node:path");
const helmet = require("helmet");
const cors = require("cors");
const { rateLimit } = require("express-rate-limit");

const healthRouter = require("./routes/health");
const adminAuthRouter = require("./routes/adminAuth");
const adminPackagesRouter = require("./routes/adminPackages");
const adminCustomersRouter = require("./routes/adminCustomers");
const adminRoutersRouter = require("./routes/adminRouters");
const adminVouchersRouter = require("./routes/adminVouchers");
const adminPaymentsRouter = require("./routes/adminPayments");
const adminGatewaysRouter = require("./routes/adminGateways");
const adminGatewayEventsRouter = require("./routes/adminGatewayEvents");
const adminNetworkDevicesRouter = require("./routes/adminNetworkDevices");
const adminAIRouter = require("./routes/adminAI");

const { notFound, errorHandler } = require("./middleware/errors");

const app = express();

app.disable("x-powered-by");
app.use(helmet());

app.use(cors({
  origin: process.env.CORS_ORIGIN || "http://localhost:3000",
  methods: ["GET", "POST", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json({ limit: "32kb" }));

app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false
}));

app.use("/api/health", healthRouter);
app.use("/api/admin/auth", adminAuthRouter);
app.use("/api/admin/packages", adminPackagesRouter);
app.use("/api/admin/customers", adminCustomersRouter);
app.use("/api/admin/routers", adminRoutersRouter);
app.use("/api/admin/vouchers", adminVouchersRouter);
app.use("/api/admin/payments", adminPaymentsRouter);
app.use("/api/admin/gateways", adminGatewaysRouter);
app.use("/api/admin/gateway-events", adminGatewayEventsRouter);
app.use("/api/admin/network-devices", adminNetworkDevicesRouter);
app.use("/api/admin/ai", adminAIRouter);

app.use(express.static(path.join(__dirname, "../public")));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
