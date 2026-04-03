# Professional Robotics IDE - Project Structure Blueprint

```
robotics-ide/
│
├── public/
│   ├── index.html
│   ├── favicon.ico
│   └── manifest.json
│
├── src/
│   │
│   ├── components/
│   │   ├── Editor/
│   │   │   ├── MonacoEditorWrapper.tsx
│   │   │   ├── LanguageServerClient.ts
│   │   │   ├── BreakpointPanel.tsx
│   │   │   └── IntelliSenseProvider.ts
│   │   │
│   │   ├── Dashboard/
│   │   │   ├── TelemetryGauges/
│   │   │   │   ├── AttitudeIndicator.tsx
│   │   │   │   ├── Altimeter.tsx
│   │   │   │   ├── Compass.tsx
│   │   │   │   ├── BatteryStatus.tsx
│   │   │   │   └── VSI.tsx
│   │   │   │
│   │   │   ├── Charts/
│   │   │   │   ├── LivePlotter.tsx (60fps)
│   │   │   │   ├── FFTAnalyzer.tsx
│   │   │   │   └── CircularBuffer.ts
│   │   │   │
│   │   │   └── Overlay/
│   │   │       ├── SerialTerminal.tsx
│   │   │       ├── SystemStatus.tsx
│   │   │       └── AlertPanel.tsx
│   │   │
│   │   ├── Visualizer/
│   │   │   ├── SensorFusion3D.tsx
│   │   │   ├── LidarRenderer.ts
│   │   │   ├── OccupancyGridRenderer.ts
│   │   │   ├── IRConeRenderer.ts
│   │   │   └── ParticleEffects.ts
│   │   │
│   │   ├── Config/
│   │   │   ├── EnvironmentConfigurator.tsx
│   │   │   ├── WindVectorVisualizer.tsx
│   │   │   ├── FailSafeScenarioBuilder.tsx
│   │   │   └── SensorCalibration.tsx
│   │   │
│   │   └── Common/
│   │       ├── Header.tsx
│   │       ├── Sidebar.tsx
│   │       ├── BottomPanel.tsx
│   │       └── ContextMenu.tsx
│   │
│   ├── containers/
│   │   ├── MainWorkspace.tsx
│   │   ├── SimulatorViewport.tsx
│   │   └── ConsolePanel.tsx
│   │
│   ├── services/
│   │   │
│   │   ├── simulation/
│   │   │   ├── PhysicsEngine.ts (uses Cannon-es)
│   │   │   ├── SensorSimulator.ts
│   │   │   ├── FailSafeManager.ts
│   │   │   └── EnvironmentManager.ts
│   │   │
│   │   ├── communication/
│   │   │   ├── WebSocketBridge.ts
│   │   │   ├── MAVLinkParser.ts
│   │   │   ├── SerialPortManager.ts (WebSerial API)
│   │   │   └── DebuggerProtocol.ts
│   │   │
│   │   ├── code-execution/
│   │   │   ├── CodeExecutor.ts
│   │   │   ├── LanguageSemantics.ts
│   │   │   ├── SandboxWorker.ts
│   │   │   └── ProfilerService.ts
│   │   │
│   │   ├── storage/
│   │   │   ├── ProjectManager.ts
│   │   │   ├── LocalStorageAdapter.ts
│   │   │   ├── IndexedDBAdapter.ts
│   │   │   └── CloudSync.ts (optional)
│   │   │
│   │   └── telemetry/
│   │       ├── TelemetryBuffer.ts
│   │       ├── DataRecorder.ts
│   │       ├── ExportManager.ts (CSV, h264)
│   │       └── ReplayEngine.ts
│   │
│   ├── state/
│   │   ├── store.ts (Zustand)
│   │   ├── slices/
│   │   │   ├── editorSlice.ts
│   │   │   ├── simulationSlice.ts
│   │   │   ├── telemetrySlice.ts
│   │   │   ├── configSlice.ts
│   │   │   └── debugSlice.ts
│   │   │
│   │   └── middleware/
│   │       ├── persistenceMiddleware.ts
│   │       ├── telemetryMiddleware.ts
│   │       └── failSafeMiddleware.ts
│   │
│   ├── workers/
│   │   ├── physicsWorker.ts
│   │   ├── sensorFusionWorker.ts
│   │   ├── pathPlanningWorker.ts
│   │   └── renderWorker.ts
│   │
│   ├── utils/
│   │   ├── math/
│   │   │   ├── Vector3.ts
│   │   │   ├── Quaternion.ts
│   │   │   ├── Matrix4.ts
│   │   │   └── KalmanFilter.ts
│   │   │
│   │   ├── converters/
│   │   │   ├── EulerToQuaternion.ts
│   │   │   ├── NEDToECEF.ts
│   │   │   └── GPStoPixel.ts
│   │   │
│   │   └── validators/
│   │       ├── CodeValidator.ts
│   │       ├── ParameterValidator.ts
│   │       └── HardwareValidator.ts
│   │
│   ├── hooks/
│   │   ├── usePhysicsSimulation.ts
│   │   ├── useTelemetry.ts
│   │   ├── useWebSocket.ts
│   │   ├── useSerialPort.ts
│   │   └── useLocalStorage.ts
│   │
│   ├── themes/
│   │   ├── darkTheme.ts
│   │   ├── lightTheme.ts
│   │   └── colors.ts
│   │
│   ├── styles/
│   │   ├── global.css
│   │   ├── variables.css
│   │   └── components/
│   │       ├── dashboard.css
│   │       ├── editor.css
│   │       ├── gauges.css
│   │       └── visualizer.css
│   │
│   ├── assets/
│   │   ├── models/
│   │   │   ├── drone_quadcopter.glb
│   │   │   ├── building.glb
│   │   │   └── environment.glb
│   │   │
│   │   ├── icons/
│   │   ├── fonts/
│   │   └── shaders/
│   │       ├── pointCloudShader.glsl
│   │       ├── terrainShader.glsl
│   │       └── gridShader.glsl
│   │
│   ├── types/
│   │   ├── drone.types.ts
│   │   ├── simulation.types.ts
│   │   ├── telemetry.types.ts
│   │   └── messages.types.ts
│   │
│   ├── App.tsx
│   └── index.tsx
│
├── backend/
│   ├── server.py
│   ├── config/
│   │   ├── settings.py
│   │   └── logging.conf
│   │
│   ├── api/
│   │   ├── __init__.py
│   │   ├── routes.py
│   │   ├── middleware.py
│   │   └── validators.py
│   │
│   ├── services/
│   │   ├── code_executor.py
│   │   ├── hardware_interface.py
│   │   └── telemetry_streamer.py
│   │
│   ├── wasm/
│   │   ├── src/
│   │   │   ├── physics_loop.wasm.rs
│   │   │   ├── sensor_fusion.wasm.rs
│   │   │   └── path_planning.wasm.rs
│   │   │
│   │   ├── Cargo.toml
│   │   └── build.sh
│   │
│   ├── models/
│   │   ├── drone_model.py
│   │   ├── sensor_models.py
│   │   └── environment_model.py
│   │
│   └── tests/
│       ├── test_physics.py
│       ├── test_sensors.py
│       └── test_api.py
│
├── sim_config/
│   ├── scenarios/
│   │   ├── urban_flight.json
│   │   ├── indoor_navigation.json
│   │   ├── outdoor_search_rescue.json
│   │   └── industrial_inspection.json
│   │
│   ├── drone_profiles/
│   │   ├── matrice_300.json
│   │   ├── phantom_4_pro.json
│   │   └── custom_quad.json
│   │
│   └── fail_safe_tests/
│       ├── esc_failure.json
│       ├── gps_denial.json
│       ├── gimbal_lock.json
│       └── battery_sag.json
│
├── params/
│   ├── default.yaml        # Default parameters
│   ├── tuning/
│   │   ├── pid_gains.yaml
│   │   ├── filter_params.yaml
│   │   └── controller_limits.yaml
│   │
│   ├── hardware/
│   │   ├── motor_characteristics.yaml
│   │   ├── sensor_calibrations.yaml
│   │   └── battery_profiles.yaml
│   │
│   └── qgc_params/          # QGroundControl compatibility
│       └── export.param
│
├── telemetry/
│   ├── logs/
│   │   ├── 2026_03_30_flight_001.csv
│   │   ├── 2026_03_30_flight_001.h264
│   │   └── 2026_03_30_flight_001_sensors.bin
│   │
│   ├── playback/
│   │   ├── viewer.html
│   │   └── playback.ts
│   │
│   └── analysis/
│       ├── vibration_analysis.py
│       ├── correlation_analysis.py
│       └── failure_mode_analysis.py
│
├── docs/
│   ├── ARCHITECTURE.md
│   ├── API.md
│   ├── DEV_GUIDE.md
│   ├── USER_GUIDE.md
│   ├── HARDWARE_HIL.md
│   └── FAIL_SAFE_GUIDE.md
│
├── examples/
│   ├── python/
│   │   ├── basic_hovering.py
│   │   ├── line_follower_pid.py
│   │   ├── autonomous_navigation.py
│   │   └── fail_safe_handling.py
│   │
│   ├── cpp/
│   │   ├── ardupilot_sketch.cpp
│   │   └── custom_controller.cpp
│   │
│   └── missions/
│       ├── waypoint_mission.json
│       ├── survey_pattern.json
│       └── search_and_rescue.json
│
├── tests/
│   ├── unit/
│   │   ├── physics.test.ts
│   │   ├── sensors.test.ts
│   │   └── state.test.ts
│   │
│   ├── integration/
│   │   ├── end_to_end.test.ts
│   │   ├── hil_integration.test.ts
│   │   └── performance.test.ts
│   │
│   └── e2e/
│       ├── scenarios/
│       │   ├── user_workflow.spec.ts
│       │   └── emergency_landing.spec.ts
│       │
│       └── fixtures/
│           ├── drone_state.json
│           └── environment.json
│
├── config/
│   ├── webpack.config.js
│   ├── jest.config.js
│   ├── tsconfig.json
│   ├── .eslintrc.json
│   └── .prettierrc
│
├── .github/
│   ├── workflows/
│   │   ├── ci.yml
│   │   ├── test.yml
│   │   └── deploy.yml
│   │
│   └── ISSUE_TEMPLATE/
│       └── bug_report.md
│
├── package.json
├── requirements.txt
├── Dockerfile
├── docker-compose.yml
├── .gitignore
├── .env.example
├── README.md
├── CONTRIBUTING.md
└── LICENSE
```

---

## KEY DIRECTORIES EXPLAINED

### `/src/components`
Modular Q components for each UI section. **Critical for maintainability.**

### `/src/workers`
WebWorker threads for:
- Physics simulation (off-main-thread)
- Sensor fusion (Kalman filters)
- Path planning (RRT*, Dijkstra)

### `/src/services/simulation`
Core simulation engine. Abstracts Cannon-es physics + custom sensors.

### `/backend/wasm`
Rust WebAssembly modules for:
- Real-time physics (60Hz guaranteed)
- Sensor fusion algorithms
- Path planning optimizations

### `/sim_config`
Scenario definitions (JSON):
- Environment parameters
- Drone profiles
- Fail-safe injection points

### `/params`
Tunable parameters in YAML:
- PID tuning (`pid_gains.yaml`)
- Sensor calibrations
- Motor characteristics
- **QGroundControl export compatibility**

### `/telemetry/logs`
Post-flight analysis:
- CSV telemetry (0.5 MB per flight hour)
- H264 video capture
- Sensor raw data (IMU, camera frames)

---

## BUILD & RUN

```bash
# Install dependencies
npm install
pip install -r requirements.txt

# Compile WASM modules
cd backend/wasm && ./build.sh

# Start development server
npm run dev

# Backend (Flask)
python backend/server.py --debug

# Unit tests
npm run test

# End-to-end tests
npm run e2e
```

---

## PERFORMANCE TARGETS

| Metric | Target | How |
|--------|--------|-----|
| Physics Loop | 60Hz (16ms) | WebWorker + WASM |
| Sensor Fusion | 12ms latency | Kalman filter in WASM |
| Rendering | 60fps | RequestAnimationFrame + LOD culling |
| Serial RX/TX | <1ms | Native WebSerial + binary protocol |
| **End-to-End** | **~35ms** | All optimizations combined |

