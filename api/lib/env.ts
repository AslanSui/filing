import { config } from "dotenv";

// v0 / Vercel CLI write project env vars to .env.development.local; plain `dotenv/config` only reads .env.
config({ path: [".env.development.local", ".env.local", ".env"], quiet: true });

function required(name: string): string {
  const value = process.env[name];
  if (!value && process.env.NODE_ENV === "production") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value ?? "";
}

export const env = {
  appId: required("APP_ID"),
  appSecret: required("APP_SECRET"),
  isProduction: process.env.NODE_ENV === "production",
  databaseUrl: required("DATABASE_URL"),
};
