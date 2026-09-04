# AI-Based Smart Logistics and Accessibility Intelligence Platform for North Eastern Region (NER)
**SIH 2026 Prototype | Team: The Alchemists**

---

## 🚚 System Overview

An offline-first, AI-powered smart logistics platform specifically built for the extreme terrain and severe cellular connectivity challenges of the North Eastern Region (NER) of India (Assam, Meghalaya, Arunachal Pradesh, Nagaland, Manipur, Mizoram, Tripura, Sikkim).

### Core Differentiator & Transmission Cascade
`OFFLINE DATA → COMPACT SMS / P2P RELAY → SYNC AT HUBS → TRI-SOURCE DATA FUSION → AI RISK ENGINE → CONSTRAINED ROUTE OPTIMIZATION → MULTI-LINGUAL VOICE ALERTS → DISASTER COMMAND CENTER`

---

## 🌟 Key Capabilities

### 1. Driver Android Mobile App (Offline-First)
- **Zero-Internet Utility**: Operates 100% offline with Room SQLite local database outbox.
- **Compact SMS Protocol**: Delivers structured single GSM segment payloads with CRC-16 checksum (`NER|INC|v1|<UUID>|<TYPE>|<LAT>|<LON>|<SEVERITY>|<TS>|<CRC16>`).
- **P2P Relay Engine**: Relays packets between offline trucks via Bluetooth LE / Wi-Fi Direct (Max 3 Hops, TTL 24h).
- **Multi-lingual Voice Alerts (TTS)**: Spoken hazard warnings in English, Hindi, Assamese, Bengali, Manipuri, Nepali.
- **Emergency SOS**: 3-second long press SOS dispatch setting vehicle state to RED and alerting command center.

### 2. Company Manager Web Command Center
- **Dark Disaster-Management Command UI**: Built with Next.js 14, React, Tailwind CSS.
- **Interactive GIS Map**: Live vehicle tracking (GREEN, YELLOW, RED, GRAY), active hazard clusters, connectivity hubs, and dead zones.
- **Realtime WebSockets**: Instant push notifications for SOS alerts and incident ingestion.

### 3. Backend Core & AI Engines (FastAPI)
- **XGBoost Disruption Predictor**: Machine learning model evaluating rainfall, slope, elevation, road width, and historical landslide rates.
- **AI Risk Engine**: Multi-factor 0-100 risk scoring with explainable risk outputs.
- **Constrained Route Optimizer**: Multi-factor scoring ($0.20 \cdot \text{Dist} + 0.30 \cdot \text{ETA} + 0.35 \cdot \text{Risk} + 0.15 \cdot \text{Fuel}$) enforcing hard vehicle physical constraints (height clearance, width, bridge load capacity).
- **Tri-Source Data Fusion Engine**: Cross-corroborates DRIVER, GOVERNMENT, and COMMUNITY reports spatially and temporally.

---

## 📁 Repository Structure

```
├── backend/
│   ├── app/
│   │   ├── ai/              # XGBoost model, Risk Engine, Fusion Engine, Route Optimizer
│   │   ├── demo/            # Synthetic NER seed data & DB simulator
│   │   ├── routers/         # REST API routers (auth, incidents, routes, fleet, sync, sos)
│   │   ├── services/        # SMS protocol, P2P relay manager, GeoService, WebSockets
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   └── main.py          # FastAPI app entrypoint
│   ├── tests/               # PyTest test suite (100% passing)
│   ├── requirements.txt
│   └── Dockerfile
├── web/
│   ├── src/
│   │   ├── app/             # Next.js 14 App router pages (dashboard, tracking, incidents, routes, analytics)
│   │   ├── components/      # Sidebar, Navbar, LiveMap GIS
│   │   └── lib/             # API client, WebSockets, Utils
│   ├── package.json
│   └── Dockerfile
├── android/
│   ├── app/src/main/
│   │   ├── java/com/alchemists/nerlogistics/
│   │   │   ├── data/local/  # Room Entities & DAOs
│   │   │   ├── services/    # Compact SMS, VoiceAlertEngine (TTS), PeerRelay
│   │   │   └── ui/screens/  # Jetpack Compose UI Screens
│   │   └── AndroidManifest.xml
├── scripts/
│   └── e2e_demo_runner.py   # 15-step SIH E2E demonstration script
├── docker-compose.yml
├── architecture.md
├── .env.example
└── README.md
```

---

## ⚡ Quick Start Guide

### 1. Run Backend Unit Tests
```bash
# Set PYTHONPATH and execute pytest suite
$env:PYTHONPATH="backend"; python -m pytest backend/tests
```

### 2. Run Backend FastAPI Server
```bash
$env:PYTHONPATH="backend"; python backend/app/main.py
# Access OpenAPI docs at http://localhost:8000/docs
```

### 3. Run Web Command Center
```bash
cd web
npm install
npm run dev
# Access Web Command Center at http://localhost:3000
```

### 4. Execute 15-Step End-to-End SIH Demonstration Script
```bash
$env:PYTHONPATH="backend"; python scripts/e2e_demo_runner.py
```

### 5. Run via Docker Compose
```bash
docker-compose up --build
```
