import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import initSqlJs from 'sql.js';

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(moduleDir, '..');
const dataDir = path.join(appRoot, '.data');
const dbPath = process.env.SHIKAMARU_DB_PATH
  ? path.resolve(process.env.SHIKAMARU_DB_PATH)
  : path.join(dataDir, 'shikamaru-sqljs.sqlite');

fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const SQL = await initSqlJs();
const schemaSql = `
  CREATE TABLE IF NOT EXISTS snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    repo_root TEXT NOT NULL,
    created_at TEXT NOT NULL,
    summary_json TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS file_coverage (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    snapshot_id INTEGER NOT NULL,
    path TEXT NOT NULL,
    kind TEXT NOT NULL,
    status TEXT NOT NULL,
    test_files_json TEXT NOT NULL,
    possible_test_path TEXT,
    match_strategy TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS analytic_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_type TEXT NOT NULL,
    subject TEXT,
    payload_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`;

function openDatabase() {
  const existingBuffer = fs.existsSync(dbPath) ? fs.readFileSync(dbPath) : null;
  const db = new SQL.Database(existingBuffer);
  db.exec(schemaSql);
  return db;
}

function persist(db) {
  const data = db.export();
  fs.writeFileSync(dbPath, Buffer.from(data));
}

function mapRows(statement) {
  const rows = [];
  while (statement.step()) {
    rows.push(statement.getAsObject());
  }
  statement.free();
  return rows;
}

export function saveSnapshot(report) {
  const db = openDatabase();
  const createdAt = new Date().toISOString();
  const summaryJson = JSON.stringify(report.summary);
  const deleteStatement = db.prepare(`
    SELECT id
    FROM snapshots
    WHERE repo_root = $repoRoot
  `);
  deleteStatement.bind({ $repoRoot: report.repoRoot });
  const existingSnapshotIds = mapRows(deleteStatement).map((row) => Number(row.id));

  for (const snapshotId of existingSnapshotIds) {
    db.run('DELETE FROM file_coverage WHERE snapshot_id = ?', [snapshotId]);
  }

  db.run('DELETE FROM snapshots WHERE repo_root = ?', [report.repoRoot]);

  db.run('INSERT INTO snapshots (repo_root, created_at, summary_json) VALUES (?, ?, ?)', [
    report.repoRoot,
    createdAt,
    summaryJson,
  ]);

  const snapshotId = Number(db.exec('SELECT last_insert_rowid() AS id')[0].values[0][0]);

  for (const file of report.files) {
    db.run(
      `
      INSERT INTO file_coverage (
        snapshot_id,
        path,
        kind,
        status,
        test_files_json,
        possible_test_path,
        match_strategy
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
      [
        snapshotId,
        file.path,
        file.kind,
        file.status,
        JSON.stringify(file.testFiles),
        file.possibleTestPath,
        file.matchStrategy,
      ],
    );
  }

  persist(db);
  db.close();

  return {
    id: snapshotId,
    createdAt,
  };
}

export function getLatestSnapshot(repoRoot) {
  const db = openDatabase();
  const snapshotStatement = db.prepare(`
    SELECT id, repo_root AS repoRoot, created_at AS createdAt, summary_json AS summaryJson
    FROM snapshots
    WHERE repo_root = $repoRoot
    ORDER BY id DESC
    LIMIT 1
  `);
  snapshotStatement.bind({ $repoRoot: repoRoot });
  const [snapshot] = mapRows(snapshotStatement);

  if (!snapshot) {
    db.close();
    return null;
  }

  const filesStatement = db.prepare(`
    SELECT
      path,
      kind,
      status,
      test_files_json AS testFilesJson,
      possible_test_path AS possibleTestPath,
      match_strategy AS matchStrategy
    FROM file_coverage
    WHERE snapshot_id = $snapshotId
    ORDER BY status ASC, kind ASC, path ASC
  `);
  filesStatement.bind({ $snapshotId: snapshot.id });
  const files = mapRows(filesStatement).map((row) => ({
    path: row.path,
    kind: row.kind,
    status: row.status,
    testFiles: JSON.parse(row.testFilesJson),
    possibleTestPath: row.possibleTestPath,
    matchStrategy: row.matchStrategy,
  }));

  const result = {
    snapshot: {
      id: Number(snapshot.id),
      repoRoot: snapshot.repoRoot,
      createdAt: snapshot.createdAt,
    },
    summary: JSON.parse(snapshot.summaryJson),
    files,
  };

  db.close();
  return result;
}

export function saveEvent(event) {
  const db = openDatabase();
  const createdAt = new Date().toISOString();

  db.run(
    'INSERT INTO analytic_events (event_type, subject, payload_json, created_at) VALUES (?, ?, ?, ?)',
    [event.eventType, event.subject ?? null, JSON.stringify(event.payload ?? {}), createdAt],
  );

  const id = Number(db.exec('SELECT last_insert_rowid() AS id')[0].values[0][0]);
  persist(db);
  db.close();

  return {
    id,
    createdAt,
  };
}

export function listEvents(limit = 20) {
  const db = openDatabase();
  const statement = db.prepare(`
    SELECT
      id,
      event_type AS eventType,
      subject,
      payload_json AS payloadJson,
      created_at AS createdAt
    FROM analytic_events
    ORDER BY id DESC
    LIMIT $limit
  `);
  statement.bind({ $limit: limit });

  const result = mapRows(statement).map((row) => ({
    id: Number(row.id),
    eventType: row.eventType,
    subject: row.subject,
    payload: JSON.parse(row.payloadJson),
    createdAt: row.createdAt,
  }));
  db.close();
  return result;
}
