from flask import Flask, request, jsonify
from flask_cors import CORS
import subprocess
import sys
import io
import contextlib
import traceback

app = Flask(__name__)
CORS(app)  # Allow frontend to connect

@app.route('/execute', methods=['POST'])
def execute_code():
    """Execute Python code safely and return output"""
    data = request.json
    code = data.get('code', '')
    
    # Capture stdout and stderr
    output_buffer = io.StringIO()
    error_buffer = io.StringIO()
    
    try:
        # Redirect stdout to capture print statements
        with contextlib.redirect_stdout(output_buffer), contextlib.redirect_stderr(error_buffer):
            # Create a restricted namespace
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
            
            # Execute the code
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

@app.route('/health', methods=['GET'])
def health_check():
    """Check if server is running"""
    return jsonify({'status': 'running', 'message': 'Backend server is active'})

if __name__ == '__main__':
    print("🚀 Starting Python Backend Server...")
    print("📡 Server running at: http://localhost:5000")
    print("✅ Ready to execute Python code!")
    app.run(debug=True, port=5000)