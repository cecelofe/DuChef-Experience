/**
 * DuChef Live — Isolated Local Real-Time SSE Relay (No Paid APIs / Local Demo Infrastructure)
 *
 * Endpoints:
 *   GET  /health
 *   POST /sessions                     { sessionId, token, bookingId }
 *   POST /sessions/:id/location        Header: x-duchef-live-token, Body: { latitude, longitude, timestamp, source }
 *   GET  /sessions/:id/stream?token=   SSE stream of 'location' & 'stopped' events
 *   POST /sessions/:id/stop            Header: x-duchef-live-token (ends session & purges coordinate history)
 */

import http from 'node:http';
import { URL } from 'node:url';

export function createDuChefLiveRelayServer() {
  /** @type {Map<string, { bookingId: string; token: string; active: boolean; latest: any; clients: Set<http.ServerResponse> }>} */
  const sessions = new Map();

  const json = (res, status, payload) => {
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, x-duchef-live-token',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    });
    res.end(JSON.stringify(payload));
  };

  const readJson = (req) =>
    new Promise((resolve, reject) => {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
        if (body.length > 65_536) reject(new Error('Payload too large'));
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

  const server = http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, x-duchef-live-token',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      });
      res.end();
      return;
    }

    const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
    const path = reqUrl.pathname;

    if (req.method === 'GET' && path === '/health') {
      json(res, 200, { ok: true, activeSessions: sessions.size });
      return;
    }

    if (req.method === 'POST' && path === '/sessions') {
      try {
        const body = await readJson(req);
        const { sessionId, token, bookingId } = body;
        if (!sessionId || !token || !bookingId) {
          json(res, 400, { ok: false, error: 'sessionId, token and bookingId required' });
          return;
        }
        sessions.set(sessionId, {
          bookingId,
          token,
          active: true,
          latest: null,
          clients: new Set(),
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
    if (providedToken !== session.token) {
      json(res, 403, { ok: false, error: 'Forbidden: participant token mismatch' });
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
        'Access-Control-Allow-Origin': '*',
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
        if (typeof coord.latitude !== 'number' || typeof coord.longitude !== 'number') {
          json(res, 400, { ok: false, error: 'Valid latitude/longitude required' });
          return;
        }
        session.latest = {
          latitude: coord.latitude,
          longitude: coord.longitude,
          accuracyMeters: coord.accuracyMeters,
          timestamp: typeof coord.timestamp === 'number' ? coord.timestamp : Date.now(),
          source: coord.source === 'real_gps' ? 'real_gps' : 'demo',
        };
        const payload = `event: location\ndata: ${JSON.stringify(session.latest)}\n\n`;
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
      session.active = false;
      session.latest = null; // purge retained coordinates immediately on end
      for (const client of session.clients) {
        client.write(`event: stopped\ndata: ${JSON.stringify({ sessionId })}\n\n`);
        client.end();
      }
      session.clients.clear();
      sessions.delete(sessionId);
      json(res, 200, { ok: true, purged: true });
      return;
    }

    json(res, 405, { ok: false, error: 'Method not allowed' });
  });

  return server;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.DUCHEF_LIVE_PORT || 8091);
  const srv = createDuChefLiveRelayServer();
  srv.listen(port, '127.0.0.1', () => {
    console.log(`DuChef Live local SSE relay listening on http://127.0.0.1:${port}`);
  });
}
