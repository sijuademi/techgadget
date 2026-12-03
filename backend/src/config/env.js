import "dotenv/config";

const parseOrigins = (rawOrigin) => {
  if (!rawOrigin) return ["http://localhost:5173"];
  return rawOrigin
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
};

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5001,
  corsOrigins: parseOrigins(process.env.CORS_ORIGIN),
  databaseUrl: process.env.DATABASE_URL || "",
  sessionSecret:
    process.env.SESSION_SECRET ||
    (process.env.NODE_ENV === "production"
      ? ""
      : "dev-only-insecure-session-secret-change-in-prod"),
  sessionTtlHours: Number(process.env.SESSION_TTL_HOURS) || 168,
  googleClientId: process.env.GOOGLE_CLIENT_ID || "",
  mailgunApiKey: process.env.MAILGUN_API_KEY || "",
  mailgunDomain: process.env.MAILGUN_DOMAIN || "",
  mailgunFromEmail:
    process.env.MAILGUN_FROM_EMAIL || "SijuTech <noreply@example.com>",
};
