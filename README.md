# AEGIS-SWARM
**Autonomous Emergency Response & Supply Chain Logistics Swarm**

AEGIS-SWARM is a production-grade, real-time multi-agent emergency logistics platform. It continuously monitors weather and hazard polygons, tracks relief vehicles, matches cold-chain & essential supplies from regional depots, computes hazard-avoiding A* routes, and coordinates autonomous dispatches via a visible Agent-to-Agent (A2A) negotiation bus.

## Architecture

```mermaid
flowchart LR
  UI["Tactical HUD (React 18 + Leaflet)"] --> CMD["Zod-Validated Command Bar"]
  CMD --> GEMINI["Gemini 2.5 Flash / Deterministic Fallback"]
  GEMINI --> BUS["A2A Swarm Bus (METEO-1, STOCK-2, ROUTE-3, DISPATCH-4)"]
  BUS --> ALLOC["Cold-Chain & Supplier Allocator"]
  BUS --> ASTAR["Weighted A* Hazard Pathfinder"]
  ALLOC --> FLEET["Live Fleet & Google Maps Deep-Links"]
  ASTAR --> FLEET
  FLEET --> MESH["Offline Field Mesh (160-char LoRaWAN/SMS)"]
```

## Key Features
- **Visible Multi-Agent Negotiation (Swarm Brain):** `METEO-1`, `STOCK-2`, `ROUTE-3`, and `DISPATCH-4` coordinate in real time via an `aria-live` A2A console.
- **Chaos Monkey Live Disaster Injector:** Trigger Flash Floods, Bridge Collapses, Supplier Stockouts, or Medical Surges and watch the swarm reroute in <500ms.
- **Cold-Chain Viability Decay:** Live countdowns on Insulin/Plasma, Trauma Kits, Potable Water, and MREs.
- **Offline-First Field Mesh Mode:** Compresses active dispatches into <=160-character LoRaWAN/SMS packets + scannable SVG manifest codes.
- **Counterfactual ROI Ledger:** Real-time comparison of AI Swarm vs. Manual Dispatch.
- **Google Services:** Gemini 2.5 Flash natural-language command parsing & SitRep export (with automatic deterministic fallback) + Google Maps Waypoint Deep-Links.

## Quick Start
```bash
npm install
npm test
npm run build
```
