import { evaluateFirefighterStatus, FirefighterReading } from './alertEngine.js';

const DEVICELIST = ['FF-001', 'FF-002', 'FF-003', 'FF-004'];

/** Default mission area + slight random spread so each unit has distinct coordinates (WGS84). */
const OPS_BASE_LAT = 23.5677179;
const OPS_BASE_LNG = 58.167136;

function randomMissionLatLng(): { lat: number; lng: number } {
  return {
    lat: OPS_BASE_LAT + (Math.random() - 0.5) * 0.004,
    lng: OPS_BASE_LNG + (Math.random() - 0.5) * 0.004,
  };
}

let firefighters: FirefighterReading[] = DEVICELIST.map((id, index) => {
  const pos = randomMissionLatLng();
  return {
    device_id: id,
    name: `Firefighter ${index + 1}`,
    heart_rate: 80,
    body_temp: 36.6,
    co_ppm: 5,
    motion_status: 'moving',
    fall_detected: false,
    battery: 100,
    rssi: -70,
    active_modes: [],
    mode: 'normal',
    status: 'normal',
    alerts: [],
    timestamp: new Date().toISOString(),
    lat: pos.lat,
    lng: pos.lng,
    avatar_id: index + 1,
    systolic: 120 + Math.floor(Math.random() * 20),
    diastolic: 80 + Math.floor(Math.random() * 15),
    lora_snr_db: 9.2,
  };
});

const lerp = (current: number, target: number, rate: number) => {
  return current + (target - current) * rate;
};

/** Toy link budget: stronger RSSI → slightly better SNR (command-center simulation only). */
function deriveLoraSnrDb(rssi: number, noiseUnit: number): number {
  const base = 8 + (rssi + 70) * 0.12;
  const v = base + noiseUnit * 2;
  return Math.round(Math.max(-8, Math.min(14, v)) * 10) / 10;
}

type TargetSlice = {
  hr: number;
  temp: number;
  co: number;
  motion: string;
  fall: boolean;
};

const getTargetValues = (mode: string): TargetSlice => {
  switch (mode) {
    case 'high_temperature':
      return { hr: 160, temp: 40.2, co: 30, motion: 'moving', fall: false };
    case 'high_co':
      return { hr: 110, temp: 37.5, co: 140, motion: 'moving', fall: false };
    case 'fall_detected':
      return { hr: 95, temp: 37.0, co: 10, motion: 'fall_detected', fall: true };
    case 'no_movement':
      return { hr: 65, temp: 36.5, co: 5, motion: 'no_movement', fall: false };
    case 'low_battery':
      return { hr: 80, temp: 36.8, co: 5, motion: 'moving', fall: false };
    case 'critical_combo':
      return { hr: 185, temp: 41.0, co: 220, motion: 'no_movement', fall: true };
    case 'normal':
    default:
      return { hr: 80, temp: 36.8, co: 5, motion: 'moving', fall: false };
  }
};

/** Merge several incident scenarios: take most stressful vitals / motion. */
function mergeTargetsFromModes(modes: string[]): TargetSlice {
  const unique = [...new Set(modes.filter((m) => m && m !== 'normal'))];
  if (unique.length === 0) return getTargetValues('normal');
  const parts = unique.map((m) => getTargetValues(m));
  const hr = Math.max(...parts.map((p) => p.hr));
  const temp = Math.max(...parts.map((p) => p.temp));
  const co = Math.max(...parts.map((p) => p.co));
  const fall = parts.some((p) => p.fall);
  let motion: string = 'moving';
  if (parts.some((p) => p.motion === 'fall_detected')) motion = 'fall_detected';
  else if (parts.some((p) => p.motion === 'no_movement')) motion = 'no_movement';
  return { hr, temp, co, motion, fall };
}

function syncModeSummary(ff: FirefighterReading) {
  const base = Array.isArray(ff.active_modes) ? ff.active_modes : [];
  ff.active_modes = [...new Set(base.filter((m) => m && m !== 'normal'))];
  const incident = ff.active_modes;
  if (incident.length === 0) {
    ff.mode = 'normal';
  } else if (incident.length === 1) {
    ff.mode = incident[0];
  } else {
    ff.mode = 'multi';
  }
}

/** Snap vitals to merged scenario targets so alertEngine sees thresholds immediately. */
function snapFirefighterReadings(ff: FirefighterReading) {
  const target = mergeTargetsFromModes(ff.active_modes);
  const noise = () => (Math.random() - 0.5) * 2;

  ff.heart_rate = Math.round(target.hr + noise() * 6);
  ff.body_temp = parseFloat((target.temp + noise() * 0.1).toFixed(1));
  ff.co_ppm = Math.max(0, Math.round(target.co + noise() * 3));
  ff.motion_status = target.motion;
  ff.fall_detected = target.fall;
  ff.timestamp = new Date().toISOString();
  ff.rssi = Math.round(-70 + noise() * 15);
  ff.lora_snr_db = deriveLoraSnrDb(ff.rssi, noise());

  const incidents = ff.active_modes.filter((m) => m !== 'normal');
  if (incidents.includes('low_battery')) {
    ff.battery = parseFloat(Math.min(8, ff.battery).toFixed(2));
  } else if (incidents.length === 0) {
    ff.battery = Math.max(ff.battery, 90);
  }

  ff.systolic = Math.round(target.hr > 120 ? 150 + Math.random() * 30 : 120 + Math.random() * 20);
  ff.diastolic = Math.round(target.hr > 120 ? 95 + Math.random() * 15 : 80 + Math.random() * 10);

  const evaluation = evaluateFirefighterStatus(ff);
  ff.status = evaluation.status;
  ff.alerts = evaluation.alerts;
}

/**
 * Full-roster Random: sort by device_id, assign escalating severity (no shuffle).
 * Scenarios are preserved by the 1 Hz loop until the user changes them; only vitals drift with noise/lerp.
 */
const RANDOM_ESCALATION_LADDER: (string | null)[] = [
  null,
  'low_battery',
  'high_temperature',
  'critical_combo',
];

function ladderModeForPosition(index: number, rosterSize: number): string | null {
  if (rosterSize <= 0) return null;
  if (rosterSize === 1) {
    return RANDOM_ESCALATION_LADDER[1];
  }
  const top = RANDOM_ESCALATION_LADDER.length - 1;
  const step = Math.min(top, index);
  return RANDOM_ESCALATION_LADDER[step];
}

function applyLadderMode(ff: FirefighterReading, mode: string | null) {
  ff.active_modes = mode ? [mode] : [];
  syncModeSummary(ff);
  snapFirefighterReadings(ff);
}

function sortedRoster(): FirefighterReading[] {
  return [...firefighters].sort((a, b) =>
    a.device_id.localeCompare(b.device_id, undefined, { numeric: true })
  );
}

export const applyRandomReading = (deviceId?: string): string | undefined => {
  if (firefighters.length === 0) return undefined;

  const ordered = sortedRoster();

  if (deviceId) {
    const idx = ordered.findIndex((f) => f.device_id === deviceId);
    if (idx < 0) return undefined;
    const pick = firefighters.find((f) => f.device_id === deviceId);
    if (!pick) return undefined;
    applyLadderMode(pick, ladderModeForPosition(idx, ordered.length));
    return pick.device_id;
  }

  const n = ordered.length;
  ordered.forEach((ff, i) => {
    applyLadderMode(ff, ladderModeForPosition(i, n));
  });

  return ordered[n - 1]?.device_id;
};

/** Apply one scenario to the entire roster (gas leak, mass emergency, etc.). */
export const setAllMode = (mode: string) => {
  const m = typeof mode === 'string' ? mode.trim() : '';
  firefighters.forEach((ff) => {
    ff.active_modes = !m || m === 'normal' ? [] : [m];
    syncModeSummary(ff);
    snapFirefighterReadings(ff);
  });
};

export const update = () => {
  firefighters = firefighters.map((ff) => {
    let modes = Array.isArray(ff.active_modes) ? [...ff.active_modes] : [];
    modes = [...new Set(modes.filter((m) => m && m !== 'normal'))];
    if (
      modes.length === 0 &&
      ff.mode &&
      ff.mode !== 'normal' &&
      ff.mode !== 'multi'
    ) {
      modes = [ff.mode];
    }

    const target = mergeTargetsFromModes(modes);
    const noise = () => (Math.random() - 0.5) * 2;

    const hr = lerp(ff.heart_rate, target.hr + noise() * 6, 0.1);
    const temp = lerp(ff.body_temp, target.temp + noise() * 0.1, 0.05);
    const co = lerp(ff.co_ppm, target.co + noise() * 3, 0.1);

    let battery = ff.battery;
    const incidents = modes.filter((m) => m !== 'normal');
    if (incidents.includes('low_battery')) {
      battery = Math.max(5, ff.battery - 0.5);
    } else {
      battery = Math.max(0, ff.battery - 0.005);
    }

    const rssi = -70 + noise() * 15;
    const rssiVal = Math.round(rssi);

    const modeSummary =
      modes.length === 0 ? 'normal' : modes.length === 1 ? modes[0] : 'multi';

    const updatedData: FirefighterReading = {
      ...ff,
      active_modes: modes,
      mode: modeSummary,
      heart_rate: Math.round(hr),
      body_temp: parseFloat(temp.toFixed(1)),
      co_ppm: Math.max(0, Math.round(co)),
      battery: parseFloat(battery.toFixed(2)),
      rssi: rssiVal,
      lora_snr_db: deriveLoraSnrDb(rssiVal, noise()),
      motion_status: target.motion,
      fall_detected: target.fall,
      timestamp: new Date().toISOString(),
      lat: ff.lat + (Math.random() - 0.5) * 0.0002,
      lng: ff.lng + (Math.random() - 0.5) * 0.0002,
      systolic: lerp(
        ff.systolic,
        target.hr > 120 ? 150 + Math.random() * 30 : 120 + Math.random() * 20,
        0.1
      ),
      diastolic: lerp(
        ff.diastolic,
        target.hr > 120 ? 95 + Math.random() * 15 : 80 + Math.random() * 10,
        0.1
      ),
    };

    const evaluation = evaluateFirefighterStatus(updatedData);
    return { ...updatedData, ...evaluation };
  });
  return firefighters;
};

export const setName = (id: string, name: string) => {
  const ff = firefighters.find((f) => f.device_id === id);
  if (ff) {
    ff.name = name;
  }
};

/** Replace all active scenarios with one (or clear when `normal`). */
export const setMode = (id: string, mode: string) => {
  const ff = firefighters.find((f) => f.device_id === id);
  if (ff) {
    ff.active_modes = mode === 'normal' || !mode ? [] : [mode];
    syncModeSummary(ff);
    snapFirefighterReadings(ff);
  }
};

/** Toggle one scenario on/off; `normal` clears all incidents. */
export const toggleMode = (id: string, mode: string) => {
  const ff = firefighters.find((f) => f.device_id === id);
  if (!ff) return;
  if (mode === 'normal' || !mode) {
    ff.active_modes = [];
  } else {
    const current = Array.isArray(ff.active_modes) ? ff.active_modes : [];
    const set = new Set(current.filter((m) => m && m !== 'normal'));
    if (set.has(mode)) set.delete(mode);
    else set.add(mode);
    ff.active_modes = [...set];
  }
  syncModeSummary(ff);
  snapFirefighterReadings(ff);
};

export const mitigate = (id: string) => {
  const ff = firefighters.find((f) => f.device_id === id);
  if (ff) {
    ff.active_modes = [];
    syncModeSummary(ff);
    snapFirefighterReadings(ff);
  }
};

export const resetAll = () => {
  firefighters.forEach((ff) => {
    ff.active_modes = [];
    ff.battery = 100;
    syncModeSummary(ff);
    snapFirefighterReadings(ff);
  });
};

export const getFirefighters = () => firefighters;
