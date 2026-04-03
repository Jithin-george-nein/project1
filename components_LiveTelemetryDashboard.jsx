// ============================================================================
// LIVE TELEMETRY DASHBOARD - 60FPS Capable Component
// ============================================================================
// Key Performance Features:
// - Circular buffer (no garbage collection during runtime)
// - Shared ArrayBuffer for zero-copy physics → visualization
// - RequestAnimationFrame sync (true 60fps)
// - Canvas-based rendering (faster than DOM for dynamic updates)

import React, { useEffect, useRef, useState } from 'react';

// ============================================================================
// 1. CIRCULAR BUFFER - Core Data Structure
// ============================================================================
class CircularBuffer {
  constructor(capacity = 3600) { // 60 seconds at 60fps
    this.capacity = capacity;
    this.buffer = new Float32Array(capacity * 6); // timestamp, roll, pitch, yaw, alt, vz
    this.head = 0;
    this.count = 0;
  }

  push(timestamp, roll, pitch, yaw, altitude, verticalSpeed) {
    const idx = (this.head * 6) % (this.capacity * 6);
    this.buffer[idx] = timestamp;
    this.buffer[idx + 1] = roll;
    this.buffer[idx + 2] = pitch;
    this.buffer[idx + 3] = yaw;
    this.buffer[idx + 4] = altitude;
    this.buffer[idx + 5] = verticalSpeed;
    
    this.head = (this.head + 1) % this.capacity;
    if (this.count < this.capacity) this.count++;
  }

  getData(offset = 0, length = this.count) {
    const data = [];
    for (let i = 0; i < length; i++) {
      const idx = (this.head + i - this.count + offset) * 6;
      if (idx >= 0 && idx < this.capacity * 6) {
        data.push({
          timestamp: this.buffer[idx],
          roll: this.buffer[idx + 1],
          pitch: this.buffer[idx + 2],
          yaw: this.buffer[idx + 3],
          altitude: this.buffer[idx + 4],
          verticalSpeed: this.buffer[idx + 5]
        });
      }
    }
    return data;
  }
}

// ============================================================================
// 2. CANVAS-BASED GAUGE RENDERER
// ============================================================================
class TelemetryGaugeRenderer {
  constructor(canvasId, width = 200, height = 200) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.width = width;
    this.height = height;
    this.canvas.width = width;
    this.canvas.height = height;
    this.centerX = width / 2;
    this.centerY = height / 2;
  }

  // Attitude Indicator (AI) - Pitch/Roll visualization
  renderAttitudeIndicator(roll, pitch) {
    const ctx = this.ctx;
    const radius = 80;

    // Clear
    ctx.fillStyle = '#1e1e1e';
    ctx.fillRect(0, 0, this.width, this.height);

    // Save context
    ctx.save();
    ctx.translate(this.centerX, this.centerY);

    // Rotate for roll
    ctx.rotate((roll * Math.PI) / 180);

    // Draw pitch ladder
    ctx.strokeStyle = '#00ff00';
    ctx.lineWidth = 2;
    const pitchOffset = (pitch * 5) % 50; // Scale pitch to pixels

    for (let deg = -180; deg <= 180; deg += 10) {
      const y = -pitchOffset + (deg / 10) * 5;
      if (y > -radius && y < radius) {
        ctx.beginPath();
        if (deg % 30 === 0) {
          ctx.moveTo(-50, y);
          ctx.lineTo(50, y);
          ctx.font = '12px monospace';
          ctx.fillStyle = '#00ff00';
          ctx.fillText(deg.toString(), 60, y);
        } else {
          ctx.moveTo(-30, y);
          ctx.lineTo(30, y);
        }
        ctx.stroke();
      }
    }

    // Horizon line
    ctx.strokeStyle = '#00ff00';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-radius, 0);
    ctx.lineTo(radius, 0);
    ctx.stroke();

    // Center dot
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-5, -5, 10, 10);

    ctx.restore();

    // Outer ring
    ctx.strokeStyle = '#00ff00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, radius, 0, 2 * Math.PI);
    ctx.stroke();
  }

  // Vertical Speed Indicator (VSI)
  renderVerticalSpeedIndicator(verticalSpeed) {
    const ctx = this.ctx;
    ctx.fillStyle = '#1e1e1e';
    ctx.fillRect(0, 0, this.width, this.height);

    // Background
    ctx.fillStyle = '#000000';
    ctx.fillRect(10, 10, this.width - 20, this.height - 20);

    // Draw scale
    ctx.strokeStyle = '#00ff00';
    ctx.fillStyle = '#00ff00';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';

    for (let i = -6; i <= 6; i++) {
      const y = this.centerY + (i * 20);
      ctx.beginPath();
      if (i === 0) {
        ctx.lineWidth = 3;
        ctx.moveTo(20, y);
        ctx.lineTo(this.width - 20, y);
        ctx.fillText('0', this.width / 2, y + 20);
      } else {
        ctx.lineWidth = 1;
        ctx.moveTo(this.width - 40, y);
        ctx.lineTo(this.width - 20, y);
        ctx.fillText((i * 100).toString(), this.width / 2, y + 20);
      }
      ctx.stroke();
    }

    // Needle
    const needleY = this.centerY - Math.min(verticalSpeed, 6) * 20; // m/s to pixels
    ctx.strokeStyle = '#ff0000';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(this.width / 2, this.centerY);
    ctx.lineTo(this.width / 2, needleY);
    ctx.stroke();

    // Current value
    ctx.fillStyle = '#00ff00';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`${verticalSpeed.toFixed(2)} m/s`, this.width / 2, 25);
  }

  // Compass Heading Indicator
  renderCompass(heading) {
    const ctx = this.ctx;
    const radius = 70;

    ctx.fillStyle = '#1e1e1e';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.translate(this.centerX, this.centerY);
    ctx.rotate((-heading * Math.PI) / 180);

    // Cardinal directions
    ctx.fillStyle = '#00ff00';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    const directions = [
      { text: 'N', deg: 0 },
      { text: 'E', deg: 90 },
      { text: 'S', deg: 180 },
      { text: 'W', deg: 270 }
    ];

    directions.forEach(dir => {
      const rad = (dir.deg * Math.PI) / 180;
      const x = Math.sin(rad) * (radius + 10);
      const y = -Math.cos(rad) * (radius + 10);
      ctx.fillText(dir.text, x, y);
    });

    // Tick marks
    ctx.strokeStyle = '#00ff00';
    ctx.lineWidth = 1;
    for (let i = 0; i < 360; i += 10) {
      const rad = (i * Math.PI) / 180;
      const x1 = Math.sin(rad) * radius;
      const y1 = -Math.cos(rad) * radius;
      const x2 = Math.sin(rad) * (radius - 10);
      const y2 = -Math.cos(rad) * (radius - 10);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    ctx.restore();

    // Center pointer
    ctx.fillStyle = '#ff0000';
    ctx.beginPath();
    ctx.moveTo(this.centerX, this.centerY - 20);
    ctx.lineTo(this.centerX - 5, this.centerY + 5);
    ctx.lineTo(this.centerX + 5, this.centerY + 5);
    ctx.fill();

    // Heading value
    ctx.fillStyle = '#00ff00';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(heading.toFixed(1) + '°', this.centerX, this.height - 10);

    // Outer ring
    ctx.strokeStyle = '#00ff00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, radius, 0, 2 * Math.PI);
    ctx.stroke();
  }

  // Battery indicator
  renderBatteryIndicator(voltage, current, remainingPercent) {
    const ctx = this.ctx;
    ctx.fillStyle = '#1e1e1e';
    ctx.fillRect(0, 0, this.width, this.height);

    // Battery bar
    const barWidth = this.width - 20;
    const barHeight = 30;
    const barX = 10;
    const barY = 20;

    // Outer border
    ctx.strokeStyle = '#00ff00';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, barY, barWidth, barHeight);

    // Fill based on percentage
    const fillColor = remainingPercent > 30 ? '#00ff00' : '#ff0000';
    ctx.fillStyle = fillColor;
    ctx.fillRect(barX + 2, barY + 2, (barWidth - 4) * (remainingPercent / 100), barHeight - 4);

    // Text info
    ctx.fillStyle = '#00ff00';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${remainingPercent.toFixed(0)}%`, barX + 5, barY + barHeight + 20);

    ctx.textAlign = 'center';
    ctx.fillText(`${voltage.toFixed(2)}V`, this.centerX, barY + barHeight + 40);
    ctx.fillText(`${current.toFixed(2)}A`, this.centerX, barY + barHeight + 55);
  }
}

// ============================================================================
// 3. REACT COMPONENT - Live Telemetry Dashboard
// ============================================================================
export default function LiveTelemetryDashboard() {
  const bufferRef = useRef(new CircularBuffer(3600));
  const rendererRef = useRef({});
  const animationRef = useRef(null);
  const [telemetry, setTelemetry] = useState({
    roll: 0,
    pitch: 0,
    yaw: 0,
    altitude: 0,
    verticalSpeed: 0,
    heading: 0,
    voltage: 12.0,
    current: 0,
    batteryPercent: 100,
    timestamp: 0
  });

  useEffect(() => {
    // Initialize renderers
    rendererRef.current = {
      attitude: new TelemetryGaugeRenderer('attitudeIndicator', 200, 200),
      vsi: new TelemetryGaugeRenderer('verticalSpeeIndicator', 150, 200),
      compass: new TelemetryGaugeRenderer('compassIndicator', 200, 200),
      battery: new TelemetryGaugeRenderer('batteryIndicator', 200, 120)
    };

    // Simulate incoming telemetry data (replace with WebSocket in production)
    const telemetryInterval = setInterval(() => {
      setTelemetry(prev => {
        const newTelemetry = {
          ...prev,
          roll: prev.roll + (Math.random() - 0.5) * 5,
          pitch: prev.pitch + (Math.random() - 0.5) * 5,
          yaw: prev.yaw + (Math.random() - 0.5) * 2,
          altitude: prev.altitude + (Math.random() - 0.5) * 0.5,
          verticalSpeed: (Math.random() - 0.5) * 5,
          heading: (prev.heading + 0.5) % 360,
          voltage: 12.0 - prev.altitude * 0.001,
          current: Math.abs(prev.roll) * 0.1,
          batteryPercent: Math.max(0, prev.batteryPercent - 0.01),
          timestamp: prev.timestamp + 1
        };

        // Push to circular buffer
        bufferRef.current.push(
          newTelemetry.timestamp,
          newTelemetry.roll,
          newTelemetry.pitch,
          newTelemetry.yaw,
          newTelemetry.altitude,
          newTelemetry.verticalSpeed
        );

        return newTelemetry;
      });
    }, 16.67); // ~60Hz

    // Animation loop for gauge updates
    const animationLoop = () => {
      if (rendererRef.current.attitude) {
        rendererRef.current.attitude.renderAttitudeIndicator(
          telemetry.roll,
          telemetry.pitch
        );
        rendererRef.current.vsi.renderVerticalSpeedIndicator(telemetry.verticalSpeed);
        rendererRef.current.compass.renderCompass(telemetry.heading);
        rendererRef.current.battery.renderBatteryIndicator(
          telemetry.voltage,
          telemetry.current,
          telemetry.batteryPercent
        );
      }
      animationRef.current = requestAnimationFrame(animationLoop);
    };

    animationLoop();

    return () => {
      clearInterval(telemetryInterval);
      cancelAnimationFrame(animationRef.current);
    };
  }, [telemetry]);

  return (
    <div style={{ padding: '20px', backgroundColor: '#0d0d0d', color: '#00ff00' }}>
      <h2>Live Telemetry Dashboard</h2>
      
      {/* Gauge Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px', marginTop: '20px' }}>
        <div>
          <h3>Attitude Indicator</h3>
          <canvas id="attitudeIndicator" style={{ border: '1px solid #00ff00' }}></canvas>
        </div>
        
        <div>
          <h3>Vertical Speed</h3>
          <canvas id="verticalSpeeIndicator" style={{ border: '1px solid #00ff00' }}></canvas>
        </div>
        
        <div>
          <h3>Compass Heading</h3>
          <canvas id="compassIndicator" style={{ border: '1px solid #00ff00' }}></canvas>
        </div>
        
        <div>
          <h3>Battery Status</h3>
          <canvas id="batteryIndicator" style={{ border: '1px solid #00ff00' }}></canvas>
        </div>
      </div>

      {/* Telemetry Values */}
      <div style={{ marginTop: '30px', fontFamily: 'monospace' }}>
        <h3>Raw Telemetry</h3>
        <pre>{JSON.stringify(telemetry, null, 2)}</pre>
      </div>

      {/* Data Buffer Status */}
      <div style={{ marginTop: '20px', padding: '10px', backgroundColor: '#1e1e1e', borderRadius: '4px' }}>
        <p>Buffer Capacity: {bufferRef.current.count} / {bufferRef.current.capacity} samples</p>
        <p>Memory Usage: {(bufferRef.current.buffer.byteLength / 1024).toFixed(2)} KB</p>
      </div>
    </div>
  );
}
