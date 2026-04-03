// ============================================================================
// PHYSICS ENGINE + VIRTUAL FAIL-SAFE SIMULATION
// ============================================================================
// Simulates gimbal lock, ESC failures, GPS denial, etc.

import * as CANNON from 'cannon-es';

class DronePhysicsEngine {
  constructor(gravity = -9.81) {
    this.world = new CANNON.World();
    this.world.gravity.set(0, gravity, 0);
    this.world.defaultContactMaterial.friction = 0.4;

    // Drone rigid body
    this.droneBody = new CANNON.Body({
      mass: 1.0, // kg
      shape: new CANNON.Box(new CANNON.Vec3(0.15, 0.05, 0.15))
    });
    this.droneBody.position.set(0, 1, 0);
    this.world.addBody(this.droneBody);

    // Drone state
    this.droneState = {
      roll: 0,
      pitch: 0,
      yaw: 0,
      altitude: 1.0,
      velocityX: 0,
      velocityY: 0,
      velocityZ: 0,
      motorOffsets: [1, 1, 1, 1], // Motor power % (0-1)
      sensorReadings: {}
    };

    // Fail-safe conditions
    this.failSafes = {
      gimbalLockTriggered: false,
      escFailureMotors: [], // Array of failed motor indices
      gpsDenieduated: false,
      compassError: 30, // degrees
      sensorTimeout: false,
      batteryDepleted: false
    };

    // Environment parameters
    this.environment = {
      windX: 0,
      windY: 0,
      windZ: 0,
      airDensity: 1.225, // kg/m³
      gravity: gravity,
      surfaceFriction: 0.4
    };

    this.time = 0;
  }

  // ========================================================================
  // 1. MOTOR DYNAMICS & CONTROL MIXING
  // ========================================================================
  setMotorPower(motorIndices, powerPercent) {
    /**
     * motorIndices: [0, 1, 2, 3] for quad
     * powerPercent: normalized 0-1
     */
    motorIndices.forEach(i => {
      if (i < 4) {
        this.droneState.motorOffsets[i] = Math.max(0, Math.min(1, powerPercent[i]));
      }
    });
  }

  computeThrustForce() {
    /**
     * Calculate total thrust from motors
     * Account for:
     * - Motor response lag (~20-50ms)
     * - ESC failure (stuck at 0 or max)
     * - Wind resistance
     */
    const thrustCoeff = 0.5; // N per motor at 100%
    const motorLag = 0.02; // 20ms response time

    let totalThrust = 0;

    for (let i = 0; i < 4; i++) {
      let thrustPerMotor = this.droneState.motorOffsets[i] * thrustCoeff;

      // Simulate ESC failure
      if (this.failSafes.escFailureMotors.includes(i)) {
        thrustPerMotor = 0; // Motor dead
      }

      totalThrust += thrustPerMotor;
    }

    // Apply motor lag (exponential smoothing)
    this.droneState.lastThrust = this.droneState.lastThrust || totalThrust;
    this.droneState.lastThrust = 
      this.droneState.lastThrust * (1 - motorLag) + totalThrust * motorLag;

    return this.droneState.lastThrust;
  }

  // ========================================================================
  // 2. GIMBAL LOCK DETECTION & HANDLING
  // ========================================================================
  checkGimbalLock() {
    /**
     * Gimbal Lock occurs when pitch is ±90°
     * In this state, roll and yaw become indistinguishable
     */
    const pitch = this.droneState.pitch;
    const pitchThreshold = 89; // degrees

    if (Math.abs(pitch) > pitchThreshold) {
      this.failSafes.gimbalLockTriggered = true;
      
      // Return null yaw to indicate singularity
      return {
        gimbalLocked: true,
        affectedAxes: ['yaw'],
        recoveryAction: 'PITCH_LEVEL_RECOVERY'
      };
    }

    this.failSafes.gimbalLockTriggered = false;
    return { gimbalLocked: false };
  }

  // ========================================================================
  // 3. IMU SENSOR SIMULATION WITH NOISE
  // ========================================================================
  simulateIMU() {
    /**
     * Returns: {accelX, accelY, accelZ, gyroX, gyroY, gyroZ}
     * Includes gaussian noise and bias drift
     */
    const gaussianNoise = (mean = 0, stdDev = 1) => {
      let u1, u2;
      do {
        u1 = Math.random();
        u2 = Math.random();
      } while (u1 <= 1e-16);
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2) * stdDev + mean;
    };

    // Accelerometer (gravity + drone motion)
    const accelX = this.droneState.velocityX + gaussianNoise(0, 0.05);
    const accelY = this.environment.gravity + gaussianNoise(0, 0.05);
    const accelZ = this.droneState.velocityZ + gaussianNoise(0, 0.05);

    // Gyroscope (angular rates)
    const gyroX = gaussianNoise(0, 0.02);
    const gyroY = gaussianNoise(0, 0.02);
    const gyroZ = gaussianNoise(0, 0.02);

    return { accelX, accelY, accelZ, gyroX, gyroY, gyroZ };
  }

  // ========================================================================
  // 4. GPS SENSOR SIMULATION WITH DENIAL/GLITCH
  // ========================================================================
  simulateGPS(truePosition) {
    /**
     * Returns: {lat, lon, alt} or null if denied
     * Can simulate:
     * - Multipath errors (±5m)
     * - GPS denial (returns null)
     * - Spoofing (gradual drift)
     */
    if (this.failSafes.gpsDenied) {
      return null; // GPS not available
    }

    // Simulate multipath error (±5m)
    const multipath = {
      lat: (Math.random() - 0.5) * 0.00005, // ±5m
      lon: (Math.random() - 0.5) * 0.00005,
      alt: (Math.random() - 0.5) * 5
    };

    return {
      lat: truePosition.lat + multipath.lat,
      lon: truePosition.lon + multipath.lon,
      alt: truePosition.alt + multipath.alt
    };
  }

  // ========================================================================
  // 5. COMPASS (MAGNETOMETER) SIMULATION
  // ========================================================================
  simulateCompass(trueHeading) {
    /**
     * Includes declination error + hard/soft iron bias
     */
    const declination = this.failSafes.compassError; // degrees
    const noisyHeading = trueHeading + declination + gaussianNoise(0, 2);
    return (noisyHeading + 360) % 360; // Normalize to 0-360
  }

  // ========================================================================
  // 6. BATTERY SIMULATION WITH VOLTAGE SAG
  // ========================================================================
  simulateBattery(loadCurrent) {
    /**
     * Battery: 4S LiPo (16.8V nominal, 3V cutoff)
     * Returns: {voltage, current, remaining%, timeToDeplete}
     */
    const cellVoltage = 4.2; // Per cell
    const cellCount = 4;
    const nominalVoltage = cellVoltage * cellCount;
    
    const internalResistance = 0.1; // Ohms
    const voltageSag = loadCurrent * internalResistance;
    
    const capacity = 5000; // mAh
    let currentRemaining = Math.max(0, capacity - (this.time * loadCurrent / 3600));

    return {
      voltage: nominalVoltage - voltageSag,
      current: loadCurrent,
      remainingPercent: (currentRemaining / capacity) * 100,
      timeToDepleteSec: currentRemaining / (loadCurrent * 60)
    };
  }

  // ========================================================================
  // 7. ENVIRONMENTAL FORCES (Wind, Air Density)
  // ========================================================================
  applyEnvironmentalForces() {
    /**
     * Wind drag: F_drag = 0.5 * ρ * v² * Cd * A
     * ρ = air density
     * v = wind vector
     * Cd = drag coefficient
     * A = frontal area
     */
    const dragCoeff = 0.5; // N·s²/m²
    const frontalArea = 0.1; // m²

    const windDrag = new CANNON.Vec3(
      this.environment.windX * dragCoeff * frontalArea,
      this.environment.windY * dragCoeff * frontalArea,
      this.environment.windZ * dragCoeff * frontalArea
    );

    this.droneBody.applyForce(windDrag, this.droneBody.position);
  }

  // ========================================================================
  // 8. MAIN PHYSICS UPDATE LOOP (60Hz)
  // ========================================================================
  update(dt = 0.0167) {
    /**
     * Full physics step:
     * 1. Apply motor thrust
     * 2. Apply environmental forces
     * 3. Step physics world
     * 4. Update sensor readings
     * 5. Check fail-safes
     */

    // 1. Compute thrust
    const thrust = this.computeThrustForce();
    const thrustForce = new CANNON.Vec3(0, thrust, 0);
    this.droneBody.applyForce(thrustForce, this.droneBody.position);

    // 2. Environmental forces
    this.applyEnvironmentalForces();

    // 3. Physics step
    this.world.step(1 / 60, dt, 3);

    // 4. Update drone state from rigid body
    this.droneState.altitude = this.droneBody.position.y;
    this.droneState.velocityY = this.droneBody.velocity.y;
    this.droneState.velocityX = this.droneBody.velocity.x;
    this.droneState.velocityZ = this.droneBody.velocity.z;

    // Extract Euler angles from quaternion
    const euler = eulerFromQuaternion(this.droneBody.quaternion);
    this.droneState.roll = euler.x;
    this.droneState.pitch = euler.y;
    this.droneState.yaw = euler.z;

    // 5. Update sensors
    this.droneState.sensorReadings = {
      imu: this.simulateIMU(),
      compass: this.simulateCompass(this.droneState.yaw),
      battery: this.simulateBattery(Math.abs(thrust) * 10),
      gimbalLock: this.checkGimbalLock()
    };

    // 6. Check fail-safes
    if (this.droneState.sensorReadings.battery.remainingPercent <= 5) {
      this.failSafes.batteryDepleted = true;
    }

    this.time += dt;
  }

  // ========================================================================
  // 9. FAIL-SAFE INJECTION (for testing)
  // ========================================================================
  injectFailure(failureType) {
    switch (failureType) {
      case 'ESC_FAILURE':
        this.failSafes.escFailureMotors.push(Math.floor(Math.random() * 4));
        console.warn('ESC Failure on motor', this.failSafes.escFailureMotors[0]);
        break;

      case 'GPS_DENIAL':
        this.failSafes.gpsDenied = true;
        console.warn('GPS signal lost');
        break;

      case 'COMPASS_INTERFERENCE':
        this.failSafes.compassError = 45; // degrees
        console.warn('Compass accuracy reduced');
        break;

      case 'WIND_GUST':
        this.environment.windX = 5;
        this.environment.windY = 2;
        console.warn('Wind gust applied');
        break;

      case 'SENSOR_TIMEOUT':
        this.failSafes.sensorTimeout = true;
        console.warn('Sensor timeout - stale data');
        break;
    }
  }

  // ========================================================================
  // 10. RECOVERY PROCEDURES
  // ========================================================================
  recoverFromFailure(recoveryType) {
    switch (recoveryType) {
      case 'LEVEL_RECOVERY':
        // Bring pitch/roll to 0
        this.droneState.roll *= 0.95;
        this.droneState.pitch *= 0.95;
        break;

      case 'RTH': // Return to Home
        const homePos = { x: 0, y: 0, z: 0 };
        const direction = {
          x: homePos.x - this.droneBody.position.x,
          y: homePos.y - this.droneBody.position.y,
          z: homePos.z - this.droneBody.position.z
        };
        console.log('RTH vector:', direction);
        break;

      case 'EMERGENCY_LAND':
        this.droneState.motorOffsets = [0, 0, 0, 0];
        console.log('Emergency landing initiated');
        break;

      case 'RESTART_SENSORS':
        this.failSafes.sensorTimeout = false;
        this.failSafes.gpsDenied = false;
        this.failSafes.escFailureMotors = [];
        console.log('Sensors restarted');
        break;
    }
  }
}

// ============================================================================
// HELPER FUNCTION: Quaternion to Euler Angles
// ============================================================================
function eulerFromQuaternion(q) {
  const roll = Math.atan2(
    2 * (q.w * q.x + q.y * q.z),
    1 - 2 * (q.x * q.x + q.y * q.y)
  );
  const pitch = Math.asin(2 * (q.w * q.y - q.z * q.x));
  const yaw = Math.atan2(
    2 * (q.w * q.z + q.x * q.y),
    1 - 2 * (q.y * q.y + q.z * q.z)
  );

  return {
    x: (roll * 180) / Math.PI,
    y: (pitch * 180) / Math.PI,
    z: (yaw * 180) / Math.PI
  };
}

export { DronePhysicsEngine };
