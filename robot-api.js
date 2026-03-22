// Robot API for Python code execution
class RobotAPI {
    constructor(simulator) {
        this.simulator = simulator;
        this.commandQueue = [];
        this.isExecuting = false;
    }
    
    // Queue a command
    queueCommand(command, params = {}) {
        this.commandQueue.push({ command, params });
    }
    
    // Execute commands from queue
    async executeCommands() {
        this.isExecuting = true;
        
        while (this.commandQueue.length > 0) {
            const { command, params } = this.commandQueue.shift();
            
            switch (command) {
                case 'move_forward':
                    this.simulator.moveForward(params.speed || 3);
                    await this.wait(params.duration || 100);
                    break;
                    
                case 'move_backward':
                    this.simulator.moveBackward(params.speed || 3);
                    await this.wait(params.duration || 100);
                    break;
                    
                case 'turn_left':
                    this.simulator.turnLeft(params.degrees || 90);
                    await this.wait(params.duration || 50);
                    break;
                    
                case 'turn_right':
                    this.simulator.turnRight(params.degrees || 90);
                    await this.wait(params.duration || 50);
                    break;
                    
                case 'stop':
                    this.simulator.stopMovement();
                    break;
                    
                case 'wait':
                    await this.wait(params.duration || 1000);
                    break;
            }
        }
        
        this.isExecuting = false;
    }
    
    wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    clearQueue() {
        this.commandQueue = [];
    }
    
    getSensorData() {
        return this.simulator.getSensorData();
    }
}

// Python-like API wrapper functions
function createRobotAPIFunctions(robotAPI) {
    return {
        move_forward: (speed = 3, duration = 100) => {
            robotAPI.queueCommand('move_forward', { speed, duration });
        },
        
        move_backward: (speed = 3, duration = 100) => {
            robotAPI.queueCommand('move_backward', { speed, duration });
        },
        
        turn_left: (degrees = 90, duration = 50) => {
            robotAPI.queueCommand('turn_left', { degrees, duration });
        },
        
        turn_right: (degrees = 90, duration = 50) => {
            robotAPI.queueCommand('turn_right', { degrees, duration });
        },
        
        stop: () => {
            robotAPI.queueCommand('stop');
        },
        
        wait: (duration = 1000) => {
            robotAPI.queueCommand('wait', { duration });
        },
        
        get_sensor_data: () => {
            return robotAPI.getSensorData();
        }
    };
}
