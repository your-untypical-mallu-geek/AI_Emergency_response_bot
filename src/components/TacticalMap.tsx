import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Layers } from 'lucide-react';
import type { HazardZone, LatLng, Shelter, Supplier, Vehicle } from '../types/swarm';
import { MAP_CENTER } from '../engine/initialState';

interface TacticalMapProps {
  hazards: HazardZone[];
  suppliers: Supplier[];
  shelters: Shelter[];
  vehicles: Vehicle[];
}

const OSM_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

function createPinIcon(svg: string, bg: string): L.DivIcon {
  return L.divIcon({
    className: 'aegis-svg-pin',
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:${bg};display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(0,0,0,0.35);border:2px solid rgba(255,255,255,0.9);color:#fff;">${svg}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

const HOSPITAL_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 6v12M6 12h12"/></svg>';
const DEPOT_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/></svg>';
const DRONE_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2L19 21l-7-4-7 4 7-19z"/></svg>';
const TRUCK_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="1" y="3" width="15" height="13" rx="2"/><path d="M16 8h4l3 3v5h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>';

export const TacticalMap: React.FC<TacticalMapProps> = ({
  hazards,
  suppliers,
  shelters,
  vehicles,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);
  const fittedRef = useRef(false);
  const [legendOpen, setLegendOpen] = useState(false);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: MAP_CENTER,
      zoom: 12,
      zoomControl: false,
      attributionControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.tileLayer(OSM_TILES, { maxZoom: 19 }).addTo(map);

    const overlayGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    overlayGroupRef.current = overlayGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      overlayGroupRef.current = null;
    };
  }, []);

  // Auto-fit map bounds once to active disaster region
  useEffect(() => {
    const map = mapRef.current;
    if (!map || fittedRef.current) return;
    const pts: LatLng[] = [
      ...shelters.map((s) => s.location),
      ...suppliers.map((s) => s.location),
    ];
    if (pts.length >= 2 && typeof map.fitBounds === 'function') {
      map.fitBounds(pts, { padding: [60, 60], maxZoom: 13 });
      fittedRef.current = true;
    }
  }, [shelters, suppliers]);

  // Render tactical overlays
  useEffect(() => {
    const group = overlayGroupRef.current;
    if (!group) return;

    group.clearLayers();

    for (const h of hazards) {
      if (!h.active) continue;
      L.polygon(h.polygon, {
        color: '#F43F5E',
        weight: 2,
        fillColor: '#F43F5E',
        fillOpacity: 0.22,
        dashArray: '6 4',
      })
        .bindTooltip(`HAZARD: ${h.name} (${h.severity.toUpperCase()})`)
        .addTo(group);
    }

    for (const s of suppliers) {
      L.marker(s.location, {
        icon: createPinIcon(DEPOT_SVG, s.online ? '#10B981' : '#64748B'),
      })
        .bindTooltip(`DEPOT: ${s.name} (${s.online ? 'ONLINE' : 'STOCKOUT'})`)
        .addTo(group);
    }

    for (const sh of shelters) {
      const bg = sh.urgency >= 85 ? '#F43F5E' : sh.urgency >= 70 ? '#F59E0B' : '#06B6D4';
      L.marker(sh.location, { icon: createPinIcon(HOSPITAL_SVG, bg) })
        .bindTooltip(`${sh.name} | Urgency: ${sh.urgency}/100`)
        .addTo(group);
    }

    for (const v of vehicles) {
      if (v.route.length >= 2 && (v.status === 'en_route' || v.status === 'rerouting')) {
        // Faint dashed red line showing the flooded/blocked direct path that AI rejected
        if (v.route.length > 2) {
          L.polyline([v.route[0], v.route[v.route.length - 1]], {
            color: '#F43F5E',
            weight: 2,
            opacity: 0.45,
            dashArray: '6 8',
          }).addTo(group);
        }

        // Crisp Cobalt Blue polyline for the AI safe delivery route
        L.polyline(v.route, {
          color: v.status === 'rerouting' ? '#F59E0B' : '#2563EB',
          weight: 4,
          opacity: 0.92,
          dashArray: v.status === 'rerouting' ? '8 6' : undefined,
        }).addTo(group);
      }

      const vBg =
        v.status === 'delivered'
          ? '#10B981'
          : v.status === 'rerouting'
            ? '#F59E0B'
            : v.status === 'en_route'
              ? '#0284C7'
              : '#475569';

      L.marker(v.position, {
        icon: createPinIcon(v.type === 'drone' ? DRONE_SVG : TRUCK_SVG, vBg),
      })
        .bindTooltip(`${v.callsign} (${v.type.toUpperCase()}) - ${v.status.toUpperCase()}`)
        .addTo(group);
    }
  }, [hazards, suppliers, shelters, vehicles]);

  return (
    <div className="relative w-full h-full">
      <div
        ref={containerRef}
        className="w-full h-full"
        role="region"
        aria-label="Tactical Emergency Response Map"
      />

      {/* Compact Collapsible Map Legend Pill */}
      <div className="absolute bottom-4 left-3 z-[450] flex flex-col items-start gap-1.5">
        {legendOpen && (
          <div className="macos-glass p-2.5 text-[11px] text-slate-900 space-y-1 shadow-lg">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>Green Pin = Depot</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span>Red/Orange Pin = Shelter</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded bg-rose-500/40 border border-rose-500" />
              <span>Red Polygon = Active Flood</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-4 h-1 bg-[#2563EB] rounded" />
              <span>Blue Line = AI Safe Route</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-4 h-0.5 border-t-2 border-dashed border-rose-500" />
              <span>Dashed Red = Blocked Route</span>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={() => setLegendOpen((prev) => !prev)}
          aria-expanded={legendOpen}
          aria-label="Toggle Map Legend"
          className="macos-glass px-3 py-1.5 rounded-full text-[11px] font-semibold text-slate-900 inline-flex items-center gap-1.5 hover:scale-105 transition focus:outline-none focus:ring-2 focus:ring-cyan-500"
        >
          <Layers className="w-3.5 h-3.5 text-cyan-600" />
          <span>Map Legend</span>
        </button>
      </div>
    </div>
  );
};
