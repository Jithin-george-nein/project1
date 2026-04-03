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
}

interface Props {
  telemetry: TelemetryData | null;
}

export default function LiveTelemetryDashboard({ telemetry }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const historyRef = useRef<number[]>([]);

  useEffect(() => {
    if (!canvasRef.current || !telemetry) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Update history
    historyRef.current.push(telemetry.altitude);
    if (historyRef.current.length > 200) historyRef.current.shift();

    // Clear canvas
    ctx.fillStyle = '#0a0e27';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw attitude indicator
    drawAttitudeIndicator(ctx, canvas, telemetry);

    // Draw altitude gauge
    drawAltitudeGauge(ctx, canvas, telemetry);

    // Draw compass
    drawCompass(ctx, canvas, telemetry);

    // Draw battery
    drawBattery(ctx, canvas, telemetry);
  }, [telemetry]);

  const drawAttitudeIndicator = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, telemetry: TelemetryData) => {
    const x = 60;
    const y = 60;
    const radius = 50;

    // Draw artificial horizon
    ctx.fillStyle = '#1a1f3a';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#3d4a99';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw horizon line
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(telemetry.roll);

    ctx.strokeStyle = '#63a8ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-radius, telemetry.pitch * radius / 90);
    ctx.lineTo(radius, telemetry.pitch * radius / 90);
    ctx.stroke();

    ctx.restore();

    // Draw pitch ladder
    ctx.strokeStyle = '#3d4a99';
    ctx.lineWidth = 1;
    for (let i = -4; i <= 4; i++) {
      if (i !== 0) {
        ctx.beginPath();
        ctx.moveTo(x - 20, y + i * (radius / 4));
        ctx.lineTo(x + 20, y + i * (radius / 4));
        ctx.stroke();
      }
    }

    // Draw center dot
    ctx.fillStyle = '#63a8ff';
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();

    // Labels
    ctx.fillStyle = '#a0aeff';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('ATTITUDE', x - 40, y + radius + 20);
    ctx.fillText(`${telemetry.pitch.toFixed(1)}°`, x + 10, y - radius - 10);
  };

  const drawAltitudeGauge = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, telemetry: TelemetryData) => {
    const x = 200;
    const y = 60;
    const radius = 50;

    // Gauge background
    ctx.fillStyle = '#1a1f3a';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#3d4a99';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Needle angle
    const maxAltitude = 100;
    const angle = (telemetry.altitude / maxAltitude) * Math.PI - Math.PI / 2;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.strokeStyle = '#ff6b9d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius + 10);
    ctx.stroke();

    ctx.restore();

    // Gauge labels
    ctx.fillStyle = '#a0aeff';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ALT', x, y - radius - 10);
    ctx.fillText(`${telemetry.altitude.toFixed(1)}m`, x, y + radius + 15);
  };

  const drawCompass = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, telemetry: TelemetryData) => {
    const x = 60;
    const y = 160;
    const radius = 40;

    // Compass background
    ctx.fillStyle = '#1a1f3a';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#3d4a99';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw compass rose
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(telemetry.yaw);

    const directions = ['N', 'E', 'S', 'W'];
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2);

      ctx.strokeStyle = '#63a8ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -radius);
      ctx.lineTo(0, -radius + 10);
      ctx.stroke();

      ctx.fillStyle = '#63a8ff';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(directions[i], 0, -radius + 20);

      ctx.restore();
    }

    // Center indicator
    ctx.fillStyle = '#ff6b9d';
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    ctx.fillStyle = '#a0aeff';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('HEADING', x, y + radius + 15);
  };

  const drawBattery = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, telemetry: TelemetryData) => {
    const x = 200;
    const y = 160;
    const width = 80;
    const height = 40;

    // Battery background
    ctx.fillStyle = telemetry.batteryPercent > 30 ? '#1a1f3a' : '#3a1f1f';
    ctx.fillRect(x - width / 2, y - height / 2, width, height);

    // Battery border
    ctx.strokeStyle = telemetry.batteryPercent > 30 ? '#3d4a99' : '#ff6666';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - width / 2, y - height / 2, width, height);

    // Battery level
    const batteryColor = telemetry.batteryPercent > 50 ? '#00ff88' : telemetry.batteryPercent > 20 ? '#ffaa00' : '#ff4466';
    ctx.fillStyle = batteryColor;
    ctx.fillRect(x - width / 2 + 2, y - height / 2 + 2, (width - 4) * (telemetry.batteryPercent / 100), height - 4);

    // Text
    ctx.fillStyle = batteryColor;
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${telemetry.batteryPercent.toFixed(0)}%`, x, y);

    // Voltage
    ctx.fillStyle = '#a0aeff';
    ctx.font = '10px monospace';
    ctx.fillText(`${telemetry.batteryVoltage.toFixed(1)}V`, x, y + 20);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <canvas
        ref={canvasRef}
        width={320}
        height={240}
        style={{
          background: '#0a0e27',
          border: '1px solid #3d4a99',
          borderRadius: '4px'
        }}
      />
      <div style={{ marginTop: '8px', fontSize: '11px', color: '#a0aeff' }}>
        <div>Velocity: {telemetry?.velocity.x.toFixed(2)} m/s</div>
        <div>Motor: {telemetry?.motorPower.map((p: number) => p.toFixed(0)).join(', ')}</div>
      </div>
    </div>
  );
}
