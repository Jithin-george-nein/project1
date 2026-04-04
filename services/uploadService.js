const { spawn } = require('child_process');
const path = require('path');

let wsCallback = null;

function setWSCallback(callback) {
  wsCallback = callback;
}

async function upload(port, board, tempDir, arduinoCliPath, serialService) {
  return new Promise((resolve, reject) => {
    try {
      const sketchDir = path.join(tempDir, 'sketch');

      console.log(`[Upload] Starting upload to ${port}...`);

      // Close serial port before upload
      if (serialService && serialService.isPortOpen()) {
        serialService.closePort().then(() => {
          doUpload();
        });
      } else {
        doUpload();
      }

      function doUpload() {
        if (wsCallback) {
          wsCallback({
            type: 'upload_log',
            data: 'Uploading sketch...'
          });
        }

        // Spawn arduino-cli upload
        const uploadCmd = spawn(arduinoCliPath, [
          'upload',
          '-p', port,
          '--fqbn', board,
          sketchDir
        ]);

        let totalOutput = '';
        let progress = 0;

        uploadCmd.stdout.on('data', (data) => {
          const output = data.toString();
          totalOutput += output;
          console.log('[Upload STDOUT]', output);

          // Parse avrdude progress
          // Lines like: "Writing | ############################################# | 100% 1.23s"
          const progressMatch = output.match(/\| (\d+)%/);
          if (progressMatch) {
            progress = parseInt(progressMatch[1]);
            
            if (wsCallback) {
              wsCallback({
                type: 'upload_progress',
                data: { percent: progress }
              });
            }
          }

          if (wsCallback) {
            wsCallback({
              type: 'upload_log',
              data: output.trim()
            });
          }
        });

        uploadCmd.stderr.on('data', (data) => {
          const output = data.toString();
          totalOutput += output;
          console.log('[Upload STDERR]', output);

          // Also check stderr for progress
          const progressMatch = output.match(/\| (\d+)%/);
          if (progressMatch) {
            progress = parseInt(progressMatch[1]);
            
            if (wsCallback) {
              wsCallback({
                type: 'upload_progress',
                data: { percent: progress }
              });
            }
          }

          if (wsCallback) {
            wsCallback({
              type: 'upload_log',
              data: output.trim()
            });
          }
        });

        uploadCmd.on('close', (code) => {
          if (code === 0) {
            console.log('[Upload OK]');

            if (wsCallback) {
              wsCallback({
                type: 'upload_ok',
                data: 'Upload successful'
              });
            }

            // Reopen serial port after upload
            setTimeout(() => {
              if (serialService) {
                // Port info would need to be stored, for now just indicate ready
                console.log('[Upload] Serial port ready to reconnect');
              }
            }, 1000);

            resolve({
              success: true,
              message: 'Upload complete'
            });
          } else {
            console.log(`[Upload FAILED] Exit code: ${code}`);

            let errorMsg = 'Upload failed';
            if (totalOutput.includes('port not found')) {
              errorMsg = 'Port not found or device not responding';
            } else if (totalOutput.includes('permission denied')) {
              errorMsg = 'Permission denied - try running as admin';
            } else if (totalOutput.includes('FTDI device')) {
              errorMsg = 'FTDI device error - check USB connection';
            }

            if (wsCallback) {
              wsCallback({
                type: 'upload_err',
                data: errorMsg
              });
            }

            reject({
              success: false,
              message: errorMsg
            });
          }
        });

        uploadCmd.on('error', (err) => {
          console.error('[Upload Error]', err.message);

          if (wsCallback) {
            wsCallback({
              type: 'upload_err',
              data: err.message
            });
          }

          reject({
            success: false,
            message: err.message
          });
        });
      }

    } catch (err) {
      console.error('[Upload Exception]', err.message);
      reject({
        success: false,
        message: err.message
      });
    }
  });
}

module.exports = {
  upload,
  setWSCallback
};
