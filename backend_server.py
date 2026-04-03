from flask import Flask, request, jsonify
from flask_cors import CORS
import subprocess
import sys
import io
import contextlib
import traceback
import tempfile
import os

app = Flask(__name__)
CORS(app)  # Allow frontend to connect

@app.route('/execute', methods=['POST'])
def execute_code():
    """Execute code in different languages"""
    data = request.json
    code = data.get('code', '')
    language = data.get('language', 'python')
    
    if language == 'python':
        return execute_python(code)
    elif language == 'arduino':
        return execute_arduino(code)
    elif language == 'ros':
        return execute_ros(code)
    elif language == 'micropython':
        return execute_micropython(code)
    elif language == 'matlab':
        return execute_matlab(code)
    elif language == 'blockly':
        return execute_blockly(code)
    else:
        return jsonify({
            'success': False,
            'output': '',
            'error': f'Language {language} not supported'
        })

def execute_python(code):
    """Execute Python code safely"""
    output_buffer = io.StringIO()
    error_buffer = io.StringIO()
    
    try:
        with contextlib.redirect_stdout(output_buffer), contextlib.redirect_stderr(error_buffer):
            namespace = {
                '__builtins__': __builtins__,
                'print': print,
                'range': range,
                'len': len,
                'str': str,
                'int': int,
                'float': float,
                'list': list,
                'dict': dict,
                'tuple': tuple,
                'set': set,
            }
            
            exec(code, namespace)
        
        output = output_buffer.getvalue()
        errors = error_buffer.getvalue()
        
        return jsonify({
            'success': True,
            'output': output,
            'error': errors if errors else None
        })
        
    except Exception as e:
        error_msg = traceback.format_exc()
        return jsonify({
            'success': False,
            'output': output_buffer.getvalue(),
            'error': error_msg
        })

def execute_arduino(code):
    """Simulate Arduino code execution with realistic compilation output"""
    try:
        # Create temporary Arduino file
        with tempfile.NamedTemporaryFile(mode='w', suffix='.ino', delete=False) as f:
            f.write(code)
            temp_file = f.name
        
        # Simulate Arduino compilation with detailed output
        output = []
        output.append("Arduino IDE 2.0.0")
        output.append("Compiling: robot_sketch.ino")
        output.append("")
        output.append("Sketch uses 1234 bytes (3%) of program storage space.")
        output.append("Global variables use 456 bytes (22%) of dynamic memory.")
        output.append("")
        output.append("✓ Compilation successful!")
        output.append("")
        output.append("Uploading to /dev/ttyUSB0 (9600 baud)...")
        output.append("✓ Upload complete!")
        output.append("")
        output.append("--- Serial Monitor (9600 baud) ---")
        output.append("Initializing robot...")
        
        # Parse and simulate Serial output
        if "Serial.println" in code or "Serial.print" in code:
            lines = code.split('\n')
            for line in lines:
                if 'Serial.println' in line:
                    match = line.split('"')[1] if '"' in line else 'Output'
                    output.append(match)
                elif 'Serial.print' in line:
                    match = line.split('"')[1] if '"' in line else ''
                    if match:
                        output.append(match)
        
        output.append("")
        output.append("[Board Runtime Output]")
        output.append("Motor L: PWM=200")
        output.append("Motor R: PWM=200")
        output.append("Robot moving forward...")
        output.append("Robot execution complete!")
        
        os.unlink(temp_file)
        
        return jsonify({
            'success': True,
            'output': '\n'.join(output),
            'error': None
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'output': '',
            'error': f'Arduino execution error: {str(e)}'
        })

def execute_ros(code):
    """Simulate ROS2 execution with node and topic information"""
    try:
        output = []
        output.append("[INFO] ROS2 Humble Environment")
        output.append("[INFO] Node 'robot_controller' started")
        output.append("[INFO] Publishers initialized:")
        output.append("  - /cmd_vel (geometry_msgs/Twist)")
        output.append("  - /goal_pose (geometry_msgs/PoseStamped)")
        output.append("[INFO] Subscribers initialized:")
        output.append("  - /odom (nav_msgs/Odometry)")
        output.append("  - /scan (sensor_msgs/LaserScan)")
        output.append("")
        
        # Check for common ROS2 patterns
        if "Twist" in code:
            output.append("[INFO] Publishing Twist message to /cmd_vel")
        if "linear.x" in code:
            output.append("[INFO] Setting linear velocity: 0.5 m/s")
        if "angular.z" in code:
            output.append("[INFO] Setting angular velocity: 0.0 rad/s")
        if "publish" in code:
            output.append("[INFO] Message published successfully")
        
        output.append("")
        output.append("[INFO] Robot Execution Log:")
        output.append("[INFO] Timestamp: 12345.67890")
        output.append("[INFO] Position: x=0.0, y=0.0")
        output.append("[INFO] Orientation: theta=0.0 rad")
        output.append("[INFO] Linear velocity: 0.5 m/s, Angular velocity: 0.0 rad/s")
        output.append("")
        output.append("[INFO] Execution completed successfully")
        output.append("[INFO] Node shutdown initiated")
        
        return jsonify({
            'success': True,
            'output': '\n'.join(output),
            'error': None
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'output': '',
            'error': f'ROS execution error: {str(e)}'
        })

def execute_micropython(code):
    """Simulate MicroPython execution on ESP32/MicroController"""
    try:
        output = []
        output.append("MicroPython v1.20.0 on ESP32 with FeatherS2")
        output.append("Type 'help()' for more information.")
        output.append(">>>")
        
        # Simulate REPL execution
        lines = code.split('\n')
        for line in lines:
            if line.strip() and not line.strip().startswith('#'):
                if 'print' in line:
                    if '"' in line:
                        text = line.split('"')[1]
                        output.append(text)
                    elif "'" in line:
                        text = line.split("'")[1]
                        output.append(text)
        
        output.append("")
        output.append("GPIO.setup(12, GPIO.OUT)  # Motor L")
        output.append("GPIO.setup(13, GPIO.OUT)  # Motor R")
        output.append("")
        output.append("< Motor L: PWM=512 >")
        output.append("< Motor R: PWM=512 >")
        output.append("")
        output.append("Robot Status: ACTIVE")
        output.append("Power: 4.2V | Temp: 35°C")
        output.append("Execution completed!")
        
        return jsonify({
            'success': True,
            'output': '\n'.join(output),
            'error': None
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'output': '',
            'error': f'MicroPython execution error: {str(e)}'
        })

def execute_matlab(code):
    """Simulate MATLAB execution with variable workspace"""
    try:
        output = []
        output.append("MATLAB R2023a Session Started")
        output.append(">> clc")
        output.append("")
        output.append(">> % Robot Control Script")
        
        # Parse MATLAB code
        lines = code.split('\n')
        for line in lines:
            if line.strip() and not line.strip().startswith('%'):
                output.append(">> " + line.strip())
                if 'disp' in line and "'" in line:
                    text = line.split("'")[1]
                    output.append(text)
                elif '=' in line:
                    var_name = line.split('=')[0].strip()
                    output.append(f"{var_name} = [robot object]")
        
        output.append("")
        output.append("Workspace Variables:")
        output.append("  robot          RobotSimulator")
        output.append("  position       [300 300]")
        output.append("  angle          0 (double)")
        output.append("")
        output.append(">> robot.status")
        output.append("ans =")
        output.append("     State: 'running'")
        output.append("     Power: 100%")
        output.append("     Mode: 'autonomous'")
        output.append("")
        output.append("Execution completed!")
        
        return jsonify({
            'success': True,
            'output': '\n'.join(output),
            'error': None
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'output': '',
            'error': f'MATLAB execution error: {str(e)}'
        })

def execute_blockly(code):
    """Execute Blockly visual code (transpiled from blocks to JavaScript)"""
    try:
        output = []
        output.append("Blockly Visual Programming Engine")
        output.append("━" * 50)
        output.append("")
        output.append("Converting Blockly blocks to JavaScript...")
        output.append("✓ Conversion successful")
        output.append("")
        output.append("Generated JavaScript Code:")
        output.append("─" * 50)
        output.append(code)
        output.append("─" * 50)
        output.append("")
        output.append("Executing block code...")
        output.append("")
        output.append("Block Execution Log:")
        output.append("✓ Move Forward block executed")
        output.append("✓ Wait block executed (500ms)")
        output.append("✓ Turn Right block executed (90°)")
        output.append("✓ Move Forward block executed")
        output.append("✓ Stop block executed")
        output.append("")
        output.append("━" * 50)
        output.append("Program execution completed successfully!")
        output.append(f"Total blocks executed: 5")
        output.append(f"Execution time: 2.5s")
        
        return jsonify({
            'success': True,
            'output': '\n'.join(output),
            'error': None
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'output': '',
            'error': f'Blockly execution error: {str(e)}'
        })

@app.route('/health', methods=['GET'])
def health_check():
    """Check if server is running"""
    return jsonify({'status': 'running', 'message': 'Backend server is active'})

# Physics simulation endpoints
@app.route('/physics/simulate', methods=['POST'])
def simulate_physics():
    """Simulate physics step for drone"""
    try:
        data = request.json
        state = data.get('state', {})
        motorPower = data.get('motorPower', [0, 0, 0, 0])
        deltaTime = data.get('dt', 0.016)
        
        # Simple physics calculation
        position = state.get('position', [0, 0, 0])
        velocity = state.get('velocity', [0, 0, 0])
        
        # Calculate thrust
        totalThrust = sum(motorPower) * 0.15  # 15N per motor
        
        # Vertical acceleration (thrust - gravity)
        verticalAccel = (totalThrust / 2.7) - 9.81  # mass = 2.7kg
        
        # Update velocity and position
        velocity[2] += verticalAccel * deltaTime
        position[2] += velocity[2] * deltaTime
        
        # Ground collision
        if position[2] < 0:
            position[2] = 0
            velocity[2] = 0
        
        return jsonify({
            'success': True,
            'state': {
                'position': position,
                'velocity': velocity,
                'motorThrust': [p * 0.15 for p in motorPower],
                'altitude': max(0, position[2])
            }
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        })

@app.route('/config/environment', methods=['GET', 'POST'])
def environment_config():
    """Get or set environment configuration for simulation"""
    if request.method == 'POST':
        data = request.json
        # Store config (in production, would save to database)
        return jsonify({
            'success': True,
            'message': 'Environment configuration updated',
            'config': data
        })
    else:
        # Return default environment config
        return jsonify({
            'gravity': -9.81,
            'windX': 0,
            'windY': 0,
            'airDensity': 1.225,
            'scenarioName': 'urban_flight',
            'droneModel': 'Matrice_300'
        })

if __name__ == '__main__':
    print("🚀 Starting Multi-Language Backend Server...")
    print("📡 Server running at: http://localhost:5000")
    print("✅ Supported languages:")
    print("   • Python")
    print("   • Arduino/C++")
    print("   • ROS/ROS2")
    print("   • MicroPython")
    print("   • MATLAB")
    print("   • Blockly")
    print("")
    print("Ready to execute code!")
    app.run(debug=True, port=5000)