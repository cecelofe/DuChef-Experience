/**
 * DuChef Live — Isolated Local Real-Time SSE Relay (No Paid APIs / Local Demo Infrastructure)
 *
 * Security model (demo, local-only):
 *   POST /sessions                     { sessionId, bookingId, publisherToken, viewerToken }
 *   POST /sessions/:id/location        Header x-duchef-live-token: publisherToken
 *   GET  /sessions/:id/stream?token=   viewerToken only (read-only)
 *   POST /sessions/:id/stop            Header x-duchef-live-token: publisherToken
 *
 * - Publisher and viewer credentials are distinct; the stream endpoint rejects publisher tokens.
 * - Sessions are never overwritten: a second POST for an existing id returns 409.
 * - Coordinates are validated (finite, lat/lng ranges, sane timestamp).
 * - Coordinates are purged on stop and automatically after the retention window.
 */

import http from 'node:http';
import { URL } from 'node:url';

const RETENTION_MS = 24 * 60 * 60 * 1000;
const MAX_SESSIONS = 200;
const MAX_PAYLOAD_BYTES = 65_536;

export function createDuChefLiveRelayServer() {
  /** @type {Map<string, { bookingId: string; publisherToken: string; viewerToken: string; active: boolean; latest: any; clients: Set<http.ServerResponse>; createdAt: number; expiresAt: number }>} */
  const sessions = new Map();

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, x-duchef-live-token',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  };

  const json = (res, status, payload) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders });
    res.end(JSON.stringify(payload));
  };

  const readJson = (req) =>
    new Promise((resolve, reject) => {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
        if (body.length > MAX_PAYLOAD_BYTES) reject(new Error('Payload too large'));
      });
      req.on('end', () => {
        try {
          resolve(body ? JSON.parse(body) : {});
        } catch (err) {
          reject(err);
        }
      });
      req.on('error', reject);
    });

  const validateCoordinate = (coord, now) => {
    if (!coord || typeof coord !== 'object') return null;
    const { latitude, longitude } = coord;
    if (typeof latitude !== 'number' || !Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
      return null;
    }
    if (
      typeof longitude !== 'number' ||
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180
    ) {
      return null;
    }
    const timestamp = typeof coord.timestamp === 'number' ? coord.timestamp : now;
    if (!Number.isFinite(timestamp) || timestamp < 0 || timestamp > now + 5 * 60_000) return null;
    const accuracy =
      typeof coord.accuracyMeters === 'number' &&
      Number.isFinite(coord.accuracyMeters) &&
      coord.accuracyMeters >= 0
        ? coord.accuracyMeters
        : undefined;
    return {
      latitude: Number(latitude.toFixed(6)),
      longitude: Number(longitude.toFixed(6)),
      accuracyMeters: accuracy,
      timestamp,
      source: coord.source === 'real_gps' ? 'real_gps' : 'demo',
    };
  };

  const endSession = (sessionId, session, reason) => {
    session.active = false;
    session.latest = null; // purge retained coordinates immediately on end
    for (const client of session.clients) {
      client.write(`event: stopped\ndata: ${JSON.stringify({ sessionId, reason })}\n\n`);
      client.end();
    }
    session.clients.clear();
    sessions.delete(sessionId);
  };

  const server = http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, corsHeaders);
      res.end();
      return;
    }

    const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
    const path = reqUrl.pathname;
    const now = Date.now();

    if (req.method === 'GET' && path === '/health') {
      json(res, 200, {
        ok: true,
        activeSessions: sessions.size,
        permissions: 'publisher/viewer tokens are distinct; session overwrite rejected',
      });
      return;
    }

    if (req.method === 'POST' && path === '/sessions') {
      try {
        const body = await readJson(req);
        const { sessionId, bookingId, publisherToken, viewerToken } = body;
        if (!sessionId || !bookingId || !publisherToken || !viewerToken) {
          json(res, 400, {
            ok: false,
            error: 'sessionId, bookingId, publisherToken and viewerToken required',
          });
          return;
        }
        if (publisherToken === viewerToken) {
          json(res, 400, { ok: false, error: 'Publisher and viewer tokens must differ' });
          return;
        }
        if (sessions.has(sessionId)) {
          // Never allow a new client to hijack or overwrite an existing live session.
          json(res, 409, { ok: false, error: 'Session already exists' });
          return;
        }
        if (sessions.size >= MAX_SESSIONS) {
          json(res, 429, { ok: false, error: 'Session capacity reached' });
          return;
        }
        sessions.set(sessionId, {
          bookingId,
          publisherToken,
          viewerToken,
          active: true,
          latest: null,
          clients: new Set(),
          createdAt: now,
          expiresAt: now + RETENTION_MS,
        });
        json(res, 201, { ok: true, sessionId });
      } catch {
        json(res, 400, { ok: false, error: 'Invalid JSON' });
      }
      return;
    }

    const match = path.match(/^\/sessions\/([^/]+)\/(location|stream|stop)$/);
    if (!match) {
      json(res, 404, { ok: false, error: 'Not found' });
      return;
    }

    const sessionId = decodeURIComponent(match[1]);
    const action = match[2];
    const session = sessions.get(sessionId);
    const providedToken =
      req.headers['x-duchef-live-token'] || reqUrl.searchParams.get('token') || '';

    if (!session) {
      json(res, 404, { ok: false, error: 'Session not found' });
      return;
    }
    if (session.expiresAt < now) {
      endSession(sessionId, session, 'retention_expired');
      json(res, 410, { ok: false, error: 'Session expired' });
      return;
    }

    const isPublisherAction = action === 'location' || action === 'stop';
    const expectedToken = isPublisherAction ? session.publisherToken : session.viewerToken;
    if (providedToken !== expectedToken) {
      json(res, 403, {
        ok: false,
        error: isPublisherAction
          ? 'Forbidden: publisher credential required'
          : 'Forbidden: viewer credential required',
      });
      return;
    }

    if (req.method === 'GET' && action === 'stream') {
      if (!session.active) {
        json(res, 410, { ok: false, error: 'Session ended' });
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        ...corsHeaders,
      });
      res.write(`event: connected\ndata: ${JSON.stringify({ sessionId })}\n\n`);
      if (session.latest) {
        res.write(`event: location\ndata: ${JSON.stringify(session.latest)}\n\n`);
      }
      session.clients.add(res);
      req.on('close', () => {
        session.clients.delete(res);
      });
      return;
    }

    if (req.method === 'POST' && action === 'location') {
      if (!session.active) {
        json(res, 409, { ok: false, error: 'Session already stopped' });
        return;
      }
      try {
        const coord = await readJson(req);
        const validated = validateCoordinate(coord, Date.now());
        if (!validated) {
          json(res, 400, { ok: false, error: 'Invalid coordinate payload' });
          return;
        }
        session.latest = validated;
        const payload = `event: location\ndata: ${JSON.stringify(validated)}\n\n`;
        for (const client of session.clients) {
          client.write(payload);
        }
        json(res, 200, { ok: true });
      } catch {
        json(res, 400, { ok: false, error: 'Invalid coordinate payload' });
      }
      return;
    }

    if (req.method === 'POST' && action === 'stop') {
      endSession(sessionId, session, 'manual_stop');
      json(res, 200, { ok: true, purged: true });
      return;
    }

    json(res, 405, { ok: false, error: 'Method not allowed' });
  });

  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [sessionId, session] of sessions) {
      if (session.expiresAt < now) endSession(sessionId, session, 'retention_expired');
    }
  }, 60_000);
  sweep.unref?.();
  server.on('close', () => clearInterval(sweep));

  return server;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.DUCHEF_LIVE_PORT || 8091);
  const srv = createDuChefLiveRelayServer();
  srv.listen(port, '127.0.0.1', () => {
    console.log(`DuChef Live local SSE relay listening on http://127.0.0.1:${port}`);
  });
}
