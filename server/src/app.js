const express = require("express");
const cors = require("cors");
const routes = require("./routes");

const app = express();

const clientOrigins = (process.env.CLIENT_ORIGIN ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors(
    clientOrigins.length > 0
      ? {
          origin: clientOrigins,
          credentials: true,
        }
      : undefined,
  ),
);
app.use(express.json());
app.use("/", routes);

app.use((err, _req, res, _next) => {
  console.error(err);
  if (res.headersSent) return;
  res.status(500).json({ error: "서버 오류가 발생했습니다." });
});

module.exports = app;
