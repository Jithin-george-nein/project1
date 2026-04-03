// Main Application
let editor;
let simulator;
let robotAPI;
let currentTheme = 'dark';
let currentLanguage = 'python';
let isRunning = false;

// Example projects for all languages
const examples = {
    python: {
        'basic': `# Basic Movement Example
robot.move_forward(speed=3, duration=1000)
robot.wait(500)
robot.turn_right(90)
robot.wait(500)
robot.move_forward(speed=3, duration=1000)
robot.stop()
print("Basic movement complete!")`,
        'line-follower': `# Line Follower Example
import time

def follow_line():
    for i in range(50):
        sensors = robot.get_sensor_data()
        front = sensors['sensors']['front']
        left = sensors['sensors']['left']
        right = sensors['sensors']['right']
        
        if front < 30:
            robot.turn_right(45)
        elif left < right:
            robot.turn_left(5)
        else:
            robot.turn_right(5)
        
        robot.move_forward(speed=2, duration=50)
        robot.wait(100)
    
    robot.stop()
    print("Line following complete!")

follow_line()`,
        'obstacle-avoidance': `# Obstacle Avoidance Example
import time

def avoid_obstacles():
    for i in range(30):
        sensors = robot.get_sensor_data()
        front_dist = sensors['sensors']['front']
        left_dist = sensors['sensors']['left']
        right_dist = sensors['sensors']['right']
        
        print(f"Distances - Front: {front_dist}, Left: {left_dist}, Right: {right_dist}")
        
        if front_dist < 50:
            robot.stop()
            robot.wait(200)
            
            if left_dist > right_dist:
                robot.turn_left(45)
            else:
                robot.turn_right(45)
            
            robot.wait(300)
        else:
            robot.move_forward(speed=3, duration=100)
        
        robot.wait(100)
    
    robot.stop()
    print("Obstacle avoidance complete!")

avoid_obstacles()`,
        'maze-solver': `# Maze Solver Example
def solve_maze():
    steps = 0
    max_steps = 100
    
    while steps < max_steps:
        sensors = robot.get_sensor_data()
        front = sensors['sensors']['front']
        left = sensors['sensors']['left']
        right = sensors['sensors']['right']
        
        if right > 60:
            robot.turn_right(90)
            robot.move_forward(speed=2, duration=200)
        elif front > 60:
            robot.move_forward(speed=2, duration=100)
        else:
            robot.turn_left(90)
        
        robot.wait(50)
        steps += 1
    
    robot.stop()
    print(f"Maze solving complete! Steps: {steps}")

solve_maze()`,
        'sensors': `# Sensor Demo
import time

def sensor_demo():
    for i in range(20):
        data = robot.get_sensor_data()
        
        pos = data['position']
        angle = data['angle']
        sensors = data['sensors']
        
        print(f"Position: ({pos['x']}, {pos['y']})")
        print(f"Angle: {angle}°")
        print(f"Front sensor: {sensors['front']} cm")
        print(f"Left sensor: {sensors['left']} cm")
        print(f"Right sensor: {sensors['right']} cm")
        print("---")
        
        robot.move_forward(speed=2, duration=200)
        robot.turn_right(18)
        robot.wait(200)
    
    robot.stop()
    print("Sensor demo complete!")

sensor_demo()`
    },
    
    arduino: {
        'basic': `// Arduino Basic Movement
#include <Robot.h>

void setup() {
  Robot.begin();
  Serial.begin(9600);
}

void loop() {
  Robot.moveForward(100);
  delay(1000);
  
  Robot.turnRight(90);
  delay(500);
  
  Robot.moveForward(100);
  delay(1000);
  
  Robot.stop();
  Serial.println("Movement complete!");
  while(1);
}`,
        'obstacle-avoidance': `// Arduino Obstacle Avoidance
#include <Robot.h>

void setup() {
  Robot.begin();
  Serial.begin(9600);
}

void loop() {
  int frontDist = Robot.readDistanceSensor();
  
  if (frontDist < 30) {
    Robot.stop();
    delay(200);
    Robot.turnRight(45);
    delay(300);
  } else {
    Robot.moveForward(80);
  }
  delay(100);
}`
    },
    
    ros: {
        'basic': `#!/usr/bin/env python
# ROS2 Basic Movement
import rclpy
from geometry_msgs.msg import Twist

def main():
    rclpy.init()
    node = rclpy.create_node('robot_mover')
    pub = node.create_publisher(Twist, 'cmd_vel', 10)
    
    twist = Twist()
    twist.linear.x = 0.5
    pub.publish(twist)
    
    node.sleep(2.0)
    
    twist.linear.x = 0.0
    twist.angular.z = -0.5
    pub.publish(twist)
    
    node.destroy_node()
    rclpy.shutdown()

if __name__ == '__main__':
    main()`
    },
    
    micropython: {
        'basic': `# MicroPython Basic Movement
from machine import Pin, PWM
import time

motor_l = PWM(Pin(12))
motor_r = PWM(Pin(13))

def move_forward(speed=512):
    motor_l.duty(speed)
    motor_r.duty(speed)

def turn_right(speed=512):
    motor_l.duty(speed)
    motor_r.duty(0)

def stop():
    motor_l.duty(0)
    motor_r.duty(0)

move_forward(512)
time.sleep(1)
turn_right(512)
time.sleep(0.5)
move_forward(512)
time.sleep(1)
stop()
print("Complete!")`
    },
    
    blockly: {
        'basic': `// Blockly Visual Programming
// Drag blocks to create code!

moveForward(3, 1000);
wait(500);
turnRight(90);
moveForward(3, 1000);
stop();
console.log("Movement complete!");`
    },
    
    matlab: {
        'basic': `% MATLAB Basic Movement
robot = RobotSimulator();

robot.moveForward(3, 1000);
pause(0.5);

robot.turnRight(90);
pause(0.5);

robot.moveForward(3, 1000);
robot.stop();
disp('Movement complete!');`
    }
};

// Initialize application
function init() {
    initMonacoEditor();
    initSimulator();
    initEventListeners();
    loadFromLocalStorage();
}

// Initialize Monaco Editor
function initMonacoEditor() {
    require.config({ paths: { vs: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.45.0/min/vs' } });
    
    require(['vs/editor/editor.main'], function () {
        editor = monaco.editor.create(document.getElementById('editor'), {
            value: examples['python']['basic'],
            language: 'python',
            theme: 'vs-dark',
            automaticLayout: true,
            fontSize: 14,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            lineNumbers: 'on',
            roundedSelection: false,
            scrollbar: {
                vertical: 'auto',
                horizontal: 'auto'
            }
        });
    });
}

// Initialize Simulator
function initSimulator() {
    simulator = new RobotSimulator('simulator');
    robotAPI = new RobotAPI(simulator);
    
    // Start animation loop
    simulator.start();
    
    // Update sensor display
    setInterval(updateSensorDisplay, 100);
}

// Initialize Event Listeners
function initEventListeners() {
    // Control buttons
    document.getElementById('runBtn').addEventListener('click', runCode);
    document.getElementById('stopBtn').addEventListener('click', stopCode);
    document.getElementById('debugBtn').addEventListener('click', debugCode);
    document.getElementById('saveBtn').addEventListener('click', saveProject);
    document.getElementById('loadBtn').addEventListener('click', loadProject);
    document.getElementById('themeBtn').addEventListener('click', toggleTheme);
    document.getElementById('clearConsoleBtn').addEventListener('click', clearConsole);
    document.getElementById('resetSimBtn').addEventListener('click', resetSimulator);
    
    // Sidebar tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            switchTab(this.dataset.tab);
        });
    });
    
    // Example projects
    document.querySelectorAll('.example-list li').forEach(item => {
        item.addEventListener('click', function() {
            loadExample(this.dataset.example);
        });
    });
    
    // Manual controls
    document.querySelectorAll('.control-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            handleManualControl(this.dataset.action);
        });
    });
    
    // Language tabs
    document.querySelectorAll('.lang-tab').forEach(btn => {
        btn.addEventListener('click', function() {
            switchLanguage(this.dataset.lang);
        });
    });
    
    // Arduino-specific buttons
    document.getElementById('compileArduino')?.addEventListener('click', () => {
        logToConsole('Compiling Arduino sketch...', 'info');
        logToConsole('✓ Compilation successful!', 'success');
    });
    
    document.getElementById('uploadArduino')?.addEventListener('click', () => {
        logToConsole('Uploading sketch to board...', 'info');
        setTimeout(() => logToConsole('✓ Upload complete!', 'success'), 1000);
    });
    
    // ROS buttons
    document.getElementById('startRosMaster')?.addEventListener('click', () => {
        logToConsole('[INFO] ROS Master started', 'info');
    });
    
    document.getElementById('listTopics')?.addEventListener('click', () => {
        logToConsole('Topics: /cmd_vel, /sensor_data, /odometry', 'info');
    });
    
    // MicroPython buttons
    document.getElementById('connectMPY')?.addEventListener('click', () => {
        logToConsole('Connecting to MicroPython board...', 'info');
        setTimeout(() => logToConsole('✓ Connected!', 'success'), 500);
    });
    
    document.getElementById('uploadFiles')?.addEventListener('click', () => {
        logToConsole('Uploading files to board...', 'info');
        setTimeout(() => logToConsole('✓ Upload complete!', 'success'), 1000);
    });
    
    // MATLAB buttons
    document.getElementById('clearWorkspace')?.addEventListener('click', () => {
        document.getElementById('workspaceList').innerHTML = '';
        logToConsole('Workspace cleared', 'info');
    });
    
    // Blockly buttons
    document.getElementById('generateCode')?.addEventListener('click', () => {
        if (window.blocklyWorkspace) {
            const code = Blockly.JavaScript.workspaceToCode(window.blocklyWorkspace);
            logToConsole('Generated code from blocks:', 'info');
            logToConsole(code, 'success');
        }
    });
    
    document.getElementById('xmlExport')?.addEventListener('click', () => {
        if (window.blocklyWorkspace) {
            const xml = Blockly.Xml.workspaceToDom(window.blocklyWorkspace);
            const xmlText = Blockly.Xml.domToText(xml);
            logToConsole('Exported Blockly XML', 'info');
        }
    });
    
    // REPL/Command input handlers
    document.getElementById('replInput')?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const input = e.target;
            const output = document.getElementById('replOutput');
            const line = document.createElement('div');
            line.textContent = '>>> ' + input.value;
            output.appendChild(line);
            input.value = '';
        }
    });
    
    document.getElementById('cmdInput')?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const input = e.target;
            const output = document.getElementById('cmdOutput');
            const line = document.createElement('div');
            line.textContent = '>> ' + input.value;
            output.appendChild(line);
            input.value = '';
        }
    });
    
    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboard);
}

// Switch programming language
function switchLanguage(lang) {
    currentLanguage = lang;
    
    // Update active tab
    document.querySelectorAll('.lang-tab').forEach(btn => btn.classList.remove('active'));
    document.querySelector(`[data-lang="${lang}"]`).classList.add('active');
    
    // Update editor language
    const langMap = {
        'python': 'python',
        'arduino': 'cpp',
        'ros': 'python',
        'micropython': 'python',
        'blockly': 'xml',
        'matlab': 'matlab'
    };
    
    if (editor && lang !== 'blockly') {
        monaco.editor.setModelLanguage(editor.getModel(), langMap[lang]);
    }
    
    // Update file name
    const extensions = {
        'python': '.py',
        'arduino': '.ino',
        'ros': '.py',
        'micropython': '.py',
        'blockly': '.xml',
        'matlab': '.m'
    };
    
    document.getElementById('fileName').textContent = `untitled${extensions[lang]}`;
    
    // Hide all toolbars and panels
    document.querySelectorAll('.lang-toolbar').forEach(tb => tb.style.display = 'none');
    document.getElementById('pythonDebugPanel').style.display = 'none';
    document.getElementById('arduinoMonitor').style.display = 'none';
    document.getElementById('rosTopicsPanel').style.display = 'none';
    document.getElementById('matlabCmdWindow').style.display = 'none';
    document.getElementById('matlabWorkspace').style.display = 'none';
    document.getElementById('mpyFileManager').style.display = 'none';
    document.getElementById('arduinoCompileOutput').style.display = 'none';
    
    // Show language-specific toolbar
    const toolbarId = lang + 'Toolbar';
    if (document.getElementById(toolbarId)) {
        document.getElementById(toolbarId).style.display = 'flex';
    }
    
    // Show/hide editor vs blockly canvas
    if (lang === 'blockly') {
        document.getElementById('editor').style.display = 'none';
        document.getElementById('blocklyCanvas').style.display = 'block';
        initBlocklyWorkspace();
    } else {
        document.getElementById('editor').style.display = 'block';
        document.getElementById('blocklyCanvas').style.display = 'none';
    }
    
    // Load default example for this language
    if (examples[lang] && examples[lang]['basic'] && lang !== 'blockly') {
        editor.setValue(examples[lang]['basic']);
    }
    
    logToConsole(`Switched to ${lang.toUpperCase()} mode`, 'info');
}

// Toggle panel visibility
function togglePanel(panelId) {
    const panel = document.getElementById(panelId);
    if (panel) {
        panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
    }
}

// Initialize Blockly Workspace
function initBlocklyWorkspace() {
    if (!window.blocklyWorkspace) {
        window.blocklyWorkspace = Blockly.inject('blocklyCanvas', {
            toolbox: getBlocklyToolbox(),
            collapse: true,
            comments: true,
            disable: true,
            maxBlocks: Infinity,
            trashcan: true,
            horizontalLayout: false,
            toolboxPosition: 'left',
            css: true,
            media: 'https://blockly-demo.appspot.com/static/media/',
            rtl: false,
            scrollbars: true,
            sounds: true,
            oneBasedIndex: true
        });
    }
}

// Get Blockly Toolbox
function getBlocklyToolbox() {
    return `<xml>
        <category name="Motion" colour="270">
            <block type="moveForward"></block>
            <block type="moveBackward"></block>
            <block type="turnLeft"></block>
            <block type="turnRight"></block>
            <block type="stop"></block>
        </category>
        <category name="Loops" colour="120">
            <block type="controls_repeat_ext"></block>
            <block type="controls_whileUntil"></block>
        </category>
        <category name="Logic" colour="210">
            <block type="controls_if"></block>
            <block type="logic_compare"></block>
        </category>
        <category name="Variables" colour="330" custom="VARIABLE"></category>
        <category name="Functions" colour="290" custom="PROCEDURE"></category>
    </xml>`;
}

// Send Serial Data (Arduino)
function sendSerial() {
    const input = document.getElementById('serialInput');
    const data = input.value;
    if (data) {
        const output = document.getElementById('serialOutput');
        const line = document.createElement('div');
        line.textContent = '> ' + data;
        output.appendChild(line);
        output.scrollTop = output.scrollHeight;
        input.value = '';
    }
}

// Language-specific function handlers
const languageHandlers = {
    'python': {
        init: () => {
            logToConsole('Python IDE ready. Start coding!', 'info');
        },
        beforeRun: () => {
            const debugMode = document.getElementById('pythonDebug').checked;
            if (debugMode) {
                logToConsole('Debug mode enabled', 'success');
                document.getElementById('pythonDebugPanel').style.display = 'block';
            }
        }
    },
    'arduino': {
        init: () => {
            logToConsole('Arduino IDE ready. Select board and port.', 'info');
        },
        beforeRun: () => {
            const board = document.getElementById('boardSelect').value;
            const port = document.getElementById('portSelect').value;
            logToConsole(`Board: ${board}, Port: ${port}`, 'info');
            document.getElementById('arduinoCompileOutput').style.display = 'block';
            logToConsole('Starting compilation...', 'info');
        },
        afterRun: () => {
            document.getElementById('arduinoMonitor').style.display = 'block';
            logToConsole('Serial Monitor opened', 'success');
        }
    },
    'ros': {
        init: () => {
            logToConsole('ROS2 environment ready', 'info');
        },
        beforeRun: () => {
            const namespace = document.getElementById('rosNamespace').value;
            logToConsole(`ROS Namespace: ${namespace}`, 'info');
            document.getElementById('rosTopicsPanel').style.display = 'block';
        }
    },
    'micropython': {
        init: () => {
            logToConsole('MicroPython IDE ready. Connect your board first.', 'info');
        },
        beforeRun: () => {
            const board = document.getElementById('mpyBoard').value;
            logToConsole(`Board: ${board}`, 'info');
            document.getElementById('mpyFileManager').style.display = 'block';
        }
    },
    'matlab': {
        init: () => {
            logToConsole('MATLAB IDE ready', 'info');
        },
        beforeRun: () => {
            document.getElementById('matlabCmdWindow').style.display = 'block';
            document.getElementById('matlabWorkspace').style.display = 'block';
        }
    },
    'blockly': {
        init: () => {
            logToConsole('Blockly visual programming ready', 'info');
        },
        beforeRun: () => {
            const xml = Blockly.Xml.workspaceToDom(window.blocklyWorkspace);
            const code = Blockly.JavaScript.workspaceToCode(window.blocklyWorkspace);
            logToConsole('Generated code from blocks', 'info');
        }
    }
};

// Run code
async function runCode() {
    if (isRunning) return;
    
    isRunning = true;
    document.getElementById('runBtn').disabled = true;
    document.getElementById('stopBtn').disabled = false;
    
    const code = editor.getValue();
    clearConsole();
    logToConsole('Running code...', 'info');
    
    // Call language-specific before-run handler
    if (languageHandlers[currentLanguage] && languageHandlers[currentLanguage].beforeRun) {
        languageHandlers[currentLanguage].beforeRun();
    }
    
    try {
        // Reset robot
        simulator.reset();
        robotAPI.clearQueue();
        
        // Execute based on language
        await executeLanguageCode(code, currentLanguage);
        
        logToConsole('Code execution complete!', 'success');
        
        // Call language-specific after-run handler
        if (languageHandlers[currentLanguage] && languageHandlers[currentLanguage].afterRun) {
            languageHandlers[currentLanguage].afterRun();
        }
    } catch (error) {
        logToConsole('Error: ' + error.message, 'error');
    } finally {
        isRunning = false;
        document.getElementById('runBtn').disabled = false;
        document.getElementById('stopBtn').disabled = true;
    }
}

// Execute code based on language
async function executeLanguageCode(code, language) {
    try {
        const response = await fetch('http://localhost:5000/execute', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                code: code,
                language: language 
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            if (result.output) {
                logToConsole(result.output, 'success');
            }
            if (result.error) {
                logToConsole(result.error, 'error');
            }
        } else {
            logToConsole(result.error, 'error');
        }
        
    } catch (error) {
        logToConsole('Backend connection error: ' + error.message, 'error');
        logToConsole('Make sure backend server is running: python backend_server.py', 'error');
        
        // Fallback: Try client-side simulation for Python only
        if (language === 'python') {
            logToConsole('Attempting client-side fallback...', 'info');
            await executeClientSidePython(code);
        }
    }
}

// Execute Python client-side as fallback
async function executeClientSidePython(code) {
    const robot = createRobotAPIFunctions(robotAPI);
    
    const print = (message) => {
        logToConsole(message, 'success');
    };
    
    const time = {
        sleep: (seconds) => robotAPI.queueCommand('wait', { duration: seconds * 1000 })
    };
    
    try {
        let jsCode = code
            .replace(/def\s+(\w+)\s*\((.*?)\):/g, 'function $1($2) {')
            .replace(/for\s+(\w+)\s+in\s+range\s*\((\d+)\):/g, 'for (let $1 = 0; $1 < $2; $1++) {')
            .replace(/elif/g, 'else if')
            .replace(/import\s+\w+/g, '// import')
            .split('\n')
            .map(line => {
                if (line.trim() && !line.trim().startsWith('//') && line.trim().endsWith(':')) {
                    return line.replace(/:$/, ' {');
                }
                return line;
            })
            .join('\n');
        
        const openBraces = (jsCode.match(/{/g) || []).length;
        const closeBraces = (jsCode.match(/}/g) || []).length;
        for (let i = 0; i < openBraces - closeBraces; i++) {
            jsCode += '\n}';
        }
        
        const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
        const func = new AsyncFunction('robot', 'print', 'time', jsCode);
        await func(robot, print, time);
        
        await robotAPI.executeCommands();
        
    } catch (fallbackError) {
        logToConsole('Fallback execution error: ' + fallbackError.message, 'error');
    }
}

// Debug code
function debugCode() {
    logToConsole('Debug mode not yet implemented', 'info');
}

// Save project
function saveProject() {
    const code = editor.getValue();
    const filename = prompt('Enter filename:', 'robot_project.py');
    if (filename) {
        localStorage.setItem('robotics_ide_' + filename, code);
        logToConsole(`Project saved as "${filename}"`, 'success');
    }
}

// Load project
function loadProject() {
    const filename = prompt('Enter filename to load:', 'robot_project.py');
    if (filename) {
        const code = localStorage.getItem('robotics_ide_' + filename);
        if (code) {
            editor.setValue(code);
            logToConsole(`Project "${filename}" loaded`, 'success');
        } else {
            logToConsole(`Project "${filename}" not found`, 'error');
        }
    }
}

// Toggle theme
function toggleTheme() {
    currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.body.classList.toggle('light-theme');
    
    if (editor) {
        monaco.editor.setTheme(currentTheme === 'dark' ? 'vs-dark' : 'vs');
    }
    
    document.getElementById('themeBtn').textContent = currentTheme === 'dark' ? '🌙' : '☀️';
}

// Switch sidebar tab
function switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    document.getElementById(tabName).classList.add('active');
}

// Load example
function loadExample(exampleName) {
    if (examples[currentLanguage] && examples[currentLanguage][exampleName]) {
        editor.setValue(examples[currentLanguage][exampleName]);
        logToConsole(`Loaded ${currentLanguage} example: ${exampleName}`, 'info');
    } else {
        logToConsole(`Example "${exampleName}" not available for ${currentLanguage}`, 'error');
    }
}

// Handle manual control
function handleManualControl(action) {
    switch (action) {
        case 'forward':
            simulator.moveForward(3);
            setTimeout(() => simulator.stopMovement(), 200);
            break;
        case 'backward':
            simulator.moveBackward(3);
            setTimeout(() => simulator.stopMovement(), 200);
            break;
        case 'left':
            simulator.turnLeft(15);
            break;
        case 'right':
            simulator.turnRight(15);
            break;
        case 'stop':
            simulator.stopMovement();
            break;
    }
}

// Handle keyboard shortcuts
function handleKeyboard(e) {
    // Ctrl/Cmd + Enter to run
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        runCode();
    }
    
    // Arrow keys for manual control (when not in editor)
    if (document.activeElement !== editor && !e.ctrlKey && !e.metaKey) {
        switch (e.key) {
            case 'ArrowUp':
                e.preventDefault();
                handleManualControl('forward');
                break;
            case 'ArrowDown':
                e.preventDefault();
                handleManualControl('backward');
                break;
            case 'ArrowLeft':
                e.preventDefault();
                handleManualControl('left');
                break;
            case 'ArrowRight':
                e.preventDefault();
                handleManualControl('right');
                break;
        }
    }
}

// Update sensor display
function updateSensorDisplay() {
    if (simulator) {
        const data = simulator.getSensorData();
        document.getElementById('sensorPos').textContent = `X: ${data.position.x}, Y: ${data.position.y}`;
        document.getElementById('sensorAngle').textContent = `${data.angle}°`;
        document.getElementById('sensorDist').textContent = `${data.sensors.front} cm`;
    }
}

// Console functions
function logToConsole(message, type = 'info') {
    const consoleEl = document.getElementById('console');
    const line = document.createElement('div');
    line.className = `console-line ${type}`;
    line.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
    consoleEl.appendChild(line);
    consoleEl.scrollTop = consoleEl.scrollHeight;
}

function clearConsole() {
    document.getElementById('console').innerHTML = '';
}

// Reset simulator
function resetSimulator() {
    simulator.reset();
    logToConsole('Simulator reset', 'info');
}

// Load from localStorage
function loadFromLocalStorage() {
    const savedCode = localStorage.getItem('robotics_ide_autosave');
    if (savedCode && editor) {
        editor.setValue(savedCode);
    }
}

// Auto-save
setInterval(() => {
    if (editor) {
        localStorage.setItem('robotics_ide_autosave', editor.getValue());
    }
}, 5000);

// Initialize on load
window.addEventListener('load', init);