require("dotenv").config();

const app = require("./src/app");
const { validateEnvironment } = require("./src/config/env");

const config = validateEnvironment();
const server = app.listen(config.port, () => {
  console.log(`STAN WIFI API listening on port ${config.port}`);
});

function shutdown(signal) {
  console.log(`${signal} received. Closing server...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
