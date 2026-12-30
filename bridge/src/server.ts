import { createServer } from 'node:http';
import { WebSocketServer, type WebSocket } from 'ws';
import { QuoteOrchestrator } from './orchestrator/quote-orchestrator.service.js';
import {
  AGENT_PROTOCOL_VERSION,
  type BridgeClientCommand,
  type BridgeServerMessage,
} from './protocol/bridge-messages.types.js';
import { loadAxaConfig, sanitizeUrlForLogs } from './security/config-loader.service.js';

const HOST = '127.0.0.1';
const PORT = Number(process.env.BRIDGE_PORT || 4173);

export function isAllowedLocalOrigin(origin: string | undefined): boolean {
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  } catch {
    return false;
  }
}

function sendJson(socket: WebSocket, message: BridgeServerMessage): void {
  if (socket.readyState === socket.OPEN) {
    socket.send(JSON.stringify(message));
  }
}

const axaConfig = loadAxaConfig();
const orchestrator = new QuoteOrchestrator({ axaConfig });

const server = createServer((req, res) => {
  if (req.url === '/health' && req.method === 'GET') {
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': 'http://localhost:5173',
    });
    res.end(
      JSON.stringify({
        ok: true,
        protocolVersion: AGENT_PROTOCOL_VERSION,
        workers: ['axa'],
        axaMode: axaConfig.mode,
        axaConfigured: axaConfig.isLocalConfigured,
      }),
    );
    return;
  }
  res.writeHead(404);
  res.end('Not found');
});

const wss = new WebSocketServer({ server });

wss.on('connection', (socket, req) => {
  const origin = req.headers.origin;
  if (!isAllowedLocalOrigin(origin)) {
    socket.close(1008, 'Origen no permitido. Solo conexiones locales.');
    return;
  }

  sendJson(socket, {
    type: 'bridge.hello',
    protocolVersion: AGENT_PROTOCOL_VERSION,
    workers: ['axa'],
    axaMode: axaConfig.mode,
    axaConfigured: axaConfig.isLocalConfigured,
  });

  const broadcast = (message: BridgeServerMessage) => {
    for (const client of wss.clients) {
      sendJson(client, message);
    }
  };

  socket.on('message', (raw) => {
    let command: BridgeClientCommand;
    try {
      command = JSON.parse(raw.toString('utf-8')) as BridgeClientCommand;
    } catch {
      sendJson(socket, { type: 'bridge.error', message: 'Comando JSON invalido.' });
      return;
    }

    if (command.type === 'bridge.ping') {
      sendJson(socket, { type: 'bridge.pong', timestamp: new Date().toISOString() });
      return;
    }

    if (command.type === 'quote.start') {
      void orchestrator.startQuote(command, broadcast);
      return;
    }

    if (command.type === 'quote.resume_human_gate') {
      const ok = orchestrator.resolveHumanGate(
        command.missionId,
        command.decision,
        command.feedback,
        broadcast,
      );
      if (!ok) {
        sendJson(socket, {
          type: 'bridge.error',
          missionId: command.missionId,
          message: 'No hay puerta Human-in-the-Loop pendiente para esta mision.',
        });
      }
      return;
    }

    if (command.type === 'quote.cancel') {
      orchestrator.cancelMission(command.missionId);
    }
  });
});

server.listen(PORT, HOST, () => {
  console.log(`[TheOffice Bridge] Activo en ws://${HOST}:${PORT}`);
  console.log(
    `[TheOffice Bridge] AXA portal: ${sanitizeUrlForLogs(axaConfig.portalUrl)} | modo: ${axaConfig.mode} | local: ${axaConfig.isLocalConfigured ? 'SI' : 'NO'}`,
  );
});

process.on('SIGINT', () => {
  orchestrator.shutdown();
  wss.close();
  server.close(() => process.exit(0));
});
