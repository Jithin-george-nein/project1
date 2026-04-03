import React, { useRef, useEffect, useState } from 'react';

interface TelemetryData {
  timestamp: number;
  roll: number;
  pitch: number;
  yaw: number;
  altitude: number;
  velocity: { x: number; y: number; z: number };
  motorPower: number[];
  batteryPercent: number;
  batteryVoltage: number;
  imuAccel: { x: number; y: number; z: number };
  failSafes?: Record<string, boolean>;
}

interface Props {
  telemetry: TelemetryData | null;
}

export default function SensorFusionViz({ telemetry }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    // Resize canvas to fit container
    const rect = containerRef.current.getBoundingClientRect();
    canvasRef.current.width = rect.width;
    canvasRef.current.height = rect.height;

    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    // Draw background
    ctx.fillStyle = '#0a0e27';
    ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);

    // Draw grid
    drawGrid(ctx, canvasRef.current);

    if (telemetry) {
      // Draw 3D-like visualization using 2D canvas
      draw3DVisualization(ctx, canvasRef.current, telemetry);
      drawSensorStatus(ctx, canvasRef.current, telemetry);
    } else {
      // Draw "no data" message
      ctx.fillStyle = '#a0aeff';
      ctx.font = '16px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Waiting for telemetry data...', canvasRef.current.width / 2, canvasRef.current.height / 2);
    }
  }, [telemetry]);

  const drawGrid = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    ctx.strokeStyle = 'rgba(61, 74, 153, 0.2)';
    ctx.lineWidth = 1;

    const gridSize = 40;
    for (let x = 0; x < canvas.width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
  };

  const draw3DVisualization = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, telemetry: TelemetryData) => {
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2 + 40;

    // Draw drone/quadcopter representation
    drawDrone(ctx, centerX, centerY, telemetry);

    // Draw motion vectors
    drawVelocityVector(ctx, centerX, centerY, telemetry);

    // Draw simulated LiDAR scan
    drawLidarScan(ctx, centerX, centerY, telemetry);

    // Draw altitude indication
    drawAltitudeVisualization(ctx, canvas, telemetry);
  };

  const drawDrone = (ctx: CanvasRenderingContext2D, x: number, y: number, telemetry: TelemetryData) => {
    ctx.save();
    ctx.translate(x, y);

    // Rotate by yaw
    ctx.rotate(telemetry.yaw);

    // Draw drone frame (plus shape)
    ctx.strokeStyle = '#63a8ff';
    ctx.lineWidth = 3;

    // Forward arm
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(0, -40);
    ctx.stroke();

    // Backward arm
    ctx.beginPath();
    ctx.moveTo(0, 20);
    ctx.lineTo(0, 40);
    ctx.stroke();

    // Left arm
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.lineTo(-40, 0);
    ctx.stroke();

    // Right arm
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(40, 0);
    ctx.stroke();

    // Center circle
    ctx.fillStyle = '#ff6b9d';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();

    // Motor indicators (colored by throttle)
    const motorColors = telemetry.motorPower.map(p => {
      const hue = (p * 120).toFixed(0);
      return `hsl(${hue}, 100%, 50%)`;
    });

    const positions = [
      { x: -40, y: -20 }, // NW
      { x: 40, y: -20 },   // NE
      { x: -40, y: 20 },   // SW
      { x: 40, y: 20 }     // SE
    ];

    positions.forEach((pos, i) => {
      ctx.fillStyle = motorColors[i];
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 6, 0, Math.PI * 2);
      ctx.fill();

      // Motor speed indicator
      const radius = 8 + telemetry.motorPower[i] * 10;
      ctx.strokeStyle = motorColors[i];
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Pitch/Roll visualization
    ctx.strokeStyle = 'rgba(99, 168, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.ellipse(0, 0, 50 * Math.cos(telemetry.roll), 50 * Math.cos(telemetry.pitch), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  };

  const drawVelocityVector = (ctx: CanvasRenderingContext2D, x: number, y: number, telemetry: TelemetryData) => {
    const velMagnitude = Math.sqrt(
      telemetry.velocity.x ** 2 + telemetry.velocity.y ** 2
    );
    const velAngle = Math.atan2(telemetry.velocity.y, telemetry.velocity.x);

    if (velMagnitude > 0.1) {
      ctx.save();
      ctx.translate(x, y);

      ctx.strokeStyle = '#00ff88';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(velAngle) * velMagnitude * 10, Math.sin(velAngle) * velMagnitude * 10);
      ctx.stroke();

      // Arrowhead
      ctx.fillStyle = '#00ff88';
      ctx.beginPath();
      ctx.arc(
        Math.cos(velAngle) * velMagnitude * 10,
        Math.sin(velAngle) * velMagnitude * 10,
        3,
        0,
        Math.PI * 2
      );
      ctx.fill();

      ctx.restore();
    }
  };

  const drawLidarScan = (ctx: CanvasRenderingContext2D, x: number, y: number, telemetry: TelemetryData) => {
    // Draw simulated LiDAR point cloud (simplified)
    const points = 32; // Simulate 32-point LiDAR
    const maxRange = 50;

    ctx.save();
    ctx.translate(x, y);

    for (let i = 0; i < points; i++) {
      const angle = (i / points) * Math.PI * 2;
      const distance = maxRange * (0.5 + Math.sin(angle + telemetry.yaw) * 0.3);

      const px = Math.cos(angle) * distance;
      const py = Math.sin(angle) * distance;

      // Color based on distance
      const hue = (distance / maxRange) * 120; // Green to red
      ctx.fillStyle = `hsl(${hue}, 100%, 50%)`;
      ctx.beginPath();
      ctx.arc(px, py, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  };

  const drawAltitudeVisualization = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, telemetry: TelemetryData) => {
    const barHeight = Math.min(telemetry.altitude, 100) * 2;
    const barX = canvas.width - 60;
    const barY = canvas.height - 100 - barHeight;

    // Altitude bar background
    ctx.fillStyle = 'rgba(61, 74, 153, 0.3)';
    ctx.fillRect(barX - 20, canvas.height - 100, 40, 100);

    // Altitude bar
    ctx.fillStyle = '#4a9eff';
    ctx.fillRect(barX - 20, barY, 40, barHeight);

    // Labels
    ctx.fillStyle = '#a0aeff';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ALT', barX, canvas.height - 105);
    ctx.fillText(`${telemetry.altitude.toFixed(1)}m`, barX, canvas.height - 5);
  };

  const drawSensorStatus = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, telemetry: TelemetryData) => {
    const statusY = 20;
    const statusX = 20;

    ctx.fillStyle = '#a0aeff';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';

    const lines = [
      `IMU: ${telemetry.imuAccel.x.toFixed(2)}, ${telemetry.imuAccel.y.toFixed(2)}, ${telemetry.imuAccel.z.toFixed(2)} m/s²`,
      `Euler: R=${telemetry.roll.toFixed(1)}° P=${telemetry.pitch.toFixed(1)}° Y=${telemetry.yaw.toFixed(1)}°`,
      `Velocity: ${(Math.sqrt(telemetry.velocity.x ** 2 + telemetry.velocity.y ** 2 + telemetry.velocity.z ** 2)).toFixed(2)} m/s`,
      `Battery: ${telemetry.batteryPercent.toFixed(1)}%`
    ];

    lines.forEach((line, i) => {
      ctx.fillText(line, statusX, statusY + i * 16);
    });

    // Fail-safe status
    if (telemetry.failSafes && Object.keys(telemetry.failSafes).length > 0) {
      ctx.fillStyle = '#ff6b9d';
      ctx.font = 'bold 11px monospace';
      ctx.fillText('⚠️ FAIL-SAFES ACTIVE', statusX, statusY + 80);

      Object.entries(telemetry.failSafes).forEach(([key, active], i) => {
        if (active) {
          ctx.fillText(`  ${key}`, statusX, statusY + 100 + i * 16);
        }
      });
    }
  };

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '100%',
        background: '#0a0e27',
        borderRadius: '4px',
        overflow: 'hidden'
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          display: 'block',
          width: '100%',
          height: '100%'
        }}
      />
    </div>
  );
}
