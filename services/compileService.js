const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

let wsCallback = null;

function setWSCallback(callback) {
  wsCallback = callback;
}

async function compile(code, board, arduinoCliPath, tempDir) {
  return new Promise((resolve, reject) => {
    try {
      // Create temp sketch directory if not exists
      const sketchDir = path.join(tempDir, 'sketch');
      const sketchFile = path.join(sketchDir, 'sketch.ino');

      if (!fs.existsSync(sketchDir)) {
        fs.mkdirSync(sketchDir, { recursive: true });
      }

      // Write code to file
      fs.writeFileSync(sketchFile, code, 'utf-8');
      console.log(`[Compile] Wrote sketch to ${sketchFile}`);

      // Send initial log
      if (wsCallback) {
        wsCallback({
          type: 'compile_log',
          data: `Compiling for ${board}...`
        });
      }

      // Spawn arduino-cli compile process
      const compileCmd = spawn(arduinoCliPath, [
        'compile',
        '--fqbn', board,
        '--output-dir', sketchDir,
        sketchDir
      ]);

      let stderrOutput = '';
      let stdoutOutput = '';
      let errorLine = null;
      let errorMessage = '';

      // Handle stdout
      compileCmd.stdout.on('data', (data) => {
        const output = data.toString();
        stdoutOutput += output;
        console.log('[Compile STDOUT]', output);
        
        if (wsCallback) {
          wsCallback({
            type: 'compile_log',
            data: output.trim()
          });
        }
      });

      // Handle stderr
      compileCmd.stderr.on('data', (data) => {
        const output = data.toString();
        stderrOutput += output;
        console.log('[Compile STDERR]', output);

        if (wsCallback) {
          wsCallback({
            type: 'compile_log',
            data: output.trim()
          });
        }
      });

      // Handle completion
      compileCmd.on('close', (code) => {
        if (code === 0) {
          // Success
          const hexPath = path.join(sketchDir, 'sketch.ino.hex');
          
          // Get binary size
          let flash = 0;
          let ram = 0;
          const sizeMatch = stdoutOutput.match(/Sketch uses (\d+) bytes of program storage space.*leaves (\d+) bytes for local variables/);
          
          if (sizeMatch) {
            const used = parseInt(sizeMatch[1]);
            const remaining = parseInt(sizeMatch[2]);
            flash = used;
            ram = remaining; // This is a simplification
          }

          console.log(`[Compile OK] Flash: ${flash} bytes`);
          
          if (wsCallback) {
            wsCallback({
              type: 'compile_ok',
              data: { flash, ram, flashMax: 32256, ramMax: 2048 }
            });
          }

          resolve({
            success: true,
            hexPath,
            flash,
            ram
          });
        } else {
          // Error
          let lineNum = null;
          let message = 'Compilation failed';

          // Try to parse error line number and message
          const errorMatch = stderrOutput.match(/sketch\/sketch\.ino:(\d+):\d+: error: (.*?)$/m);
          if (errorMatch) {
            lineNum = parseInt(errorMatch[1]);
            message = errorMatch[2];
          }

          console.log(`[Compile ERROR] Line ${lineNum || '?'}: ${message}`);

          if (wsCallback) {
            wsCallback({
              type: 'compile_err',
              data: { line: lineNum, message }
            });
          }

          reject({
            success: false,
            line: lineNum,
            message
          });
        }
      });

      compileCmd.on('error', (err) => {
        console.error('[Compile Error]', err.message);
        
        if (wsCallback) {
          wsCallback({
            type: 'compile_log',
            data: `Error: ${err.message}`
          });
        }

        reject({
          success: false,
          message: err.message
        });
      });

    } catch (err) {
      console.error('[Compile Exception]', err.message);
      reject({
        success: false,
        message: err.message
      });
    }
  });
}

module.exports = {
  compile,
  setWSCallback
};
