# System Architecture Documentation
## AI-Based Smart Logistics & Accessibility Intelligence Platform for North Eastern Region (NER)
**Team: The Alchemists | SIH 2026**

---

## 1. Executive Summary & Core Differentiator

The North Eastern Region (NER) of India presents extreme terrain challenges: steep hill gradients, heavy seasonal monsoon rainfall, frequent landslides, flash floods, and severe cellular dead zones across national highways (NH-06, NH-27, NH-37).

Our platform guarantees **OFFLINE-FIRST** logistics operations using a multi-tier transmission cascade:
`OFFLINE DATA → COMPACT SMS / P2P RELAY → SYNC AT HUBS → TRI-SOURCE DATA FUSION → AI RISK ENGINE → CONSTRAINED ROUTE OPTIMIZATION → MULTI-LINGUAL VOICE ALERTS → DISASTER COMMAND CENTER`

---

## 2. Component Architecture

### A. Driver Android Mobile App (Offline-First)
- **Language & Framework**: Kotlin 1.9 + Jetpack Compose + Material3.
- **Local Persistence**: Room (SQLite) database storing un-synced Outbox packets, cached route geometries, and offline GPS logs.
- **Failover Transmission Protocols**:
  1. *Direct HTTP REST*: Used when 4G/5G internet is available.
  2. *Compact SMS Protocol*: Single GSM segment (140-char limit) format:
     `NER|INC|v1|<UUID_SHORT>|<TYPE>|<LAT>|<LON>|<SEVERITY>|<TS_EPOCH>|<CRC16>`
  3. *Peer-to-Peer Relay*: Uses Bluetooth LE / Wi-Fi Direct (Google Nearby Connections) to relay encrypted outbox packets from Truck A (Offline) to Truck B (In-Transit) up to 3 max hops.
- **Accessibility & Safety**: Road-safety focused simple UI with large touch targets, 3-second long press SOS trigger, and multi-lingual Text-to-Speech (English, Hindi, Assamese, Bengali, Manipuri, Nepali).

### B. Core Python FastAPI Backend & AI Engines
- **FastAPI Core**: Async REST endpoints (`/auth`, `/drivers`, `/incidents`, `/routes`, `/risk`, `/fleet`, `/sync`, `/sos`, `/analytics`) with OpenAPI spec at `/docs`.
- **Database Layer**: PostgreSQL 16 + PostGIS extension for spatial queries (with automatic fallback to SQLite for zero-dependency local execution).
- **Tri-Source Data Fusion Engine**: Combines DRIVER reports, GOVERNMENT official weather/disaster data, and VERIFIED COMMUNITY reports. Corroborates reports spatially ($\le 5\text{km}$) and temporally ($\le 2\text{hrs}$).
- **XGBoost Disruption Machine Learning Model**: Trained on NER transport features (Rainfall mm/h, Slope angle, Elevation, Road width, Historical landslide frequency, Truck weight).
- **AIRiskEngine**: Evaluates 0–100 risk score, risk level (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`), confidence interval, and human-explainable risk factors.
- **ConstrainedRouteOptimizer**: Multi-factor scoring ($0.20 \cdot \text{Distance} + 0.30 \cdot \text{ETA} + 0.35 \cdot \text{Risk} + 0.15 \cdot \text{Fuel}$) enforcing hard vehicle physical constraints (height clearance, width, bridge weight limits).

### C. Company Manager Web Command Center
- **Framework**: Next.js 14 (App Router) + TypeScript + Tailwind CSS + Lucide Icons.
- **UI Theme**: Professional dark disaster-management command center.
- **Live GIS Map**: Interactive map rendering vehicles (GREEN, YELLOW, RED, GRAY), hazard clusters, connectivity hubs, dead zones, and route polylines.
- **Realtime Dispatch**: WebSockets (`ws://localhost:8000/ws`) for instant SOS alerts, incident ingestion, and fleet telemetry updates.

---

## 3. End-to-End Incident Transmission Pipeline

```
  [Driver Reports Hazard on Phone (Offline)]
                       │
                       ▼
           [Saved in Local Room DB]
                       │
             ┌─────────┴─────────┐
             │ Internet Check   │
             └─────────┬─────────┘
        Available      │      Unavailable
      ┌────────────────┴────────────────┐
      ▼                                 ▼
[HTTP Batch POST]            [Compact SMS Generated]
                                        │
                             ┌──────────┴──────────┐
                             │ GSM Signal Check   │
                             └──────────┬──────────┘
                        Available       │      Dead-Zone
                      ┌─────────────────┴─────────────────┐
                      ▼                                   ▼
              [Native Android SMS]             [Bluetooth/Wi-Fi P2P]
                      │                                   │
                      ▼                                   ▼
           [Backend Ingest Webhook]           [Relayed to Truck B]
                      │                                   │
                      │                        [Truck B Reaches Hub]
                      │                                   │
                      └─────────────────┬─────────────────┘
                                        ▼
                         [Tri-Source Data Fusion]
                                        │
                         [XGBoost AI Risk Engine]
                                        │
                     [Constrained Route Optimizer]
                                        │
                     ┌──────────────────┴──────────────────┐
                     ▼                                     ▼
      [Multi-lingual Voice Alert]            [Manager Command Center UI]
```
