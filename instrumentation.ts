import * as Sentry from "@sentry/nextjs";
import { privateErrorOptions } from "./lib/error-telemetry";

export async function register() {
  const dsn = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn) return;

  Sentry.init({
    ...privateErrorOptions,
    dsn,
    environment: process.env.APP_ENV || process.env.VERCEL_ENV || "development",
    release: process.env.SENTRY_RELEASE,
  });
}

export const onRequestError = Sentry.captureRequestError;
