import fs from 'fs';
import path from 'path';

const LOG_DIR = path.join(process.cwd(), 'logs');
const SENSOR_LOG = path.join(LOG_DIR, 'sensor_logs.json');
const ALERT_LOG = path.join(LOG_DIR, 'alert_logs.json');

// Ensure directory and files exist
if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

function initLogFile(filePath: string) {
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify([], null, 2));
  }
}

initLogFile(SENSOR_LOG);
initLogFile(ALERT_LOG);

function readLogFile(filePath: string) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8') || '[]');
  } catch {
    const backupPath = `${filePath}.corrupt-${Date.now()}`;
    try {
      fs.renameSync(filePath, backupPath);
    } catch {
      // If Windows has the file locked, overwrite it below and keep the app running.
    }
    fs.writeFileSync(filePath, JSON.stringify([], null, 2));
    return [];
  }
}

export function logSensor(data: any) {
  try {
    const logs = readLogFile(SENSOR_LOG);
    logs.unshift(data);
    if (logs.length > 1000) logs.length = 1000;
    fs.writeFileSync(SENSOR_LOG, JSON.stringify(logs, null, 2));
  } catch (error) {
    console.error('Error writing sensor log:', error);
  }
}

export function logAlert(data: any) {
  try {
    const logs = readLogFile(ALERT_LOG);
    logs.unshift(data);
    if (logs.length > 300) logs.length = 300;
    fs.writeFileSync(ALERT_LOG, JSON.stringify(logs, null, 2));
  } catch (error) {
    console.error('Error writing alert log:', error);
  }
}

export function clearLogs() {
  fs.writeFileSync(SENSOR_LOG, JSON.stringify([], null, 2));
  fs.writeFileSync(ALERT_LOG, JSON.stringify([], null, 2));
}

export function getSensorLogs() {
  return readLogFile(SENSOR_LOG);
}

export function getAlertLogs() {
  return readLogFile(ALERT_LOG);
}
