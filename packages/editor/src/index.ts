import express from 'express';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import helmet from 'helmet';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const PORT = parseInt(process.env.EDITOR_PORT || '4002', 10);
const HOST = process.env.HOST || '0.0.0.0';
const MAX_CLIENTS = parseInt(process.env.WS_MAX_CLIENTS || '1000', 10);

interface EditorSession {
  id: string;
  componentId: string;
  clients: Map<string, WebSocket>;
  code: string;
  lastModified: Date;
}

interface EditorOperation {
  type: 'insert' | 'delete' | 'replace';
  position: number;
  length?: number;
  text?: string;
  userId: string;
  sessionId: string;
}

const sessions = new Map<string, EditorSession>();

const app = express();
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json());

const publicDir = path.resolve(__dirname, 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

app.use(express.static(publicDir));

app.get('/api/editor/sessions', (_req, res) => {
  const sessionList = Array.from(sessions.values()).map((s) => ({
    id: s.id,
    componentId: s.componentId,
    clientCount: s.clients.size,
    lastModified: s.lastModified,
  }));
  res.json({ sessions: sessionList });
});

app.post('/api/editor/sessions', (req, res) => {
  const { componentId } = req.body;
  if (!componentId) {
    res.status(400).json({ error: 'componentId is required' });
    return;
  }

  const session: EditorSession = {
    id: uuidv4(),
    componentId,
    clients: new Map(),
    code: req.body.code || '',
    lastModified: new Date(),
  };

  sessions.set(session.id, session);
  res.status(201).json({ session: { id: session.id, componentId: session.componentId } });
});

app.get('/api/editor/sessions/:id', (req, res) => {
  const session = sessions.get(req.params.id);
  if (!session) {
    res.status(404).json({ error: 'Session not found' });
    return;
  }
  res.json({
    session: {
      id: session.id,
      componentId: session.componentId,
      code: session.code,
      clientCount: session.clients.size,
      lastModified: session.lastModified,
    },
  });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, maxPayload: 1024 * 1024 });

wss.on('connection', (ws: WebSocket, req) => {
  const url = new URL(req.url || '', `http://${HOST}`);
  const sessionId = url.searchParams.get('session');
  const userId = url.searchParams.get('userId') || uuidv4();

  if (!sessionId || !sessions.has(sessionId)) {
    ws.send(JSON.stringify({ type: 'error', message: 'Invalid or missing session ID' }));
    ws.close();
    return;
  }

  if (sessions.get(sessionId)!.clients.size >= MAX_CLIENTS) {
    ws.send(JSON.stringify({ type: 'error', message: 'Session at maximum capacity' }));
    ws.close();
    return;
  }

  const session = sessions.get(sessionId)!;
  session.clients.set(userId, ws);

  ws.send(JSON.stringify({
    type: 'init',
    userId,
    sessionId,
    code: session.code,
    clientCount: session.clients.size,
  }));

  broadcastToSession(sessionId, {
    type: 'user-joined',
    userId,
    clientCount: session.clients.size,
  }, userId);

  ws.on('message', (raw: Buffer) => {
    try {
      const message = JSON.parse(raw.toString());

      switch (message.type) {
        case 'edit': {
          const operation: EditorOperation = {
            type: message.operation.type,
            position: message.operation.position,
            length: message.operation.length,
            text: message.operation.text,
            userId,
            sessionId,
          };

          applyOperation(session, operation);

          broadcastToSession(sessionId, {
            type: 'edit',
            operation,
            userId,
          }, userId);
          break;
        }

        case 'cursor': {
          broadcastToSession(sessionId, {
            type: 'cursor',
            userId,
            position: message.position,
            selection: message.selection,
          }, userId);
          break;
        }

        case 'save': {
          session.code = message.code;
          session.lastModified = new Date();
          broadcastToSession(sessionId, {
            type: 'saved',
            userId,
            lastModified: session.lastModified,
          }, userId);
          break;
        }

        case 'ping': {
          ws.send(JSON.stringify({ type: 'pong' }));
          break;
        }
      }
    } catch {
      ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
    }
  });

  ws.on('close', () => {
    session.clients.delete(userId);
    broadcastToSession(sessionId, {
      type: 'user-left',
      userId,
      clientCount: session.clients.size,
    });

    if (session.clients.size === 0) {
      sessions.delete(sessionId);
    }
  });

  ws.on('error', () => {
    session.clients.delete(userId);
  });
});

function broadcastToSession(sessionId: string, message: unknown, excludeUserId?: string) {
  const session = sessions.get(sessionId);
  if (!session) return;

  const data = JSON.stringify(message);
  session.clients.forEach((client, userId) => {
    if (client.readyState === WebSocket.OPEN && userId !== excludeUserId) {
      client.send(data);
    }
  });
}

function applyOperation(session: EditorSession, operation: EditorOperation) {
  const code = session.code;

  switch (operation.type) {
    case 'insert': {
      if (operation.text !== undefined) {
        session.code = code.slice(0, operation.position) + operation.text + code.slice(operation.position);
      }
      break;
    }
    case 'delete': {
      if (operation.length !== undefined) {
        session.code = code.slice(0, operation.position) + code.slice(operation.position + operation.length);
      }
      break;
    }
    case 'replace': {
      if (operation.length !== undefined && operation.text !== undefined) {
        session.code = code.slice(0, operation.position) + operation.text + code.slice(operation.position + operation.length);
      }
      break;
    }
  }

  session.lastModified = new Date();
}

server.listen(PORT, HOST, () => {
  console.log(`NodeNest Collaborative Editor running at http://${HOST}:${PORT}`);
  console.log(`WebSocket server ready for real-time collaboration`);
});
