import React, { useState, useEffect, useRef } from 'react';
import { useSimulationStore, TelemetryData } from './store/simulationStore';

// Components we created
import LiveTelemetryDashboard from './components/LiveTelemetryDashboard';
import SensorFusionViz from './components/SensorFusionViz';

import './App.css';

interface PhysicsWorkerType extends Worker {
  intervalId?: number;
}

export default function App() {
  const store = useSimulationStore();
  const workerRef = useRef<PhysicsWorkerType | null>(null);
  const [code, setCode] = useState(store.code);
  const [isConnected, setIsConnected] = useState(false);
  const [failureOptions] = useState([
    'ESC_FAILURE',
    'GPS_DENIAL',
    'GIMBAL_LOCK',
    'BATTERY_CRITICAL',
    'WIND_GUST'
  ]);

  // Initialize physics worker
  useEffect(() => {
    // Create worker from inline code
    const workerCode = `
      ${physicsWorkerCode}
    `;
    
    const blob = new Blob([workerCode], { type: 'application/javascript' });
    const workerUrl = URL.createObjectURL(blob);
    
    workerRef.current = new Worker(workerUrl);
    setIsConnected(true);

    // Initialize worker
    workerRef.current.postMessage({
      type: 'INIT',
      payload: {
        config: {
          gravity: -9.81,
          windX: 0,
          windY: 0,
          airDensity: 1.225
        },
        droneParams: {
          mass: 2.7,
          motorCount: 4,
          thrustPerMotor: 15,
          rpmToThrust: 0.01,
          timeConstant: 0.02
        }
      }
    });

    // Handle worker messages
    workerRef.current.onmessage = (event) => {
      const { type, payload } = event.data;
      if (type === 'TELEMETRY') {
        const telemetry: TelemetryData = {
          timestamp: event.timestamp || Date.now(),
          roll: payload.euler[0],
          pitch: payload.euler[1],
          yaw: payload.euler[2],
          altitude: -payload.position[2], // Negate Z (up is positive)
          velocity: {
            x: payload.velocity[0],
            y: payload.velocity[1],
            z: payload.velocity[2]
          },
          motorPower: payload.motorPower,
          failSafes: payload.failSafes,
          batteryVoltage: payload.batteryVoltage,
          batteryPercent: payload.batteryPercent,
          imuAccel: {
            x: payload.imuAccel[0],
            y: payload.imuAccel[1],
            z: payload.imuAccel[2]
          }
        };
        store.setTelemetry(telemetry);
      }
    };

    workerRef.current.onerror = (error) => {
      console.error('Worker error:', error);
      setIsConnected(false);
    };

    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
        URL.revokeObjectURL(workerUrl);
      }
    };
  }, []);

  const handleStartStop = () => {
    if (!workerRef.current || !isConnected) return;

    if (store.isRunning) {
      // Stop simulation
      workerRef.current.postMessage({ type: 'STOP' });
      store.setRunning(false);
    } else {
      // Start simulation
      workerRef.current.postMessage({ type: 'START' });
      store.setRunning(true);
    }
  };

  const handleCodeChange = (newCode: string) => {
    setCode(newCode);
    store.setCode(newCode, 'python');
    
    if (workerRef.current && store.isRunning) {
      workerRef.current.postMessage({
        type: 'UPDATE_CODE',
        payload: { code: newCode }
      });
    }
  };

  const handleInjectFailure = (failureType: string) => {
    if (!workerRef.current) return;
    
    workerRef.current.postMessage({
      type: 'INJECT_FAILURE',
      payload: { failureType }
    });
    store.injectFailure(failureType);
  };

  const handleReset = () => {
    store.reset();
    setCode('robot.motor_power([0, 0, 0, 0])');
    if (workerRef.current) {
      workerRef.current.postMessage({ type: 'STOP' });
    }
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>🤖 Professional Robotics IDE</h1>
        <div className="connection-status">
          {isConnected ? (
            <span className="status-connected">✓ Connected</span>
          ) : (
            <span className="status-disconnected">✗ Disconnected</span>
          )}
        </div>
      </header>

      <div className="app-layout">
        {/* Left Panel: Code Editor */}
        <div className="editor-panel">
          <div className="panel-header">
            <h2>Code Editor</h2>
            <div className="language-badge">Python</div>
          </div>
          <textarea
            className="code-editor"
            value={code}
            onChange={(e) => handleCodeChange(e.target.value)}
            placeholder="Enter robot control code here..."
          />
          <div className="editor-controls">
            <button 
              className={`btn ${store.isRunning ? 'btn-danger' : 'btn-success'}`}
              onClick={handleStartStop}
            >
              {store.isRunning ? '⏹ Stop' : '▶ Start'}
            </button>
            <button className="btn btn-secondary" onClick={handleReset}>
              🔄 Reset
            </button>
          </div>
        </div>

        {/* Center Panel: Telemetry & Visualization */}
        <div className="visualization-panel">
          <div className="panel-header">
            <h2>Live Telemetry & Sensor Fusion</h2>
          </div>

          {/* Telemetry Dashboard */}
          {store.telemetry && (
            <div className="telemetry-section">
              <LiveTelemetryDashboard telemetry={store.telemetry} />
            </div>
          )}

          {/* 3D Sensor Visualization */}
          <div className="sensor-viz-section">
            <SensorFusionViz telemetry={store.telemetry} />
          </div>
        </div>

        {/* Right Panel: Controls & Status */}
        <div className="control-panel">
          <div className="panel-header">
            <h2>Simulation Control</h2>
          </div>

          {/* Status Display */}
          <div className="status-box">
            <div className="status-item">
              <label>Simulation:</label>
              <span className={`value ${store.isRunning ? 'running' : 'stopped'}`}>
                {store.isRunning ? '▶ RUNNING' : '⏸ STOPPED'}
              </span>
            </div>
            {store.telemetry && (
              <>
                <div className="status-item">
                  <label>Altitude:</label>
                  <span className="value">{store.telemetry.altitude.toFixed(2)} m</span>
                </div>
                <div className="status-item">
                  <label>Battery:</label>
                  <span className="value">{store.telemetry.batteryPercent.toFixed(1)}%</span>
                </div>
                <div className="status-item">
                  <label>Roll/Pitch:</label>
                  <span className="value">
                    {store.telemetry.roll.toFixed(1)}° / {store.telemetry.pitch.toFixed(1)}°
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Failure Injection */}
          <div className="failure-injection">
            <h3>Inject Failure</h3>
            <select 
              className="failure-select"
              onChange={(e) => {
                if (e.target.value) {
                  handleInjectFailure(e.target.value);
                  e.target.value = '';
                }
              }}
            >
              <option value="">Select failure mode...</option>
              {failureOptions.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>

          {/* Fail-Safe Status */}
          {store.telemetry && Object.keys(store.telemetry.failSafes).length > 0 && (
            <div className="failsafe-status">
              <h3>Fail-Safe Events</h3>
              {Object.entries(store.telemetry.failSafes).map(([key, active]) => (
                <div key={key} className={`failsafe-item ${active ? 'active' : ''}`}>
                  {key}: {active ? '⚠️ ACTIVE' : '✓ OK'}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Inline worker code as string to avoid bundler issues
const physicsWorkerCode = `
// Physics WebWorker implementation
let physicsState = {
  position: [0, 0, 0],
  velocity: [0, 0, 0],
  euler: [0, 0, 0],
  motorPower: [0, 0, 0, 0],
  motorThrust: [0, 0, 0, 0],
  battery: { voltage: 14.8, capacity: 5000, discharged: 0 },
  imu: { accel: [0, -9.81, 0], gyro: [0, 0, 0] },
  failSafes: {}
};

let config = {
  gravity: -9.81,
  windX: 0,
  windY: 0,
  windZ: 0,
  airDensity: 1.225
};

let failureMode = null;
let droneParams = {
  mass: 2.7,
  motorCount: 4,
  thrustPerMotor: 15,
  rpmToThrust: 0.01,
  timeConstant: 0.02
};

function updateMotorThrust(dt) {
  for (let i = 0; i < 4; i++) {
    const target = physicsState.motorPower[i] * droneParams.thrustPerMotor;
    const alpha = 1 - Math.exp(-dt / droneParams.timeConstant);
    physicsState.motorThrust[i] = physicsState.motorThrust[i] * (1 - alpha) + target * alpha;
  }
}

function computeAttitude(dt) {
  const totalThrust = physicsState.motorThrust.reduce((a, b) => a + b, 0);
  const verticalAccel = (totalThrust / droneParams.mass) + config.gravity;
  
  physicsState.velocity[2] += verticalAccel * dt;
  physicsState.position[0] += physicsState.velocity[0] * dt;
  physicsState.position[1] += physicsState.velocity[1] * dt;
  physicsState.position[2] += physicsState.velocity[2] * dt;

  if (physicsState.position[2] < 0) {
    physicsState.position[2] = 0;
    physicsState.velocity[2] = 0;
  }
}

function simulateIMU() {
  const accelNoise = () => (Math.random() + Math.random() - 1) * 0.05;
  physicsState.imu.accel = [
    physicsState.velocity[0] * 0.1 + accelNoise(),
    -9.81 + accelNoise(),
    physicsState.velocity[2] * 0.1 + accelNoise()
  ];
  
  physicsState.imu.gyro = [
    (Math.random() - 0.5) * 0.1,
    (Math.random() - 0.5) * 0.1,
    (Math.random() - 0.5) * 0.1
  ];
}

function simulateBattery(dt) {
  const current = (physicsState.motorThrust.reduce((a, b) => a + b, 0) / 40) * 10;
  const discharge = (current * dt) / 3600;
  physicsState.battery.discharged += discharge;
  
  const voltageMin = 12.0;
  const voltageFull = 16.8;
  physicsState.battery.voltage = voltageMin + 
    (voltageFull - voltageMin) * 
    (1 - physicsState.battery.discharged / physicsState.battery.capacity);
}

function applyEnvironmentalForces(dt) {
  const windForce = 0.47 * config.airDensity * 0.5;
  physicsState.velocity[0] += (config.windX - physicsState.velocity[0]) * windForce * dt;
  physicsState.velocity[1] += (config.windY - physicsState.velocity[1]) * windForce * dt;
}

function handleFailureMode() {
  if (!failureMode) return;
  switch (failureMode) {
    case 'ESC_FAILURE':
      physicsState.motorThrust[0] = 0;
      physicsState.failSafes['escFailure'] = true;
      break;
    case 'GPS_DENIAL':
      physicsState.failSafes['gpsDenial'] = true;
      break;
    case 'GIMBAL_LOCK':
      physicsState.failSafes['gimbalLock'] = true;
      break;
    case 'BATTERY_CRITICAL':
      physicsState.battery.voltage = 12.5;
      physicsState.failSafes['batteryCritical'] = true;
      break;
    case 'WIND_GUST':
      config.windX = 5.0;
      physicsState.failSafes['windGust'] = true;
      break;
  }
}

self.onmessage = (event) => {
  const { type, payload } = event.data;
  switch (type) {
    case 'INIT':
      config = { ...config, ...payload.config };
      droneParams = { ...droneParams, ...payload.droneParams };
      break;
    case 'UPDATE_CODE':
      const motorMatch = payload.code.match(/robot\\.motor_power\\s*\\(\\s*\\[([\\d.,\\s]+)\\]\\s*\\)/);
      if (motorMatch) {
        const powers = motorMatch[1].split(',').map(p => Math.max(0, Math.min(100, parseFloat(p.trim()))) / 100);
        physicsState.motorPower = powers;
      }
      break;
    case 'SET_ENVIRONMENT':
      config = { ...config, ...payload.environment };
      break;
    case 'INJECT_FAILURE':
      failureMode = payload.failureType;
      handleFailureMode();
      break;
    case 'START':
      startPhysicsLoop();
      break;
    case 'STOP':
      physicsState.motorPower = [0, 0, 0, 0];
      break;
  }
};

let loopRunning = false;

function startPhysicsLoop() {
  if (loopRunning) return;
  loopRunning = true;

  const dt = 1 / 60;
  let lastTime = Date.now();

  const loop = () => {
    const now = Date.now();
    const actualDt = (now - lastTime) / 1000;
    lastTime = now;

    updateMotorThrust(actualDt);
    computeAttitude(actualDt);
    applyEnvironmentalForces(actualDt);
    simulateIMU();
    simulateBattery(actualDt);
    handleFailureMode();

    self.postMessage({
      type: 'TELEMETRY',
      timestamp: now,
      payload: {
        position: physicsState.position,
        velocity: physicsState.velocity,
        euler: physicsState.euler,
        motorPower: physicsState.motorPower,
        motorThrust: physicsState.motorThrust,
        imuAccel: physicsState.imu.accel,
        imuGyro: physicsState.imu.gyro,
        batteryVoltage: physicsState.battery.voltage,
        batteryPercent: Math.max(0, Math.min(100, 
          (1 - physicsState.battery.discharged / physicsState.battery.capacity) * 100
        )),
        failSafes: physicsState.failSafes
      }
    });

    setTimeout(loop, dt * 1000);
  };

  loop();
}
`;
