import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { HazardZone, Shelter, Supplier, Vehicle } from '../types/swarm';
import { MAP_CENTER } from '../engine/initialState';

interface TacticalMapProps {
  hazards: HazardZone[];
  suppliers: Supplier[];
  shelters: Shelter[];
  vehicles: Vehicle[];
  highContrast: boolean;
}

const DARK_TILES = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
const DAYLIGHT_TILES = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

export const TacticalMap: React.FC<TacticalMapProps> = ({
  hazards,
  suppliers,
  shelters,
  vehicles,
  highContrast,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: MAP_CENTER,
      zoom: 12,
      zoomControl: false,
      attributionControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const tileLayer = L.tileLayer(highContrast ? DAYLIGHT_TILES : DARK_TILES, {
      maxZoom: 19,
    }).addTo(map);

    const overlayGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    tileLayerRef.current = tileLayer;
    overlayGroupRef.current = overlayGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      overlayGroupRef.current = null;
    };
  }, []);

  // Switch tile layer when High-Contrast Daylight Mode toggles
  useEffect(() => {
    if (!tileLayerRef.current) return;
    tileLayerRef.current.setUrl(highContrast ? DAYLIGHT_TILES : DARK_TILES);
  }, [highContrast]);

  // Render tactical overlays (hazards, suppliers, shelters, routes, vehicles)
  useEffect(() => {
    const group = overlayGroupRef.current;
    if (!group) return;

    group.clearLayers();

    // 1. Hazard Polygons
    for (const h of hazards) {
      if (!h.active) continue;
      L.polygon(h.polygon, {
        color: '#F43F5E',
        weight: 2,
        fillColor: '#F43F5E',
        fillOpacity: 0.25,
        dashArray: '6 4',
      })
        .bindTooltip(`HAZARD: ${h.name} (${h.severity.toUpperCase()})`)
        .addTo(group);
    }

    // 2. Supplier Depots
    for (const s of suppliers) {
      L.circleMarker(s.location, {
        radius: 8,
        color: s.online ? '#10B981' : '#64748B',
        weight: 2,
        fillColor: s.online ? '#10B981' : '#334155',
        fillOpacity: 0.85,
      })
        .bindTooltip(`DEPOT: ${s.name} (${s.online ? 'ONLINE' : 'STOCKOUT'})`)
        .addTo(group);
    }

    // 3. Shelters with urgency rings
    for (const sh of shelters) {
      const color = sh.urgency >= 85 ? '#F43F5E' : sh.urgency >= 70 ? '#F59E0B' : '#06B6D4';
      L.circleMarker(sh.location, {
        radius: 10,
        color,
        weight: 2.5,
        fillColor: color,
        fillOpacity: 0.35,
      })
        .bindTooltip(`${sh.name} | Urgency: ${sh.urgency}/100 | Pop: ${sh.population}`)
        .addTo(group);
    }

    // 4. Vehicle routes & live positions
    for (const v of vehicles) {
      if (v.route.length >= 2 && (v.status === 'en_route' || v.status === 'rerouting')) {
        L.polyline(v.route, {
          color: v.status === 'rerouting' ? '#F59E0B' : '#06B6D4',
          weight: 3,
          opacity: 0.9,
          dashArray: v.status === 'rerouting' ? '8 6' : undefined,
        }).addTo(group);
      }

      const vColor =
        v.status === 'delivered'
          ? '#10B981'
          : v.status === 'rerouting'
            ? '#F59E0B'
            : v.status === 'en_route'
              ? '#06B6D4'
              : '#94A3B8';

      L.circleMarker(v.position, {
        radius: 6,
        color: '#070B14',
        weight: 2,
        fillColor: vColor,
        fillOpacity: 1,
      })
        .bindTooltip(`${v.callsign} (${v.type.toUpperCase()}) - ${v.status.toUpperCase()}`)
        .addTo(group);
    }
  }, [hazards, suppliers, shelters, vehicles]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full"
      role="region"
      aria-label="Tactical Emergency Response Map"
    />
  );
};
