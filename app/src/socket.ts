import { io } from 'socket.io-client';
import { backendBase } from './api';

const base = backendBase();

const options = {
  path: '/socket.io',
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 8000,
  timeout: 20000,
};

/**
 * Same-origin when served from Express :3000; explicit host when UI is on Vite :5173 / preview :4173.
 */
export const socket = base ? io(base, options) : io(options);
