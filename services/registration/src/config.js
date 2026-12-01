import { readFileSync } from "node:fs";
import { isIP } from "node:net";

const TURNSTILE_TEST_KEYS = new Set([
  "1x00000000000000000000AA",
  "2x00000000000000000000AB",
  "1x00000000000000000000BB",
  "2x00000000000000000000BB",
  "3x00000000000000000000FF",
  "1x0000000000000000000000000000000AA",
  "2x0000000000000000000000000000000AA",
  "3x0000000000000000000000000000000AA",
]);
const EXAMPLE_ADMIN_TOKEN = "replace-with-at-least-32-random-characters";

function parseBoolean(value, fallback = false) {
  if (value === undefined || value === "") return fallback;
  if (value === "true" || value === "1") return true;
  if (value === "false" || value === "0") return false;
  throw new Error(`Invalid boolean value: ${value}`);
}

function parseInteger(value, fallback, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  if (value === undefined || value === "") return fallback;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
    throw new Error(`Invalid integer value: ${value}`);
  }
  return parsed;
}

function parseList(value) {
  return (value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseDate(value, name) {
  if (!value) return null;
  const match = value.match(/^(\d{4}-\d{2}-\d{2})(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2}))?$/u);
  if (!match || !isIsoDate(match[1])) throw new Error(`${name} must be a valid ISO 8601 date`);
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) throw new Error(`${name} must be an ISO 8601 date`);
  return { iso: new Date(timestamp).toISOString(), timestamp, date: match[1] };
}

function parseEventSlug(value, fallback) {
  const slug = String(value || fallback).trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{1,31}$/u.test(slug)) {
    throw new Error("EVENT_SLUG must contain 2-32 lowercase letters, numbers, or hyphens");
  }
  return slug;
}

function parseReferencePrefix(value, fallback) {
  const prefix = String(value || fallback).trim().toUpperCase();
  if (!/^[A-Z0-9]{3,12}$/u.test(prefix)) {
    throw new Error("EVENT_REFERENCE_PREFIX must contain 3-12 uppercase letters or numbers");
  }
  return prefix;
}

function parseStaticSitePath(value, fallback) {
  const path = String(value || fallback).trim().replace(/^\/+|\/+$/gu, "");
  if (!path || path.split("/").some((part) => !part || part === "." || part === ".." || !/^[A-Za-z0-9._-]+$/u.test(part))) {
    throw new Error("STATIC_SITE_PATH must be a safe repository-relative path");
  }
  return path;
}

function isIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function isPlaceholder(value) {
  return /(replace|example|change.?me|placeholder|your[-_ ]?(?:key|secret|token|id))/iu.test(String(value || ""));
}

function parseConferenceDates(value, fallback) {
  const dates = parseList(value === undefined ? fallback.join(",") : value);
  if (dates.length > 14 || new Set(dates).size !== dates.length || dates.some((date) => !isIsoDate(date)) || dates.some((date, index) => index > 0 && date <= dates[index - 1])) {
    throw new Error("CONFERENCE_DATES must contain up to 14 unique ISO dates in ascending order");
  }
  return dates;
}

/** Load a small, dependency-free .env file without overriding process env vars. */
export function loadEnvFile(path) {
  let contents;
  try {
    contents = readFileSync(path, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return;
    throw error;
  }

  for (const [index, rawLine] of contents.split(/\r?\n/u).entries()) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const separator = line.indexOf("=");
    if (separator < 1) throw new Error(`Invalid .env syntax at line ${index + 1}`);
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

export function loadConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV || "production";
  if (!["development", "test", "production"].includes(nodeEnv)) {
    throw new Error("NODE_ENV must be development, test, or production");
  }
  const production = nodeEnv === "production";
  if (production) {
    const required = ["EVENT_SLUG", "EVENT_NAME", "EVENT_REFERENCE_PREFIX", "STATIC_SITE_PATH", "DATA_DIR", "SERVE_STATIC", "REGISTRATION_OPEN", "POSTER_OPEN"];
    const missing = required.filter((key) => env[key] === undefined || env[key] === "");
    if (missing.length > 0) throw new Error(`Production requires explicit ${missing.join(", ")}`);
  }
  const eventSlug = parseEventSlug(env.EVENT_SLUG, "aidp2026");
  const eventName = String(env.EVENT_NAME || "AIDP 2026").trim();
  if (!eventName || eventName.length > 120 || /[\u0000-\u001F\u007F]/u.test(eventName)) {
    throw new Error("EVENT_NAME must be 1-120 printable characters");
  }
  const referencePrefix = parseReferencePrefix(env.EVENT_REFERENCE_PREFIX, "AIDP26");
  const staticSitePath = parseStaticSitePath(env.STATIC_SITE_PATH, "conference/aidp2026");
  const edition = eventSlug.match(/^aidp(\d{4})$/u);
  if (production && !edition) throw new Error("Production EVENT_SLUG must match aidpYYYY");
  if (edition) {
    const year = edition[1];
    if (eventName !== `AIDP ${year}` || referencePrefix !== `AIDP${year.slice(-2)}` || staticSitePath !== `conference/${eventSlug}`) {
      throw new Error(`Event identity mismatch: ${eventSlug} requires AIDP ${year}, AIDP${year.slice(-2)}, and conference/${eventSlug}`);
    }
  }
  const conferenceDates = parseConferenceDates(env.CONFERENCE_DATES, eventSlug === "aidp2026" ? ["2026-11-27", "2026-11-28", "2026-11-29"] : []);
  const defaultConferenceDeadline = eventSlug === "aidp2026" ? "2026-11-27T14:00:00+08:00" : "";
  const defaultPosterDeadline = eventSlug === "aidp2026" ? "2026-11-18T23:59:59+08:00" : "";
  const acceptanceNotification = env.ACCEPTANCE_NOTIFICATION_DATE || (eventSlug === "aidp2026" ? "2026-11-20" : "");
  if (acceptanceNotification && !isIsoDate(acceptanceNotification)) {
    throw new Error("ACCEPTANCE_NOTIFICATION_DATE must be an ISO date");
  }
  const conferenceDeadline = parseDate(env.CONFERENCE_DEADLINE || defaultConferenceDeadline, "CONFERENCE_DEADLINE");
  const posterDeadline = parseDate(env.POSTER_DEADLINE || defaultPosterDeadline, "POSTER_DEADLINE");
  if (edition) {
    const year = edition[1];
    const yearMatches = (date) => !date || date.slice(0, 4) === year;
    if (conferenceDates.some((date) => !yearMatches(date)) || !yearMatches(acceptanceNotification) || !yearMatches(conferenceDeadline?.date) || !yearMatches(posterDeadline?.date)) {
      throw new Error(`Event dates must match ${year}`);
    }
  }
  const firstConferenceDate = conferenceDates.at(0) || null;
  const lastConferenceDate = conferenceDates.at(-1) || null;
  const posterDeadlineDate = posterDeadline?.date || null;
  const conferenceDeadlineDate = conferenceDeadline?.date || null;
  if (posterDeadlineDate && acceptanceNotification && posterDeadlineDate > acceptanceNotification) {
    throw new Error("POSTER_DEADLINE must not be after ACCEPTANCE_NOTIFICATION_DATE");
  }
  if (acceptanceNotification && firstConferenceDate && acceptanceNotification > firstConferenceDate) {
    throw new Error("ACCEPTANCE_NOTIFICATION_DATE must not be after the first conference date");
  }
  if (conferenceDeadlineDate && lastConferenceDate && conferenceDeadlineDate > lastConferenceDate) {
    throw new Error("CONFERENCE_DEADLINE must not be after the last conference date");
  }
  const registrationOpen = parseBoolean(env.REGISTRATION_OPEN, true);
  if (registrationOpen && conferenceDates.length < 1) {
    throw new Error("CONFERENCE_DATES is required when REGISTRATION_OPEN=true");
  }
  const turnstileEnabled = parseBoolean(env.TURNSTILE_ENABLED, true);
  const aliyunEnabled = parseBoolean(env.ALIYUN_CAPTCHA_ENABLED, false);
  const captchaProvider = env.CAPTCHA_PROVIDER || "auto";

  if (!["auto", "turnstile", "aliyun"].includes(captchaProvider)) {
    throw new Error("CAPTCHA_PROVIDER must be auto, turnstile, or aliyun");
  }
  if (!turnstileEnabled && !aliyunEnabled) {
    throw new Error("At least one CAPTCHA provider must be enabled");
  }
  if (captchaProvider === "turnstile" && !turnstileEnabled) {
    throw new Error("CAPTCHA_PROVIDER=turnstile requires TURNSTILE_ENABLED=true");
  }
  if (captchaProvider === "aliyun" && !aliyunEnabled) {
    throw new Error("CAPTCHA_PROVIDER=aliyun requires ALIYUN_CAPTCHA_ENABLED=true");
  }
  if (turnstileEnabled && (!env.TURNSTILE_SITE_KEY || !env.TURNSTILE_SECRET_KEY)) {
    throw new Error("Turnstile requires both TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY");
  }
  const aliyunRegion = env.ALIYUN_CAPTCHA_REGION || "cn";
  if (!["cn", "sgp"].includes(aliyunRegion)) {
    throw new Error("ALIYUN_CAPTCHA_REGION must be cn or sgp");
  }
  const defaultAliyunEndpoint = aliyunRegion === "cn"
    ? "captcha.cn-shanghai.aliyuncs.com"
    : "captcha.ap-southeast-1.aliyuncs.com";
  const aliyunEndpoint = (env.ALIYUN_CAPTCHA_ENDPOINT || defaultAliyunEndpoint).toLowerCase();
  if (!/^[a-z0-9.-]+\.aliyuncs\.com$/u.test(aliyunEndpoint)) {
    throw new Error("ALIYUN_CAPTCHA_ENDPOINT must be an Alibaba Cloud captcha endpoint hostname");
  }
  if (aliyunEnabled && (!env.ALIYUN_CAPTCHA_PREFIX || !env.ALIYUN_CAPTCHA_SCENE_ID)) {
    throw new Error("Aliyun Captcha requires ALIYUN_CAPTCHA_PREFIX and ALIYUN_CAPTCHA_SCENE_ID");
  }
  if (aliyunEnabled && (!env.ALIYUN_ACCESS_KEY_ID || !env.ALIYUN_ACCESS_KEY_SECRET)) {
    throw new Error("Aliyun Captcha requires RAM AccessKey credentials");
  }
  if (production && aliyunEnabled && [env.ALIYUN_CAPTCHA_PREFIX, env.ALIYUN_CAPTCHA_SCENE_ID, env.ALIYUN_ACCESS_KEY_ID, env.ALIYUN_ACCESS_KEY_SECRET].some(isPlaceholder)) {
    throw new Error("Production refuses placeholder Aliyun credentials");
  }

  const turnstileTestKeys = TURNSTILE_TEST_KEYS.has(env.TURNSTILE_SITE_KEY) || TURNSTILE_TEST_KEYS.has(env.TURNSTILE_SECRET_KEY);
  if (production && turnstileEnabled && turnstileTestKeys) {
    throw new Error("Production refuses Cloudflare Turnstile test keys");
  }
  if (production && turnstileEnabled && (isPlaceholder(env.TURNSTILE_SITE_KEY) || isPlaceholder(env.TURNSTILE_SECRET_KEY))) {
    throw new Error("Production refuses placeholder Turnstile credentials");
  }
  const turnstileHostnames = parseList(env.TURNSTILE_EXPECTED_HOSTNAMES).map((host) => host.toLowerCase());
  if (production && turnstileEnabled && turnstileHostnames.length === 0) {
    throw new Error("Production requires TURNSTILE_EXPECTED_HOSTNAMES");
  }

  const adminToken = env.ADMIN_API_TOKEN || "";
  if (production && (adminToken.length < 64 || adminToken === EXAMPLE_ADMIN_TOKEN || isPlaceholder(adminToken))) {
    throw new Error("Production requires a unique ADMIN_API_TOKEN of at least 32 random bytes");
  }

  const allowedOrigins = parseList(env.ALLOWED_ORIGINS || [
    "https://hkustsmartlab.github.io",
    "http://127.0.0.1:4000",
    "http://localhost:4000",
    "http://127.0.0.1:8000",
    "http://localhost:8000",
    "http://127.0.0.1:8787",
    "http://localhost:8787",
  ].join(","));
  const trustProxy = parseInteger(env.TRUST_PROXY, 0, { min: 0, max: 5 });
  const trustedProxyIps = parseList(env.TRUST_PROXY_IPS || (trustProxy > 0 ? "127.0.0.1,::1" : ""));
  if (trustedProxyIps.some((ip) => !isIP(ip))) {
    throw new Error("TRUST_PROXY_IPS must contain exact IP addresses, not hostnames or CIDRs");
  }
  const geoProvider = env.GEO_PROVIDER || "none";
  if (!["none", "cloudflare", "edgeone", "apnic"].includes(geoProvider)) {
    throw new Error("GEO_PROVIDER must be none, cloudflare, edgeone, or apnic");
  }
  const defaultCountryHeader = geoProvider === "cloudflare" ? "cf-ipcountry" : "eo-client-ipcountry";
  const countryHeader = (env.GEO_COUNTRY_HEADER || defaultCountryHeader).toLowerCase();
  if (!/^[a-z0-9-]+$/u.test(countryHeader)) {
    throw new Error("GEO_COUNTRY_HEADER contains invalid characters");
  }

  return {
    eventSlug,
    eventName,
    referencePrefix,
    staticSitePath,
    dataDirectory: env.DATA_DIR || "",
    conferenceDates,
    acceptanceNotification: acceptanceNotification || null,
    nodeEnv,
    production,
    host: env.HOST || "127.0.0.1",
    port: parseInteger(env.PORT, 8787, { min: 1, max: 65535 }),
    serveStatic: parseBoolean(env.SERVE_STATIC, true),
    allowedOrigins,
    trustProxy,
    trustedProxyIps,
    geo: {
      provider: geoProvider,
      countryHeader,
    },
    maxConnections: parseInteger(env.MAX_CONNECTIONS, 500, { min: 10, max: 100000 }),
    retentionDays: parseInteger(env.RETENTION_DAYS, 180, { min: 1, max: 3650 }),
    pdfMaxBytes: parseInteger(env.PDF_MAX_BYTES, 5 * 1024 * 1024, { min: 1024, max: 5 * 1024 * 1024 }),
    uploadTokenTtlMs: parseInteger(env.UPLOAD_TOKEN_TTL_MS, 15 * 60 * 1000, { min: 60000, max: 3600000 }),
    requestTimeoutMs: parseInteger(env.REQUEST_TIMEOUT_MS, 120000, { min: 15000, max: 180000 }),
    registrationOpen,
    posterOpen: parseBoolean(env.POSTER_OPEN, true),
    conferenceDeadline,
    posterDeadline,
    captchaProvider,
    turnstile: {
      enabled: turnstileEnabled,
      siteKey: env.TURNSTILE_SITE_KEY || "",
      secretKey: env.TURNSTILE_SECRET_KEY || "",
      expectedHostnames: turnstileHostnames,
      testMode: !production && turnstileTestKeys,
    },
    aliyun: {
      enabled: aliyunEnabled,
      region: aliyunRegion,
      prefix: env.ALIYUN_CAPTCHA_PREFIX || "",
      sceneId: env.ALIYUN_CAPTCHA_SCENE_ID || "",
      accessKeyId: env.ALIYUN_ACCESS_KEY_ID || "",
      accessKeySecret: env.ALIYUN_ACCESS_KEY_SECRET || "",
      securityToken: env.ALIYUN_SECURITY_TOKEN || "",
      endpoint: aliyunEndpoint,
    },
    adminToken,
    debugAdminEnabled: parseBoolean(env.DEBUG_ADMIN_ENABLED, !production),
    debugCaptchaBypass: parseBoolean(env.DEBUG_ALLOW_CAPTCHA_BYPASS, false),
    bodyLimit: parseInteger(env.BODY_LIMIT_BYTES, 32768, { min: 4096, max: 131072 }),
    captchaTimeoutMs: parseInteger(env.CAPTCHA_TIMEOUT_MS, 5000, { min: 1000, max: 15000 }),
    captchaConcurrency: parseInteger(env.CAPTCHA_MAX_CONCURRENCY, 20, { min: 1, max: 100 }),
    rateLimit: {
      windowMs: parseInteger(env.RATE_LIMIT_WINDOW_MS, 60000, { min: 1000, max: 3600000 }),
      apiPerWindow: parseInteger(env.RATE_LIMIT_API_PER_WINDOW, 120, { min: 10, max: 10000 }),
      submitWindowMs: parseInteger(env.RATE_LIMIT_SUBMIT_WINDOW_MS, 600000, { min: 10000, max: 86400000 }),
      submitPerWindow: parseInteger(env.RATE_LIMIT_SUBMIT_PER_WINDOW, 10, { min: 2, max: 1000 }),
      maxEntries: parseInteger(env.RATE_LIMIT_MAX_ENTRIES, 10000, { min: 100, max: 100000 }),
    },
  };
}
