import { create } from 'zustand';

export interface TelemetryData {
  timestamp: number;
  roll: number;
  pitch: number;
  yaw: number;
  altitude: number;
  velocity: { x: number; y: number; z: number };
  motorPower: number[];
  failSafes: Record<string, boolean>;
  batteryVoltage: number;
  batteryPercent: number;
  imuAccel: { x: number; y: number; z: number };
}

export interface SimulationState {
  isRunning: boolean;
  telemetry: TelemetryData | null;
  code: string;
  language: string;
  environment: Record<string, any>;
  failureMode: string | null;
  
  // Actions
  setRunning: (running: boolean) => void;
  setTelemetry: (telemetry: TelemetryData) => void;
  setCode: (code: string, language: string) => void;
  setEnvironment: (env: Record<string, any>) => void;
  injectFailure: (failureMode: string) => void;
  reset: () => void;
}

export const useSimulationStore = create<SimulationState>((set) => ({
  isRunning: false,
  telemetry: null,
  code: 'robot.motor_power([0, 0, 0, 0])',
  language: 'python',
  environment: {
    gravity: -9.81,
    windX: 0,
    windY: 0,
    airDensity: 1.225
  },
  failureMode: null,

  setRunning: (running) => set({ isRunning: running }),
  
  setTelemetry: (telemetry) => set({ telemetry }),
  
  setCode: (code, language) => set({ code, language }),
  
  setEnvironment: (env) => set({ environment: env }),
  
  injectFailure: (failureMode) => set({ failureMode }),
  
  reset: () => set({
    isRunning: false,
    telemetry: null,
    failureMode: null,
    code: 'robot.motor_power([0, 0, 0, 0])'
  })
}));
