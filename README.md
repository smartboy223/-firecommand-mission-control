<div align="center">

# 🔥 FireCommand Mission Control 🚒

### Colorful dashboard panel for smart firefighter monitoring, simulation, and alert response.

![Status](https://img.shields.io/badge/status-simulator-orange?style=for-the-badge)
![Frontend](https://img.shields.io/badge/frontend-React%20%2B%20Vite-61dafb?style=for-the-badge)
![Backend](https://img.shields.io/badge/backend-Express%20%2B%20Socket.IO-2ea44f?style=for-the-badge)
![Realtime](https://img.shields.io/badge/realtime-alerts-red?style=for-the-badge)

</div>

## 🚨 What Is This?

**FireCommand Mission Control** is a dashboard panel for a smart firefighter monitoring and alert system.  
The current version runs as a **local simulator** so the dashboard, alert logic, telemetry flow, and emergency states can be tested without physical hardware.

It simulates firefighter wearable readings, shows live status changes, triggers alerts, and gives operators a clear mission-control view of personnel health and risk conditions.

## 🎥 Video Demo

<div align="center">

<a href="./Demo-Smart-Fire-Fighter.mp4">
  <img src="./docs/demo-video-card.svg" width="360" height="360" alt="Play the FireCommand Mission Control demo video" />
</a>

</div>

Click the square preview to play the demo video. It shows the dashboard flow, simulated firefighter readings, alert states, and monitoring behavior.

## ⚡ Quick Start

<div align="center">

### 🖥️ Run The Dashboard

```bat
start.bat
```

```text
http://localhost:3000
```

</div>

## ✨ Features

- 🧯 Live firefighter monitoring dashboard
- 📡 Simulated IoT / LoRa-style telemetry flow
- 🚨 Real-time alert engine for dangerous conditions
- 💓 Heart rate, oxygen, temperature, motion, battery, and signal indicators
- 🧭 Mission-style personnel cards and incident status
- 🎛️ Simulator controls for testing scenarios
- 📊 Charts, logs, and live updates
- 🌗 Light / dark dashboard theme
- 🖥️ Runs locally with no cloud account or API keys

## 🧪 Current Project State

This project is currently a **simulator-based dashboard panel**.

It is designed to represent the monitoring and alert side of a smart firefighter system. The simulator replaces real wearable devices for now, allowing the interface and alert workflow to be demonstrated clearly.

## 🧰 Tech Stack

- ⚛️ React
- ⚡ Vite
- 🟦 TypeScript
- 🧩 Express
- 🔌 Socket.IO
- 📈 Recharts
- 🎨 Tailwind CSS

## 🚀 Run Locally

### Option 1: Windows quick start

Double-click:

```bat
start.bat
```

Then open:

```text
http://localhost:3000
```

### Option 2: Manual start

```powershell
cd app
npm install
npm run dev
```

Then open:

```text
http://localhost:3000
```

## 📁 Project Structure

```text
.
├── app/                         # React dashboard + simulator backend
│   ├── src/                     # Frontend source
│   ├── server.ts                # Express + Socket.IO server
│   ├── simulator.ts             # Firefighter telemetry simulator
│   ├── alertEngine.ts           # Alert classification logic
│   └── thresholds.json          # Alert thresholds
├── docs/                        # Setup and supporting notes
├── Demo-Smart-Fire-Fighter.mp4  # Project demo video
├── start.bat                    # Windows launcher
└── README.md
```

## 🔔 Simulated Alert Scenarios

The simulator can demonstrate conditions such as:

- 🔥 high body temperature
- 💨 low oxygen
- ❤️ abnormal heart rate
- 🧍 no motion / possible fall
- 🔋 low battery
- 📶 weak signal
- 🚨 combined critical incidents

## 🛡️ Notes

- This repo is prepared for demonstration and development.
- Runtime logs, dependencies, and build output are intentionally ignored.
- The public documentation is kept project-focused without identity-specific credits.
