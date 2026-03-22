# Robotics IDE

A comprehensive web-based IDE for robotics programming with Python support.

## Features

- 🎨 **Monaco Editor**: Professional code editor with syntax highlighting
- 🤖 **Robot Simulator**: Real-time 2D robot visualization with physics
- 📊 **Sensor Visualization**: Live sensor data and distance measurements
- 🎮 **Manual Control**: Joystick-style controls for testing
- 📚 **Examples**: Pre-built projects (line follower, obstacle avoidance, maze solver)
- 🎓 **Tutorials**: Learn robot programming step-by-step
- 🌙 **Theme Toggle**: Dark/light mode support
- 💾 **Save/Load**: Project management with localStorage

## Getting Started

1. Open `index.html` in a modern web browser
2. Select an example from the sidebar or write your own code
3. Click "Run" or press Ctrl+Enter to execute
4. Watch your robot move in the simulator!

## Robot API

```python
# Movement
robot.move_forward(speed=3, duration=1000)
robot.move_backward(speed=3, duration=1000)
robot.turn_left(degrees=90, duration=50)
robot.turn_right(degrees=90, duration=50)
robot.stop()

# Sensors
data = robot.get_sensor_data()
# Returns: {'position': {'x': 300, 'y': 300}, 'angle': 0, 'sensors': {'front': 150, 'left': 100, 'right': 100}}

# Timing
robot.wait(duration=1000)  # Wait in milliseconds
```

## Keyboard Shortcuts

- **Ctrl/Cmd + Enter**: Run code
- **Arrow Keys**: Manual robot control (when not editing)

## Examples Included

1. **Basic Movement**: Learn fundamental robot commands
2. **Line Follower**: Follow a path using sensors
3. **Obstacle Avoidance**: Navigate around obstacles
4. **Maze Solver**: Wall-following algorithm
5. **Sensor Demo**: Explore all sensor capabilities

## Technical Stack

- **Frontend**: HTML5, CSS3, JavaScript
- **Editor**: Monaco Editor (VS Code's editor engine)
- **Graphics**: HTML5 Canvas 2D
- **Storage**: LocalStorage API

## Browser Requirements

- Chrome, Firefox, Safari, or Edge (latest versions)
- JavaScript enabled
- LocalStorage enabled for save/load features

## Future Enhancements

- Python backend for real code execution (Flask + WebSockets)
- Step-through debugger
- Breakpoint support
- Variable inspector
- 3D simulator (Three.js)
- More robot types
- Multiplayer mode
- Code challenges

## License

MIT License - Feel free to use and modify!
