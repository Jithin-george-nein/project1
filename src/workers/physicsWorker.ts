// Physics WebWorker - runs on separate thread at 60Hz
// Receives code updates, simulates physics, sends telemetry

let physicsState = {
  position: [0, 0, 0],
  velocity: [0, 0, 0],
  euler: [0, 0, 0], // roll, pitch, yaw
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
  mass: 2.7, // kg
  motorCount: 4,
  thrustPerMotor: 15, // N per motor
  rpmToThrust: 0.01, // Conversion factor
  timeConstant: 0.02, // 20ms motor lag
};

function updateMotorThrust(dt) {
  // Exponential smoothing for motor lag (ESC response time)
  for (let i = 0; i < 4; i++) {
    const target = physicsState.motorPower[i] * droneParams.thrustPerMotor;
    const alpha = 1 - Math.exp(-dt / droneParams.timeConstant);
    physicsState.motorThrust[i] = physicsState.motorThrust[i] * (1 - alpha) + target * alpha;
  }
}

function computeAttitude(dt) {
  // Simple attitude dynamics (should use proper quaternion math for production)
  const totalThrust = physicsState.motorThrust.reduce((a, b) => a + b, 0);
  
  // Vertical acceleration
  const verticalAccel = (totalThrust / droneParams.mass) + config.gravity;
  physicsState.velocity[2] += verticalAccel * dt;
  
  // Position update
  physicsState.position[0] += physicsState.velocity[0] * dt;
  physicsState.position[1] += physicsState.velocity[1] * dt;
  physicsState.position[2] += physicsState.velocity[2] * dt;

  // Altitude floor (ground collision)
  if (physicsState.position[2] < 0) {
    physicsState.position[2] = 0;
    physicsState.velocity[2] = 0;
  }
}

function simulateIMU() {
  // Gaussian noise on accelerometer
  const accelNoise = () => (Math.random() + Math.random() - 1) * 0.05;
  physicsState.imu.accel = [
    physicsState.velocity[0] * 0.1 + accelNoise(),
    -9.81 + accelNoise(),
    physicsState.velocity[2] * 0.1 + accelNoise()
  ];
  
  // Gyro (angular velocity - simplified)
  physicsState.imu.gyro = [
    (Math.random() - 0.5) * 0.1,
    (Math.random() - 0.5) * 0.1,
    (Math.random() - 0.5) * 0.1
  ];
}

function simulateBattery(dt) {
  // 4S LiPo voltage curve
  const current = (physicsState.motorThrust.reduce((a, b) => a + b, 0) / 40) * 10; // Rough current estimate
  const discharge = (current * dt) / 3600; // Ah
  
  physicsState.battery.discharged += discharge;
  
  // Voltage sag model: V = V_empty + (V_full - V_empty) * (capacity - discharged) / capacity
  const voltageMin = 12.0; // 3.0V per cell
  const voltageFull = 16.8; // 4.2V per cell
  physicsState.battery.voltage = voltageMin + 
    (voltageFull - voltageMin) * 
    (1 - physicsState.battery.discharged / physicsState.battery.capacity);
}

function checkGimbalLock() {
  const pitch = physicsState.euler[1];
  if (Math.abs(pitch) > 89 * Math.PI / 180) {
    return true;
  }
  return false;
}

function applyEnvironmentalForces(dt) {
  // Wind drag (simple model)
  const windForce = 0.47 * config.airDensity * 0.5; // Cd * 0.5 * rho * A
  physicsState.velocity[0] += (config.windX - physicsState.velocity[0]) * windForce * dt;
  physicsState.velocity[1] += (config.windY - physicsState.velocity[1]) * windForce * dt;
}

function handleFailureMode() {
  if (!failureMode) return;

  switch (failureMode) {
    case 'ESC_FAILURE':
      // Disable motor 0
      physicsState.motorThrust[0] = 0;
      physicsState.failSafes['escFailure'] = true;
      break;
    case 'GPS_DENIAL':
      physicsState.failSafes['gpsDenial'] = true;
      break;
    case 'GIMBAL_LOCK':
      if (checkGimbalLock()) {
        physicsState.failSafes['gimbalLock'] = true;
      }
      break;
    case 'BATTERY_CRITICAL':
      physicsState.battery.voltage = 12.5;
      physicsState.failSafes['batteryCritical'] = true;
      break;
    case 'WIND_GUST':
      config.windX = 5.0;
      physicsState.failSafes['windGust'] = true;
      setTimeout(() => {
        config.windX = 0;
        failureMode = null;
      }, 3000);
      break;
  }
}

self.onmessage = (event) => {
  const { type, payload } = event.data;

  switch (type) {
    case 'INIT':
      config = { ...config, ...payload.config };
      droneParams = { ...droneParams, ...payload.droneParams };
      console.log('[PhysicsWorker] Initialized');
      break;

    case 'UPDATE_CODE':
      // Extract motor commands from code
      const motorMatch = payload.code.match(/robot\.motor_power\s*\(\s*\[([\d.,\s]+)\]\s*\)/);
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
      // Physics loop will naturally stop
      physicsState.motorPower = [0, 0, 0, 0];
      break;
  }
};

function startPhysicsLoop() {
  const dt = 1 / 60; // 60Hz physics loop
  let lastTime = Date.now();

  const loop = setInterval(() => {
    const now = Date.now();
    const actualDt = (now - lastTime) / 1000;
    lastTime = now;

    // Physics step
    updateMotorThrust(actualDt);
    computeAttitude(actualDt);
    applyEnvironmentalForces(actualDt);
    simulateIMU();
    simulateBattery(actualDt);
    handleFailureMode();

    // Send telemetry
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
  }, dt * 1000);

  // Return interval ID so we can clear it if needed
  self.intervalId = loop;
}
