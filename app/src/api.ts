/**
 * When the UI runs on Vite's dev port (5173) or preview (4173), API + Socket.IO live on :3000.
 * Override with VITE_BACKEND_ORIGIN e.g. http://192.168.1.5:3000
 */
export function backendBase(): string {
  const env = import.meta.env.VITE_BACKEND_ORIGIN as string | undefined;
  if (env) return env.replace(/\/$/, '');
  if (typeof window !== 'undefined' && import.meta.env.DEV) {
    const port = window.location.port;
    if (port === '5173' || port === '4173') {
      return `${window.location.protocol}//${window.location.hostname}:3000`;
    }
  }
  return '';
}

export function apiUrl(path: string): string {
  const base = backendBase();
  const p = path.startsWith('/') ? path : `/${path}`;
  return base ? `${base}${p}` : p;
}
