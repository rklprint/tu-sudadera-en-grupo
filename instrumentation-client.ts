import * as Sentry from "@sentry/nextjs";
import { privateErrorOptions } from "./lib/error-telemetry";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    ...privateErrorOptions,
    dsn,
    environment:
      process.env.NEXT_PUBLIC_APP_ENV ||
      process.env.NEXT_PUBLIC_VERCEL_ENV ||
      "development",
    release: process.env.NEXT_PUBLIC_SENTRY_RELEASE,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
  });
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
