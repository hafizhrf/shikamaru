import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { getLatestSnapshot, listEvents, saveEvent, saveSnapshot } from './database.js';
import { scanRepository } from './repo-scanner.js';

const defaultRepo = 'D:\\Kerja\\newVembrace\\vembrace';
const port = Number(process.env.PORT || '8787');
const app = new Hono();

app.use('/api/*', cors());

function getRepoRoot(request) {
  return request.query('repoRoot') || defaultRepo;
}

app.get('/api/overview', (context) => {
  const repoRoot = getRepoRoot(context.req);
  const snapshot = getLatestSnapshot(repoRoot);

  if (!snapshot) {
    return context.json({
      snapshot: {
        createdAt: null,
        repoRoot,
      },
      summary: {
        totalFiles: 0,
        coveredFiles: 0,
        pendingFiles: 0,
        coveragePercent: 0,
        totalTestFiles: 0,
        widgetTestFiles: 0,
        unitTestFiles: 0,
        totalTestCases: 0,
        widgetTestCases: 0,
        unitTestCases: 0,
      },
      kinds: [
        { kind: 'widget', totalFiles: 0, coveredFiles: 0, pendingFiles: 0, coveragePercent: 0 },
        { kind: 'unit', totalFiles: 0, coveredFiles: 0, pendingFiles: 0, coveragePercent: 0 },
      ],
    });
  }

  const kindSummary = ['widget', 'unit'].map((kind) => {
    const matchingFiles = snapshot.files.filter((file) => file.kind === kind);
    const coveredFiles = matchingFiles.filter((file) => file.status === 'covered').length;
    return {
      kind,
      totalFiles: matchingFiles.length,
      coveredFiles,
      pendingFiles: matchingFiles.length - coveredFiles,
      coveragePercent: matchingFiles.length ? (coveredFiles / matchingFiles.length) * 100 : 0,
    };
  });

  return context.json({
    snapshot: snapshot.snapshot,
    summary: snapshot.summary,
    kinds: kindSummary,
  });
});

app.get('/api/files', (context) => {
  const repoRoot = getRepoRoot(context.req);
  const kind = context.req.query('kind') ?? 'all';
  const status = context.req.query('status') ?? 'all';
  const snapshot = getLatestSnapshot(repoRoot);

  if (!snapshot) {
    return context.json({ files: [] });
  }

  const files = snapshot.files.filter((file) => {
    if (kind !== 'all' && file.kind !== kind) {
      return false;
    }
    if (status !== 'all' && file.status !== status) {
      return false;
    }
    return true;
  });

  return context.json({ files });
});

app.get('/api/events', (context) => {
  const limit = Number(context.req.query('limit') ?? '20');
  return context.json({ events: listEvents(limit) });
});

app.post('/api/events', async (context) => {
  const payload = await context.req.json();

  if (!payload?.eventType) {
    return context.json({ error: 'eventType wajib diisi.' }, 400);
  }

  const saved = saveEvent(payload);
  return context.json({ ok: true, event: saved }, 201);
});

app.post('/api/scan', async (context) => {
  const payload = await context.req.json().catch(() => ({}));
  const repoRoot = payload.repoRoot || defaultRepo;

  try {
    const report = scanRepository(repoRoot);
    const snapshot = saveSnapshot(report);

    saveEvent({
      eventType: 'scan.completed',
      subject: repoRoot,
      payload: {
        snapshotId: snapshot.id,
        summary: report.summary,
      },
    });

    return context.json({
      ok: true,
      snapshot,
      summary: report.summary,
    });
  } catch (error) {
    return context.json({ error: error.message }, 500);
  }
});

app.post('/api/reports', async (context) => {
  const payload = await context.req.json().catch(() => ({}));

  if (!payload?.repoRoot || !payload?.summary || !Array.isArray(payload?.files)) {
    return context.json({ error: 'Payload report tidak valid.' }, 400);
  }

  try {
    const snapshot = saveSnapshot(payload);

    saveEvent({
      eventType: 'report.received',
      subject: payload.repoRoot,
      payload: {
        snapshotId: snapshot.id,
        summary: payload.summary,
      },
    });

    return context.json({
      ok: true,
      snapshot,
      summary: payload.summary,
    });
  } catch (error) {
    return context.json({ error: error.message }, 500);
  }
});

app.post('/api/reports', async (context) => {
  const payload = await context.req.json().catch(() => ({}));

  if (!payload?.repoRoot || !payload?.summary || !Array.isArray(payload?.files)) {
    return context.json({ error: 'Payload report tidak valid.' }, 400);
  }

  try {
    const snapshot = saveSnapshot(payload);

    saveEvent({
      eventType: 'report.received',
      subject: payload.repoRoot,
      payload: {
        snapshotId: snapshot.id,
        summary: payload.summary,
      },
    });

    return context.json({
      ok: true,
      snapshot,
      summary: payload.summary,
    });
  } catch (error) {
    return context.json({ error: error.message }, 500);
  }
});

serve(
  {
    fetch: app.fetch,
    port,
  },
  (info) => {
    console.log(`Hono server running at http://127.0.0.1:${info.port}`);
  },
);
