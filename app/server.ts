import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { exec } from 'child_process';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { createServer as createViteServer } from 'vite';
import * as simulator from './simulator.js';
import * as logger from './logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const requestedPort = Number.parseInt(process.env.PORT || '3000', 10);
  const PORT = Number.isFinite(requestedPort) ? requestedPort : 3000;

  app.use(cors());
  app.use(express.json());

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
    // Avoid false disconnects on slow or busy clients / dev tooling
    pingInterval: 25000,
    pingTimeout: 60000,
    connectTimeout: 45000,
    maxHttpBufferSize: 1e7,
  });

  function pushSimulatorMutation(changedDeviceId?: string) {
    const snapshot = simulator.getFirefighters();
    io.emit('firefighters:update', snapshot);
    if (!changedDeviceId) return null;
    const ff = snapshot.find((f) => f.device_id === changedDeviceId);
    if (!ff || ff.status === 'normal' || !ff.alerts?.length) return null;
    const alertEvent = {
      timestamp: ff.timestamp,
      device_id: ff.device_id,
      name: ff.name,
      status: ff.status,
      alerts: ff.alerts,
    };
    io.emit('alerts:update', alertEvent);
    logger.logAlert(alertEvent);
    return alertEvent;
  }

  /** Broadcast snapshot + one alerts:update per unit with open alerts (gas leak all-units, random drill, etc.). */
  function emitFirefightersAndAllAlerts(): {
    snapshot: ReturnType<typeof simulator.getFirefighters>;
    alertEvents: Array<{
      timestamp: string;
      device_id: string;
      name: string;
      status: string;
      alerts: unknown[];
    }>;
  } {
    const snapshot = simulator.getFirefighters();
    io.emit('firefighters:update', snapshot);
    const alertEvents: Array<{
      timestamp: string;
      device_id: string;
      name: string;
      status: string;
      alerts: unknown[];
    }> = [];
    snapshot.forEach((ff) => {
      if (ff.status !== 'normal' && ff.alerts?.length) {
        const alertEvent = {
          timestamp: ff.timestamp,
          device_id: ff.device_id,
          name: ff.name,
          status: ff.status,
          alerts: ff.alerts,
        };
        io.emit('alerts:update', alertEvent);
        logger.logAlert(alertEvent);
        alertEvents.push(alertEvent);
      }
    });
    return { snapshot, alertEvents };
  }

  // API Routes
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'smart-firefighter-simulator-backend' });
  });

  app.get('/api/firefighters', (req, res) => {
    res.json(simulator.getFirefighters());
  });

  app.get('/api/logs/sensors', (req, res) => {
    res.json(logger.getSensorLogs());
  });

  app.get('/api/logs/alerts', (req, res) => {
    res.json(logger.getAlertLogs());
  });

  app.post('/api/reset-logs', (req, res) => {
    logger.clearLogs();
    res.json({ success: true });
  });

  /** HTTP fallback when Socket.IO is blocked or UI runs on a different dev port */
  app.post('/api/simulator/random-reading', (req, res) => {
    simulator.applyRandomReading(req.body?.device_id);
    const { snapshot, alertEvents } = emitFirefightersAndAllAlerts();
    const changedId =
      snapshot.find((f) => f.status === 'critical')?.device_id ??
      snapshot.find((f) => f.status !== 'normal')?.device_id;
    res.json({
      ok: true,
      firefighters: snapshot,
      changedId,
      alertEvents,
    });
  });

  app.post('/api/simulator/set-all-mode', (req, res) => {
    const { mode } = req.body || {};
    if (typeof mode !== 'string' || !mode.trim()) {
      return res.status(400).json({ ok: false, error: 'mode required' });
    }
    simulator.setAllMode(mode.trim());
    const { snapshot, alertEvents } = emitFirefightersAndAllAlerts();
    res.json({ ok: true, firefighters: snapshot, alertEvents });
  });

  app.post('/api/simulator/reset-all', (req, res) => {
    simulator.resetAll();
    const snapshot = simulator.getFirefighters();
    io.emit('firefighters:update', snapshot);
    res.json({ ok: true, firefighters: snapshot });
  });

  app.post('/api/simulator/set-mode', (req, res) => {
    const { device_id, mode } = req.body || {};
    if (!device_id || typeof mode !== 'string') {
      return res.status(400).json({ ok: false, error: 'device_id and mode required' });
    }
    simulator.setMode(device_id, mode);
    const alertEvent = pushSimulatorMutation(device_id);
    res.json({
      ok: true,
      firefighters: simulator.getFirefighters(),
      alertEvent,
    });
  });

  app.post('/api/simulator/toggle-mode', (req, res) => {
    const { device_id, mode } = req.body || {};
    if (!device_id || typeof mode !== 'string') {
      return res.status(400).json({ ok: false, error: 'device_id and mode required' });
    }
    simulator.toggleMode(device_id, mode);
    const alertEvent = pushSimulatorMutation(device_id);
    res.json({
      ok: true,
      firefighters: simulator.getFirefighters(),
      alertEvent,
    });
  });

  // Simulation Loop (1 second)
  setInterval(() => {
    const data = simulator.update();
    io.emit('firefighters:update', data);

    data.forEach((ff) => {
      logger.logSensor(ff);
      if (ff.status !== 'normal') {
        const alertEvent = {
          timestamp: ff.timestamp,
          device_id: ff.device_id,
          name: ff.name,
          status: ff.status,
          alerts: ff.alerts,
        };
        io.emit('alerts:update', alertEvent);
        logger.logAlert(alertEvent);
      }
    });
  }, 1000);

  // Socket.IO Events
  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    socket.on('simulator:setMode', (data: { device_id: string; mode: string }) => {
      if (!data?.device_id) return;
      simulator.setMode(data.device_id, data.mode);
      pushSimulatorMutation(data.device_id);
    });

    socket.on('simulator:toggleMode', (data: { device_id: string; mode: string }) => {
      if (!data?.device_id) return;
      simulator.toggleMode(data.device_id, data.mode);
      pushSimulatorMutation(data.device_id);
    });

    socket.on('simulator:setName', (data: { device_id: string; name: string }) => {
      simulator.setName(data.device_id, data.name);
    });

    socket.on('simulator:mitigate', (data: { device_id: string }) => {
      if (!data?.device_id) return;
      simulator.mitigate(data.device_id);
      io.emit('firefighters:update', simulator.getFirefighters());
    });

    socket.on('simulator:resetAll', () => {
      simulator.resetAll();
      io.emit('firefighters:update', simulator.getFirefighters());
    });

    socket.on('simulator:randomReading', (data: { device_id?: string } = {}) => {
      simulator.applyRandomReading(data.device_id);
      emitFirefightersAndAllAlerts();
    });

    socket.on('simulator:setAllMode', (data: { mode?: string }) => {
      if (typeof data?.mode !== 'string' || !data.mode.trim()) return;
      simulator.setAllMode(data.mode.trim());
      emitFirefightersAndAllAlerts();
    });

    socket.on('logs:reset', () => {
      logger.clearLogs();
    });

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });
  });

  // Vite middleware for development — bind HMR to the same http.Server as Socket.IO
  // so WebSocket upgrades are not fought over (otherwise reconnect ~ every 1s is common).
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      configFile: false,
      plugins: [react(), tailwindcss()],
      server: {
        middlewareMode: true,
        hmr: { server },
        watch: {
          ignored: ['**/logs/**'],
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Set PORT to another value, for example: set PORT=3001`);
      process.exit(1);
    }
    console.error('Server error:', err);
    process.exit(1);
  });

  server.listen(PORT, '0.0.0.0', () => {
    const url = `http://localhost:${PORT}`;
    console.log(`Server running on ${url}`);
    if (process.env.OPEN_BROWSER === '1') {
      exec(`start "" "${url}"`, { windowsHide: true });
    }
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
