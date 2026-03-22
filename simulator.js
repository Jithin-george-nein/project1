// Robot Simulator Class
class RobotSimulator {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        
        // Robot state
        this.robot = {
            x: 300,
            y: 300,
            angle: 0,
            speed: 0,
            size: 30,
            maxSpeed: 5,
            color: '#4ec9b0'
        };
        
        // Obstacles
        this.obstacles = [
            { x: 150, y: 150, width: 100, height: 20 },
            { x: 400, y: 200, width: 20, height: 150 },
            { x: 200, y: 400, width: 150, height: 20 },
            { x: 100, y: 500, width: 80, height: 80 }
        ];
        
        // Walls (maze)
        this.walls = [];
        
        // Sensor data
        this.sensorData = {
            distanceFront: 0,
            distanceLeft: 0,
            distanceRight: 0
        };
        
        // Animation
        this.animationId = null;
        this.isRunning = false;
        
        this.reset();
        this.draw();
    }
    
    reset() {
        this.robot.x = 300;
        this.robot.y = 300;
        this.robot.angle = 0;
        this.robot.speed = 0;
        this.updateSensors();
        this.draw();
    }
    
    start() {
        if (!this.isRunning) {
            this.isRunning = true;
            this.animate();
        }
    }
    
    stop() {
        this.isRunning = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
    }
    
    animate() {
        if (!this.isRunning) return;
        
        this.update();
        this.draw();
        
        this.animationId = requestAnimationFrame(() => this.animate());
    }
    
    update() {
        // Update position based on speed and angle
        const radians = (this.robot.angle - 90) * Math.PI / 180;
        
        const newX = this.robot.x + Math.cos(radians) * this.robot.speed;
        const newY = this.robot.y + Math.sin(radians) * this.robot.speed;
        
        // Check collisions
        if (!this.checkCollision(newX, newY)) {
            this.robot.x = newX;
            this.robot.y = newY;
        } else {
            this.robot.speed = 0;
        }
        
        // Keep robot in bounds
        this.robot.x = Math.max(this.robot.size, Math.min(this.canvas.width - this.robot.size, this.robot.x));
        this.robot.y = Math.max(this.robot.size, Math.min(this.canvas.height - this.robot.size, this.robot.y));
        
        // Update sensors
        this.updateSensors();
        
        // Friction
        this.robot.speed *= 0.98;
    }
    
    checkCollision(x, y) {
        // Check obstacles
        for (const obstacle of this.obstacles) {
            if (x + this.robot.size > obstacle.x &&
                x - this.robot.size < obstacle.x + obstacle.width &&
                y + this.robot.size > obstacle.y &&
                y - this.robot.size < obstacle.y + obstacle.height) {
                return true;
            }
        }
        
        // Check walls
        for (const wall of this.walls) {
            if (x + this.robot.size > wall.x &&
                x - this.robot.size < wall.x + wall.width &&
                y + this.robot.size > wall.y &&
                y - this.robot.size < wall.y + wall.height) {
                return true;
            }
        }
        
        return false;
    }
    
    updateSensors() {
        // Calculate distance to nearest obstacle in front, left, right
        this.sensorData.distanceFront = this.getDistanceInDirection(this.robot.angle);
        this.sensorData.distanceLeft = this.getDistanceInDirection(this.robot.angle - 90);
        this.sensorData.distanceRight = this.getDistanceInDirection(this.robot.angle + 90);
    }
    
    getDistanceInDirection(angle) {
        const radians = (angle - 90) * Math.PI / 180;
        const stepSize = 5;
        const maxDistance = 200;
        
        for (let dist = 0; dist < maxDistance; dist += stepSize) {
            const x = this.robot.x + Math.cos(radians) * dist;
            const y = this.robot.y + Math.sin(radians) * dist;
            
            // Check if out of bounds
            if (x < 0 || x > this.canvas.width || y < 0 || y > this.canvas.height) {
                return dist;
            }
            
            // Check obstacles
            for (const obstacle of this.obstacles) {
                if (x > obstacle.x && x < obstacle.x + obstacle.width &&
                    y > obstacle.y && y < obstacle.y + obstacle.height) {
                    return dist;
                }
            }
            
            // Check walls
            for (const wall of this.walls) {
                if (x > wall.x && x < wall.x + wall.width &&
                    y > wall.y && y < wall.y + wall.height) {
                    return dist;
                }
            }
        }
        
        return maxDistance;
    }
    
    draw() {
        // Clear canvas
        this.ctx.fillStyle = '#1a1a1a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw grid
        this.drawGrid();
        
        // Draw obstacles
        this.ctx.fillStyle = '#f48771';
        for (const obstacle of this.obstacles) {
            this.ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
        }
        
        // Draw walls
        this.ctx.fillStyle = '#666666';
        for (const wall of this.walls) {
            this.ctx.fillRect(wall.x, wall.y, wall.width, wall.height);
        }
        
        // Draw sensor rays
        this.drawSensorRays();
        
        // Draw robot
        this.drawRobot();
    }
    
    drawGrid() {
        this.ctx.strokeStyle = '#2d2d30';
        this.ctx.lineWidth = 1;
        
        for (let x = 0; x < this.canvas.width; x += 50) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
            this.ctx.stroke();
        }
        
        for (let y = 0; y < this.canvas.height; y += 50) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.canvas.width, y);
            this.ctx.stroke();
        }
    }
    
    drawSensorRays() {
        this.ctx.strokeStyle = 'rgba(78, 201, 176, 0.3)';
        this.ctx.lineWidth = 2;
        
        // Front sensor
        const frontAngle = (this.robot.angle - 90) * Math.PI / 180;
        this.ctx.beginPath();
        this.ctx.moveTo(this.robot.x, this.robot.y);
        this.ctx.lineTo(
            this.robot.x + Math.cos(frontAngle) * this.sensorData.distanceFront,
            this.robot.y + Math.sin(frontAngle) * this.sensorData.distanceFront
        );
        this.ctx.stroke();
        
        // Left sensor
        const leftAngle = (this.robot.angle - 180) * Math.PI / 180;
        this.ctx.beginPath();
        this.ctx.moveTo(this.robot.x, this.robot.y);
        this.ctx.lineTo(
            this.robot.x + Math.cos(leftAngle) * this.sensorData.distanceLeft,
            this.robot.y + Math.sin(leftAngle) * this.sensorData.distanceLeft
        );
        this.ctx.stroke();
        
        // Right sensor
        const rightAngle = (this.robot.angle) * Math.PI / 180;
        this.ctx.beginPath();
        this.ctx.moveTo(this.robot.x, this.robot.y);
        this.ctx.lineTo(
            this.robot.x + Math.cos(rightAngle) * this.sensorData.distanceRight,
            this.robot.y + Math.sin(rightAngle) * this.sensorData.distanceRight
        );
        this.ctx.stroke();
    }
    
    drawRobot() {
        this.ctx.save();
        this.ctx.translate(this.robot.x, this.robot.y);
        this.ctx.rotate(this.robot.angle * Math.PI / 180);
        
        // Robot body
        this.ctx.fillStyle = this.robot.color;
        this.ctx.fillRect(-this.robot.size / 2, -this.robot.size / 2, this.robot.size, this.robot.size);
        
        // Direction indicator
        this.ctx.fillStyle = '#dcdcaa';
        this.ctx.beginPath();
        this.ctx.moveTo(this.robot.size / 2, 0);
        this.ctx.lineTo(this.robot.size / 2 - 10, -5);
        this.ctx.lineTo(this.robot.size / 2 - 10, 5);
        this.ctx.closePath();
        this.ctx.fill();
        
        this.ctx.restore();
    }
    
    // Control methods
    moveForward(speed = 3) {
        this.robot.speed = Math.min(speed, this.robot.maxSpeed);
    }
    
    moveBackward(speed = 3) {
        this.robot.speed = -Math.min(speed, this.robot.maxSpeed);
    }
    
    turnLeft(degrees = 5) {
        this.robot.angle -= degrees;
    }
    
    turnRight(degrees = 5) {
        this.robot.angle += degrees;
    }
    
    stopMovement() {
        this.robot.speed = 0;
    }
    
    getSensorData() {
        return {
            position: { x: Math.round(this.robot.x), y: Math.round(this.robot.y) },
            angle: Math.round(this.robot.angle),
            sensors: {
                front: Math.round(this.sensorData.distanceFront),
                left: Math.round(this.sensorData.distanceLeft),
                right: Math.round(this.sensorData.distanceRight)
            }
        };
    }
    
    setObstacles(obstacles) {
        this.obstacles = obstacles;
        this.draw();
    }
    
    setWalls(walls) {
        this.walls = walls;
        this.draw();
    }
}
