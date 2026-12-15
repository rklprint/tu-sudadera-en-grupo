import assert from "node:assert/strict";
import test from "node:test";
import { privateErrorOptions, scrubErrorEvent } from "../lib/error-telemetry";

test("error telemetry removes consultation and shared-design details", () => {
  const secret = "TEST_PRIVATE_CONTACT";
  const event = scrubErrorEvent({
    type: undefined,
    event_id: "diagnostic-id",
    request: {
      url: `https://example.com/d/${secret}`,
      data: secret,
      cookies: { session: secret },
    },
    user: { email: secret },
    message: secret,
    extra: { names: secret },
    contexts: { custom: { value: secret } },
    tags: { name: secret },
    fingerprint: [secret],
    transaction: secret,
    breadcrumbs: [{ message: secret }],
    exception: {
      values: [
        {
          type: "TypeError",
          value: secret,
          stacktrace: {
            frames: [
              {
                filename: `https://example.com/app.js?name=${secret}`,
                abs_path: `https://example.com/app.js#${secret}`,
                vars: { contact: secret },
                context_line: secret,
                pre_context: [secret],
                post_context: [secret],
                lineno: 12,
              },
            ],
          },
        },
      ],
    },
  });
  assert.equal(JSON.stringify(event).includes(secret), false);
  assert.equal(event.event_id, "diagnostic-id");
  assert.equal(event.exception?.values?.[0].stacktrace?.frames?.[0].lineno, 12);
  assert.equal(privateErrorOptions.beforeSendLog(), null);
  assert.equal(privateErrorOptions.beforeSendMetric(), null);
});
