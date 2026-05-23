const dns = require("dns");
const mongoose = require("mongoose");

const DEFAULT_LOCAL_URI = "mongodb://127.0.0.1:27017/shoping-mall-demo";
const DEFAULT_DB_NAME = "shoping-mall-demo";

/** Atlas Connect 문자열 끝이 `/`만 있을 때 DB 이름 보완 */
function normalizeAtlasUri(uri) {
  const trimmed = uri.trim();
  if (!trimmed.startsWith("mongodb")) return trimmed;

  const withoutQuery = trimmed.split("?")[0];
  if (withoutQuery.endsWith(".mongodb.net") || withoutQuery.endsWith(".mongodb.net/")) {
    const base = withoutQuery.replace(/\/$/, "");
    const query = trimmed.includes("?") ? trimmed.slice(trimmed.indexOf("?")) : "";
    return `${base}/${DEFAULT_DB_NAME}${query}`;
  }

  if (withoutQuery.endsWith(".mongodb.net/") || /\/$/.test(withoutQuery.split("@")[1] || "")) {
    const [head, query = ""] = [trimmed.split("?")[0], trimmed.includes("?") ? trimmed.slice(trimmed.indexOf("?")) : ""];
    const fixed = head.replace(/\/$/, "") + `/${DEFAULT_DB_NAME}`;
    return fixed + query;
  }

  return trimmed;
}

/**
 * Windows에서 mongodb+srv SRV DNS(querySrv ECONNREFUSED)가 실패할 때
 * Atlas M0 단일 호스트용 표준 URI로 변환 (Compass는 되는데 Node만 실패하는 경우)
 */
function srvToStandardUri(srvUri) {
  if (!srvUri.startsWith("mongodb+srv://")) return srvUri;

  const rest = srvUri.slice("mongodb+srv://".length);
  const at = rest.lastIndexOf("@");
  if (at === -1) return srvUri;

  const credentials = rest.slice(0, at);
  const hostPart = rest.slice(at + 1);

  const slash = hostPart.indexOf("/");
  const question = hostPart.indexOf("?");

  let host = hostPart;
  let pathname = "";
  let search = "";

  if (slash !== -1) {
    host = hostPart.slice(0, slash);
    const after = hostPart.slice(slash);
    if (question !== -1) {
      pathname = after.slice(0, question - slash);
      search = after.slice(question - slash);
    } else {
      pathname = after;
    }
  } else if (question !== -1) {
    host = hostPart.slice(0, question);
    search = hostPart.slice(question);
  }

  host = host.split(":")[0];

  if (!pathname || pathname === "/") {
    pathname = `/${DEFAULT_DB_NAME}`;
  }

  const params = new URLSearchParams(
    search.startsWith("?") ? search.slice(1) : search,
  );
  if (!params.has("ssl")) params.set("ssl", "true");
  if (!params.has("authSource")) params.set("authSource", "admin");
  if (!params.has("retryWrites")) params.set("retryWrites", "true");
  if (!params.has("w")) params.set("w", "majority");
  if (!params.has("directConnection")) params.set("directConnection", "true");

  const qs = params.toString();
  return `mongodb://${credentials}@${host}:27017${pathname}${qs ? `?${qs}` : ""}`;
}

function resolveMongoUri() {
  const atlas = process.env.MONGODB_ATLAS_URI?.trim();
  if (atlas) return { uri: normalizeAtlasUri(atlas), source: "atlas" };

  const local = process.env.MONGODB_URI?.trim();
  if (local) return { uri: local, source: "local" };

  return { uri: DEFAULT_LOCAL_URI, source: "default-local" };
}

async function connectWithUri(uri, options) {
  if (uri.startsWith("mongodb+srv://")) {
    dns.setServers(["8.8.8.8", "8.8.4.4", "1.1.1.1"]);
    try {
      await mongoose.connect(uri, options);
      return "srv";
    } catch (err) {
      const isSrvDns =
        err.code === "ECONNREFUSED" ||
        err.syscall === "querySrv" ||
        String(err.message).includes("querySrv");
      if (!isSrvDns) throw err;
      console.warn(`MongoDB SRV 연결 실패, standard URI로 재시도: ${err.message}`);
    }
  }

  const standard = uri.startsWith("mongodb+srv://") ? srvToStandardUri(uri) : uri;
  if (uri.startsWith("mongodb+srv://")) {
    console.log(
      "MongoDB: mongodb+srv → standard URI (SRV DNS 우회, Windows querySrv ECONNREFUSED 대응)",
    );
  }
  await mongoose.connect(standard, options);
  return "standard";
}

async function connectDB() {
  const { uri: rawUri, source } = resolveMongoUri();
  const options = { serverSelectionTimeoutMS: 15000 };

  mongoose.set("strictQuery", true);

  try {
    const mode = await connectWithUri(rawUri, options);
    console.log(`MongoDB connected (${source}${mode === "standard" ? ", standard-uri" : ""})`);
    return mongoose.connection;
  } catch (err) {
    const uri = rawUri.startsWith("mongodb+srv://")
      ? srvToStandardUri(rawUri)
      : rawUri;
    const local = process.env.MONGODB_URI?.trim();
    if (source === "atlas" && local && local !== uri) {
      console.warn(
        `Atlas 연결 실패: ${err.message}\n로컬 MongoDB(${local})로 대체 연결합니다.`,
      );
      await mongoose.connect(local, options);
      console.log("MongoDB connected (local-fallback)");
      return mongoose.connection;
    }
    throw err;
  }
}

module.exports = {
  connectDB,
  resolveMongoUri,
  normalizeAtlasUri,
  srvToStandardUri,
  DEFAULT_LOCAL_URI,
};
