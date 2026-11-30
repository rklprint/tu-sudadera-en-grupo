import { privateErrorOptions } from "./lib/error-telemetry";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

const captureNavigation = dsn
  ? import("@sentry/nextjs").then((sentry) => {
      sentry.init({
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
      return sentry.captureRouterTransitionStart;
    }).catch(() => undefined)
  : undefined;

export function onRouterTransitionStart(href: string, navigationType: string) {
  void captureNavigation?.then((capture) => capture?.(href, navigationType));
}
