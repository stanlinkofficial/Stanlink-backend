const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const { rateLimit } = require("express-rate-limit");

const healthRouter = require("./routes/health");
const adminAuthRouter = require("./routes/adminAuth");
const adminPackagesRouter = require("./routes/adminPackages");
const adminCustomersRouter = require("./routes/adminCustomers");
const adminRoutersRouter = require("./routes/adminRouters");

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

app.get("/", (_req, res) => {
  res.json({
    name: "STAN WIFI API",
    status: "running",
    version: "1.0.0"
  });
});

app.use("/api/health", healthRouter);
app.use("/api/admin/auth", adminAuthRouter);
app.use("/api/admin/packages", adminPackagesRouter);
app.use("/api/admin/customers", adminCustomersRouter);
app.use("/api/admin/routers", adminRoutersRouter);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
