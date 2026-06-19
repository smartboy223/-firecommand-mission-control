import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

interface ThresholdsConfig {
  heart_rate: { warning: number; critical: number };
  body_temp: { warning: number; critical: number };
  co_ppm: { warning: number; critical: number };
  battery: { warning: number; critical: number };
  motion: { no_movement_critical: boolean; fall_critical: boolean };
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const thresholds: ThresholdsConfig = JSON.parse(
  readFileSync(join(__dirname, 'thresholds.json'), 'utf8'),
) as ThresholdsConfig;

export enum AlertLevel {
  WARNING = 'warning',
  CRITICAL = 'critical',
}

export interface Alert {
  level: AlertLevel;
  type: string;
  message: string;
  value: number | string;
  threshold: number | string;
}

export interface FirefighterReading {
  device_id: string;
  name: string;
  heart_rate: number;
  body_temp: number;
  co_ppm: number;
  motion_status: string;
  fall_detected: boolean;
  battery: number;
  rssi: number;
  /** Active incident simulators (toggle multi-select). Empty = healthy baseline. */
  active_modes: string[];
  /** Summary: `normal`, single scenario id, or `multi`. */
  mode: string;
  status: string;
  alerts: Alert[];
  timestamp: string;
  lat: number;
  lng: number;
  /** Simulated LoRa demodulation margin (dB), for command-center display only */
  lora_snr_db: number;
  avatar_id: number;
  systolic: number;
  diastolic: number;
}

export function evaluateFirefighterStatus(reading: FirefighterReading) {
  const alerts: Alert[] = [];

  // Heart Rate
  if (reading.heart_rate >= thresholds.heart_rate.critical) {
    alerts.push({
      level: AlertLevel.CRITICAL,
      type: 'HIGH_HEART_RATE',
      message: 'Critical heart rate detected',
      value: reading.heart_rate,
      threshold: thresholds.heart_rate.critical,
    });
  } else if (reading.heart_rate >= thresholds.heart_rate.warning) {
    alerts.push({
      level: AlertLevel.WARNING,
      type: 'HIGH_HEART_RATE',
      message: 'Elevated heart rate',
      value: reading.heart_rate,
      threshold: thresholds.heart_rate.warning,
    });
  }

  // Body Temperature
  if (reading.body_temp >= thresholds.body_temp.critical) {
    alerts.push({
      level: AlertLevel.CRITICAL,
      type: 'HIGH_TEMP',
      message: 'Critical body temperature',
      value: reading.body_temp,
      threshold: thresholds.body_temp.critical,
    });
  } else if (reading.body_temp >= thresholds.body_temp.warning) {
    alerts.push({
      level: AlertLevel.WARNING,
      type: 'HIGH_TEMP',
      message: 'Elevated body temperature',
      value: reading.body_temp,
      threshold: thresholds.body_temp.warning,
    });
  }

  // CO PPM
  if (reading.co_ppm >= thresholds.co_ppm.critical) {
    alerts.push({
      level: AlertLevel.CRITICAL,
      type: 'HIGH_CO',
      message: 'Dangerous CO levels detected',
      value: reading.co_ppm,
      threshold: thresholds.co_ppm.critical,
    });
  } else if (reading.co_ppm >= thresholds.co_ppm.warning) {
    alerts.push({
      level: AlertLevel.WARNING,
      type: 'HIGH_CO',
      message: 'Elevated CO level',
      value: reading.co_ppm,
      threshold: thresholds.co_ppm.warning,
    });
  }

  // Fall Detection
  if (reading.fall_detected && thresholds.motion.fall_critical) {
    alerts.push({
      level: AlertLevel.CRITICAL,
      type: 'FALL',
      message: 'Fall detected!',
      value: 'YES',
      threshold: 'N/A',
    });
  }

  // No Movement
  if (reading.motion_status === 'no_movement' && thresholds.motion.no_movement_critical) {
    alerts.push({
      level: AlertLevel.CRITICAL,
      type: 'NO_MOVEMENT',
      message: 'Firefighter stationary / No movement',
      value: 'STATIONARY',
      threshold: 'N/A',
    });
  }

  // Battery
  if (reading.battery <= thresholds.battery.critical) {
    alerts.push({
      level: AlertLevel.CRITICAL,
      type: 'LOW_BATTERY',
      message: 'Battery critical',
      value: reading.battery,
      threshold: thresholds.battery.critical,
    });
  } else if (reading.battery <= thresholds.battery.warning) {
    alerts.push({
      level: AlertLevel.WARNING,
      type: 'LOW_BATTERY',
      message: 'Battery low',
      value: reading.battery,
      threshold: thresholds.battery.warning,
    });
  }

  let status = 'normal';
  if (alerts.some((a) => a.level === AlertLevel.CRITICAL)) status = 'critical';
  else if (alerts.some((a) => a.level === AlertLevel.WARNING)) status = 'warning';

  return { status, alerts };
}
