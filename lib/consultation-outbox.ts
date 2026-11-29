import { getSiteRuntimeEnv, type SiteRuntimeEnv } from "./runtime-env";
/** Scheduled retries: DB receipt is independent of notification delivery. Provider key is stable. */
export async function flushConsultationOutbox(
  env: SiteRuntimeEnv = getSiteRuntimeEnv(),
  now = Date.now(),
) {
  const { DB, RESEND_API_KEY, QUOTE_FROM_EMAIL, QUOTE_TO_EMAIL } = env;
  if (!DB || !RESEND_API_KEY || !QUOTE_FROM_EMAIL || !QUOTE_TO_EMAIL) return;
  const rows = await DB.prepare(
    "SELECT id,consultation_id,attempts,first_attempt_at FROM notification_outbox WHERE status IN ('pending','sending') AND next_attempt_at<=? AND lease_until<? ORDER BY next_attempt_at LIMIT 10",
  )
    .bind(now, now)
    .all<{
      id: string;
      consultation_id: string;
      attempts: number;
      first_attempt_at: number | null;
    }>();
  for (const row of rows.results || []) {
    // Never retry beyond Resend's 24-hour deduplication window, including after a prolonged outage.
    if (
      row.first_attempt_at !== null &&
      now - row.first_attempt_at >= 23 * 3600000
    ) {
      await DB.prepare(
        "UPDATE notification_outbox SET status='failed',last_error='idempotency_window_expired' WHERE id=? AND status IN ('pending','sending') AND lease_until<?",
      )
        .bind(row.id, now)
        .run();
      continue;
    }
    const lease = crypto.randomUUID();
    const claimed = await DB.prepare(
      "UPDATE notification_outbox SET status='sending',lease_until=?,lease_token=?,attempts=attempts+1,first_attempt_at=COALESCE(first_attempt_at,?) WHERE id=? AND status IN ('pending','sending') AND lease_until<? RETURNING id",
    )
      .bind(now + 120000, lease, now, row.id, now)
      .first();
    if (!claimed) continue;
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          "Content-Type": "application/json",
          "Idempotency-Key": row.id,
        },
        body: JSON.stringify({
          from: QUOTE_FROM_EMAIL,
          to: [QUOTE_TO_EMAIL],
          subject: `Nueva consulta TSG · ${row.consultation_id}`,
          text: `Hay una nueva consulta guardada: ${row.consultation_id}.\nAbre la bandeja privada de consultas para ver el contacto y la idea:\n${(env.APP_ORIGIN || "https://tusudaderaengrupo.es").replace(/\/$/, "")}/admin/consultas\n\nLa consulta no inicia un pago.`,
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error(`provider_${response.status}`);
      const receipt = (await response.json()) as { id?: string };
      if (!receipt.id) throw new Error("provider_invalid_receipt");
      await DB.prepare(
        "UPDATE notification_outbox SET status='sent',sent_at=?,lease_until=0,lease_token=NULL,last_error=NULL WHERE id=? AND lease_token=?",
      )
        .bind(Date.now(), row.id, lease)
        .run();
    } catch (error) {
      // Finish retries inside the provider's 24 h idempotency window; failed rows remain visible in the inbox.
      const attempts = row.attempts + 1,
        exhausted = attempts >= 8;
      await DB.prepare(
        "UPDATE notification_outbox SET status=?,next_attempt_at=?,lease_until=0,lease_token=NULL,last_error=? WHERE id=? AND lease_token=?",
      )
        .bind(
          exhausted ? "failed" : "pending",
          Date.now() + Math.min(3600000, 60000 * 2 ** attempts),
          error instanceof Error && /^provider_\w+$/.test(error.message)
            ? error.message
            : "delivery_error",
          row.id,
          lease,
        )
        .run();
    }
  }
}
export async function maintainLaunchData(env: SiteRuntimeEnv) {
  if (!env.DB) return;
  await env.DB.batch([
    env.DB.prepare(
      "DELETE FROM shared_designs WHERE expires_at<? OR revoked_at IS NOT NULL",
    ).bind(Date.now()),
    env.DB.prepare("DELETE FROM launch_rate_limits WHERE expires_at<?").bind(
      Date.now(),
    ),
  ]);
  await flushConsultationOutbox(env);
}
