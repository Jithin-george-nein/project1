const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');

let serialPort = null;
let parser = null;
let wsCallback = null;

// Set WebSocket callback for sending messages
function setWSCallback(callback) {
  wsCallback = callback;
}

// Open serial port
async function openPort(portPath, baudRate = 9600) {
  try {
    if (serialPort) await closePort();
    
    serialPort = new SerialPort({
      path: portPath,
      baudRate: parseInt(baudRate) || 9600,
      autoOpen: true
    });

    parser = serialPort.pipe(new ReadlineParser({ delimiter: '\n' }));

    serialPort.on('open', () => {
      console.log(`[Serial] Opened ${portPath} @ ${baudRate} baud`);
      if (wsCallback) {
        wsCallback({
          type: 'connected',
          data: { port: portPath, baud: baudRate }
        });
      }
    });

    serialPort.on('error', (err) => {
      console.error('[Serial Error]', err.message);
      if (wsCallback) {
        wsCallback({
          type: 'disconnected',
          data: err.message
        });
      }
    });

    serialPort.on('close', () => {
      console.log('[Serial] Port closed');
      if (wsCallback) {
        wsCallback({
          type: 'disconnected',
          data: 'Port disconnected'
        });
      }
    });

    // Handle incoming data
    parser.on('data', (line) => {
      if (line.trim()) {
        console.log(`[RX] ${line}`);
        if (wsCallback) {
          wsCallback({
            type: 'serial_rx',
            data: line
          });
        }
      }
    });

    return true;
  } catch (err) {
    console.error('[Serial Open Failed]', err.message);
    if (wsCallback) {
      wsCallback({
        type: 'serial_rx',
        data: `Error: ${err.message}`
      });
    }
    return false;
  }
}

// Close serial port
async function closePort() {
  return new Promise((resolve) => {
    if (serialPort && serialPort.isOpen) {
      serialPort.close(() => {
        serialPort = null;
        parser = null;
        resolve(true);
      });
    } else {
      resolve(false);
    }
  });
}

// Write data to serial port
async function writeData(data) {
  return new Promise((resolve, reject) => {
    if (!serialPort || !serialPort.isOpen) {
      reject(new Error('Serial port not connected'));
      return;
    }

    serialPort.write(data, (err) => {
      if (err) {
        console.error('[Serial Write Error]', err.message);
        reject(err);
      } else {
        console.log(`[TX] ${data.trim()}`);
        if (wsCallback) {
          wsCallback({
            type: 'serial_tx',
            data: data.trim()
          });
        }
        resolve(true);
      }
    });
  });
}

// Check if port is open
function isPortOpen() {
  return serialPort && serialPort.isOpen;
}

module.exports = {
  openPort,
  closePort,
  writeData,
  isPortOpen,
  setWSCallback
};
