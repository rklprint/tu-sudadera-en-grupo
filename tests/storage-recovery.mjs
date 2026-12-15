// Rehearse an export and restore using only local Wrangler processes and synthetic data.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { cp, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const project = fileURLToPath(new URL("../", import.meta.url));
const cli = join(project, "node_modules", "wrangler", "bin", "wrangler.js");
const temporaryRoot = resolve(tmpdir());
const work = await mkdtemp(join(temporaryRoot, "tsg-recovery-"));
const config = join(work, "wrangler.json");
const dump = join(work, "export.sql");

function wrangler(...args) {
  const command = spawnSync(process.execPath, [cli, ...args, "--local", "--config", config], {
    cwd: work,
    encoding: "utf8",
    timeout: 90_000,
    env: {
      ...process.env,
      CI: "true",
      WRANGLER_SEND_METRICS: "false",
      WRANGLER_LOG_PATH: join(work, "logs"),
      CLOUDFLARE_API_TOKEN: "",
      CLOUDFLARE_API_KEY: "",
    },
  });
  if (command.error) throw command.error;
  assert.equal(command.status, 0, `${args.slice(0, 3).join(" ")}\n${command.stderr}\n${command.stdout.slice(-1200)}`);
  return command.stdout;
}

function query(db, sql) {
  const output = wrangler("d1", "execute", db, "--command", sql, "--json");
  const responses = JSON.parse(output);
  return responses.map(({ success, results }) => { assert.equal(success, true); return results; });
}

function snapshot(db) {
  const [tables] = query(db, "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' ORDER BY name");
  const counts = tables.map(({ name }) => {
    assert.match(name, /^[a-zA-Z_][a-zA-Z_0-9]*$/);
    return `SELECT '${name}' AS name, count(*) AS count FROM "${name}"`;
  });
  const rows = query(db, counts.join(";")).flat();
  const [relation, foreignKeys] = query(db, [
    "SELECT c.id, c.logo_key, c.configuration_json, n.id AS outbox_id, n.status FROM consultations c JOIN notification_outbox n ON n.consultation_id=c.id ORDER BY c.id",
    "PRAGMA foreign_key_check",
  ].join(";"));
  assert.deepEqual(foreignKeys, []);
  assert.equal(relation.length, 1);
  assert.equal(relation[0].logo_key, "logos/fixture.bin");
  assert.equal(relation[0].outbox_id, "outbox-fixture");
  return { counts: Object.fromEntries(rows.map(({ name, count }) => [name, count])), relation };
}

try {
  const migrations = join(work, "drizzle");
  await cp(join(project, "drizzle"), migrations, { recursive: true });
  const migrationCount = (await readdir(migrations)).filter((name) => name.endsWith(".sql")).length;
  assert.ok(migrationCount > 0);
  await writeFile(config, JSON.stringify({
    name: "tsg-local-recovery",
    compatibility_date: "2025-06-18",
    d1_databases: ["SOURCE", "RESTORED"].map((binding) => ({
      binding,
      database_name: `tsg-local-${binding.toLowerCase()}`,
      database_id: randomUUID(),
      migrations_dir: "drizzle",
    })),
    r2_buckets: [
      { binding: "FILES", bucket_name: "tsg-local-files" },
      { binding: "RESTORED_FILES", bucket_name: "tsg-local-restored-files" },
    ],
  }));

  wrangler("d1", "migrations", "apply", "SOURCE");
  query("SOURCE", `
    INSERT INTO consultations (id,request_key,request_hash,name,configuration_json,logo_key,privacy_version,created_at,updated_at)
      VALUES ('consult-fixture','request-fixture','fixture','Grupo de prueba','{"color":"Azul cielo"}','logos/fixture.bin','prueba',1,1);
    INSERT INTO notification_outbox (id,consultation_id,next_attempt_at)
      VALUES ('outbox-fixture','consult-fixture',2);
  `);
  const original = snapshot("SOURCE");
  assert.equal(original.counts.d1_migrations, migrationCount);
  wrangler("d1", "export", "SOURCE", "--output", dump);
  // D1 exposes foreign_key_check. Also verify the exported SQL with SQLite's full integrity check.
  const offline = new DatabaseSync(":memory:");
  try {
    offline.exec(await readFile(dump, "utf8"));
    assert.equal(offline.prepare("PRAGMA integrity_check").get().integrity_check, "ok");
  } finally {
    offline.close();
  }
  wrangler("d1", "execute", "RESTORED", "--file", dump);
  const restored = snapshot("RESTORED");
  assert.deepEqual(restored, original);

  const asset = randomBytes(2048);
  const input = join(work, "input.bin");
  const backup = join(work, "backup.bin");
  const output = join(work, "restored.bin");
  const key = restored.relation[0].logo_key;
  await writeFile(input, asset);
  wrangler("r2", "object", "put", `tsg-local-files/${key}`, "--file", input);
  // Every invocation starts a fresh runtime, exercising persistence between processes.
  wrangler("r2", "object", "get", `tsg-local-files/${key}`, "--file", backup);
  assert.deepEqual(await readFile(backup), asset);
  wrangler("r2", "object", "put", `tsg-local-restored-files/${key}`, "--file", backup);
  wrangler("r2", "object", "get", `tsg-local-restored-files/${key}`, "--file", output);
  assert.deepEqual(await readFile(output), asset);
  console.log(`Restauración local verificada. ${migrationCount} migraciones, ${Object.keys(restored.counts).length} tablas, relaciones íntegras y ${asset.length} bytes R2 idénticos.`);
} finally {
  // Remove only this invocation's freshly created temporary directory.
  assert.equal(dirname(work), temporaryRoot);
  await rm(work, { recursive: true, force: true, maxRetries: 3 });
}
