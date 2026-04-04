const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Import services
const serialService = require('./services/serialService');
const compileService = require('./services/compileService');
const uploadService = require('./services/uploadService');

// Configuration
const PORT = process.env.PORT || 3000;
const ARDUINO_CLI = process.env.ARDUINO_CLI_PATH || 'arduino-cli';
const TEMP_DIR = process.env.TEMP_DIR || './temp';

// Create temp directory if not exists
if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

// Create Express app
const app = express();
app.use(express.json());

// Serve static files (frontend)
app.use(express.static(__dirname));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ════════════════════════════════════════════════════════
//  WebSocket Server
// ════════════════════════════════════════════════════════

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// Store WebSocket connection for backend callbacks
let currentWS = null;

// WebSocket message broadcaster
function broadcastWS(msg) {
  if (currentWS && currentWS.readyState === 1) { // 1 = OPEN
    currentWS.send(JSON.stringify(msg));
  }
}

// Set WebSocket callbacks for all services
serialService.setWSCallback(broadcastWS);
compileService.setWSCallback(broadcastWS);
uploadService.setWSCallback(broadcastWS);

wss.on('connection', (ws) => {
  console.log(`[WS] Client connected - ${new Date().toLocaleTimeString()}`);
  currentWS = ws;

  ws.on('message', async (message) => {
    try {
      const msg = JSON.parse(message);
      console.log(`[WS RX] ${msg.type}`, msg.port || msg.board || '');

      switch (msg.type) {
        // List available serial ports
        case 'list_ports': {
          try {
            const { SerialPort } = require('serialport');
            const ports = await SerialPort.list();
            ws.send(JSON.stringify({
              type: 'ports',
              data: ports.map(p => ({
                path: p.path,
                manufacturer: p.manufacturer || 'Unknown'
              }))
            }));
          } catch (err) {
            console.error('[List Ports Error]', err.message);
            ws.send(JSON.stringify({
              type: 'ports',
              data: []
            }));
          }
          break;
        }

        // Connect to Arduino
        case 'connect': {
          const port = msg.port || 'COM3';
          const baud = msg.baud || 9600;
          
          const success = await serialService.openPort(port, baud);
          if (!success) {
            ws.send(JSON.stringify({
              type: 'disconnected',
              data: 'Failed to open serial port'
            }));
          }
          break;
        }

        // Disconnect from Arduino
        case 'disconnect': {
          await serialService.closePort();
          ws.send(JSON.stringify({
            type: 'disconnected',
            data: 'Disconnected by user'
          }));
          break;
        }

        // Compile Arduino code
        case 'compile': {
          const code = msg.code || '';
          const board = msg.board || 'arduino:avr:uno';
          
          console.log(`[Compile] Board: ${board}, Code length: ${code.length}`);
          
          try {
            await compileService.compile(code, board, ARDUINO_CLI, TEMP_DIR);
          } catch (err) {
            console.error('[Compile Error]', err);
          }
          break;
        }

        // Upload to Arduino
        case 'upload': {
          const port = msg.port || 'COM3';
          const board = msg.board || 'arduino:avr:uno';
          
          console.log(`[Upload] Port: ${port}, Board: ${board}`);
          
          try {
            await uploadService.upload(port, board, TEMP_DIR, ARDUINO_CLI, serialService);
          } catch (err) {
            console.error('[Upload Error]', err);
          }
          break;
        }

        // Send data to serial port
        case 'serial_tx': {
          const data = msg.data || '';
          
          try {
            await serialService.writeData(data);
          } catch (err) {
            console.error('[Serial TX Error]', err.message);
            ws.send(JSON.stringify({
              type: 'serial_rx',
              data: `Error: ${err.message}`
            }));
          }
          break;
        }

        default:
          console.log(`[WS] Unknown message type: ${msg.type}`);
      }
    } catch (err) {
      console.error('[WS Parse Error]', err.message);
      ws.send(JSON.stringify({
        type: 'error',
        data: err.message
      }));
    }
  });

  ws.on('error', (err) => {
    console.error('[WS Error]', err.message);
  });

  ws.on('close', async () => {
    console.log('[WS] Client disconnected');
    await serialService.closePort();
    currentWS = null;
  });
});

// Start Server
server.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════╗
║         🤖 RoboIDE Backend Server Started           ║
╠════════════════════════════════════════════════════╣
║  HTTP: http://localhost:${PORT}                      
║  WS:   ws://localhost:${PORT}                       
║  Temp: ${TEMP_DIR}                    
║  CLI:  ${ARDUINO_CLI}                     
╚════════════════════════════════════════════════════╝
  `);
  console.log('✓ Waiting for frontend connection...');
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n[Server] Shutting down gracefully...');
  await serialService.closePort();
  server.close(() => {
    console.log('[Server] Closed');
    process.exit(0);
  });
});
