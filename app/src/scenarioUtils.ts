/** Normalizes incident toggles from API (supports legacy single `mode`). */
export function incidentModes(ff: { active_modes?: string[]; mode?: string }): string[] {
  const raw = Array.isArray(ff.active_modes) ? ff.active_modes : [];
  const fromList = [...new Set(raw.filter((m) => m && m !== 'normal'))];
  if (fromList.length > 0) return fromList;
  if (ff.mode && ff.mode !== 'normal' && ff.mode !== 'multi') {
    return [ff.mode];
  }
  return [];
}

export function hasActiveScenarios(ff: { active_modes?: string[]; mode?: string }): boolean {
  return incidentModes(ff).length > 0;
}

/** Short labels for active simulator scenarios (Mission Command → personnel card). */
export const SCENARIO_CARD_LABELS: Record<string, string> = {
  high_temperature: 'Heat stress',
  high_co: 'Toxic gas · CO',
  fall_detected: 'Fall alert',
  no_movement: 'No motion',
  low_battery: 'Low battery',
  critical_combo: 'Multi-threat',
};

export function scenarioCardLabel(mode: string): string {
  return SCENARIO_CARD_LABELS[mode] ?? mode.replace(/_/g, ' ');
}

export function scenarioSummaryLabel(ff: { active_modes?: string[]; mode?: string }): string {
  const xs = incidentModes(ff);
  if (xs.length === 0) return 'normal';
  return xs.map((m) => scenarioCardLabel(m)).join(' · ');
}

/**
 * Socket/HTTP snapshots occasionally omit `active_modes`; reconstruct from `mode` so toggles stay visible.
 */
export function normalizeFirefighterPayload(ff: any): any {
  if (!ff || typeof ff !== 'object') return ff;
  const raw = Array.isArray(ff.active_modes) ? ff.active_modes : [];
  const cleaned = [...new Set(raw.filter((m: string) => m && m !== 'normal'))];
  if (cleaned.length > 0) {
    return { ...ff, active_modes: cleaned };
  }
  const m = ff.mode;
  if (typeof m === 'string' && m !== 'normal' && m !== 'multi') {
    return { ...ff, active_modes: [m] };
  }
  return { ...ff, active_modes: [] };
}

/** Client-side mirror of simulator toggleMode for instant grid feedback; server/socket still authoritative for vitals. */
/** Prefer the snapshot that still carries scenarios (React `prev` vs ref) to survive commit/POST ordering. */
export function resolvePrevForMerge(prev: any[], refSnapshot: any[]): any[] {
  if (!refSnapshot.length) return prev;
  if (!prev.length) return refSnapshot;
  return prev.map((p) => {
    const r = refSnapshot.find((x) => x.device_id === p.device_id);
    if (!r) return p;
    /** Prefer ref (last HTTP / merged snapshot) when it carries scenarios so Random / gas-all / socket cannot lose to stale React prev. */
    if (hasActiveScenarios(r)) return r;
    if (hasActiveScenarios(p)) return p;
    return r;
  });
}

/**
 * When a server snapshot drops active incidents shortly after a deck toggle, keep the
 * client's scenario selection so HTTP/socket race or stale JSON does not snap back to OK.
 */
export function mergePreserveScenarioSelection(
  prev: any[],
  incomingRaw: any[],
  toggledAt: Record<string, number>,
  now: number,
  protectMs: number
): any[] {
  if (!Array.isArray(incomingRaw)) return prev;
  const incomingRows = incomingRaw.map(normalizeFirefighterPayload);
  if (!prev.length) return incomingRows;

  return incomingRows.map((inc) => {
    const id = inc.device_id;
    const t0 = id ? toggledAt[id] : undefined;
    const recentlyToggled = t0 != null && now - t0 < protectMs;
    if (!recentlyToggled) return inc;
    const prevFf = prev.find((p) => p.device_id === id);
    if (prevFf && hasActiveScenarios(prevFf) && !hasActiveScenarios(inc)) {
      return normalizeFirefighterPayload({
        ...inc,
        active_modes: prevFf.active_modes,
        mode: prevFf.mode,
      });
    }
    return inc;
  });
}

export function applyScenarioToggleLocal(ff: any, mode: string): any {
  if (!ff || typeof ff !== 'object') return ff;
  const m = String(mode || '');
  let nextModes: string[];
  if (m === 'normal' || !m) {
    nextModes = [];
  } else {
    const raw = Array.isArray(ff.active_modes) ? ff.active_modes : [];
    const set = new Set<string>(
      raw.filter((x: string) => x && x !== 'normal')
    );
    if (set.has(m)) set.delete(m);
    else set.add(m);
    nextModes = [...set];
  }
  let modeSummary = 'normal';
  if (nextModes.length === 1) modeSummary = nextModes[0];
  else if (nextModes.length > 1) modeSummary = 'multi';
  return normalizeFirefighterPayload({ ...ff, active_modes: nextModes, mode: modeSummary });
}
