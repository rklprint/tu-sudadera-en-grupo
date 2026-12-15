import type { ErrorEvent } from "@sentry/nextjs";

// Sentry 11 collects more by default. This site sends only scrubbed errors.
export const privateErrorOptions = {
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    genAI: { inputs: false, outputs: false },
    databaseQueryData: false,
    graphQL: { document: false, variables: false },
    stackFrameVariables: false,
    frameContextLines: 0,
  },
  tracesSampleRate: 0,
  tracePropagationTargets: [],
  beforeSendLog: () => null,
  beforeSendMetric: () => null,
  beforeSend: scrubErrorEvent,
};

export function scrubErrorEvent(event: ErrorEvent): ErrorEvent {
  delete event.request;
  delete event.user;
  delete event.message;
  delete event.extra;
  delete event.contexts;
  delete event.transaction;
  delete event.tags;
  delete event.fingerprint;
  event.breadcrumbs = [];
  for (const exception of event.exception?.values || []) {
    exception.value = "Error de aplicación";
    for (const frame of exception.stacktrace?.frames || []) {
      delete frame.vars;
      delete frame.pre_context;
      delete frame.post_context;
      delete frame.context_line;
      if (frame.filename) frame.filename = frame.filename.split(/[?#]/)[0];
      if (frame.abs_path) frame.abs_path = frame.abs_path.split(/[?#]/)[0];
    }
  }
  return event;
}
