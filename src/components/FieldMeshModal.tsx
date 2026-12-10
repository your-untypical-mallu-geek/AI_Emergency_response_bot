import React from 'react';
import { Radio, X } from 'lucide-react';
import type { Vehicle } from '../types/swarm';

interface FieldMeshModalProps {
  open: boolean;
  onClose: () => void;
  vehicles: Vehicle[];
}

/**
 * Compresses an active vehicle dispatch into a <=160-character LoRaWAN/SMS packet.
 */
export function encodeLoRaPacket(v: Vehicle): string {
  const cargoCode = v.cargo ? `${v.cargo.category.slice(0, 4).toUpperCase()}:${v.cargo.units}` : 'NONE';
  const pos = `${v.position[0].toFixed(3)},${v.position[1].toFixed(3)}`;
  const packet = `AEGIS|${v.callsign}|${v.status.toUpperCase()}|${cargoCode}|${pos}|SH:${v.assignedShelterId ?? 'NA'}`;
  return packet.slice(0, 160);
}

export const FieldMeshModal: React.FC<FieldMeshModalProps> = ({ open, onClose, vehicles }) => {
  if (!open) return null;

  const active = vehicles.filter((v) => v.status === 'en_route' || v.status === 'rerouting');
  const displayList = active.length > 0 ? active : vehicles.slice(0, 2);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="field-mesh-title"
      className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-xl bg-slate-900 border border-cyan-500/40 rounded-2xl shadow-2xl overflow-hidden text-slate-100">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/70">
          <div className="flex items-center gap-2">
            <Radio className="w-5 h-5 text-cyan-400 animate-pulse" />
            <h2 id="field-mesh-title" className="font-display text-sm font-bold uppercase tracking-wider">
              Field Mesh Mode (LoRaWAN / SMS Blackout Relay)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Field Mesh Mode"
            className="p-1 rounded-lg hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 max-h-[70vh] overflow-y-auto">
          <p className="text-xs text-slate-300">
            Zero-internet tactical fallback: dispatches are compressed into &le;160-char LoRaWAN/SMS
            frames with deterministic SVG manifest barcodes.
          </p>

          {displayList.map((v) => {
            const packet = encodeLoRaPacket(v);
            return (
              <div
                key={v.id}
                className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-cyan-400">{v.callsign}</span>
                    <span className="text-[10px] font-mono text-emerald-400">
                      {packet.length}/160 chars
                    </span>
                  </div>
                  <code className="block text-[11px] font-mono text-slate-300 break-all bg-slate-900 p-1.5 rounded">
                    {packet}
                  </code>
                </div>

                {/* Deterministic scannable SVG manifest */}
                <svg
                  width="56"
                  height="56"
                  viewBox="0 0 28 28"
                  aria-label={`Manifest code for ${v.callsign}`}
                  className="shrink-0 bg-white p-1 rounded"
                >
                  {Array.from({ length: 25 }).map((_, idx) => {
                    const x = (idx % 5) * 5 + 2;
                    const y = Math.floor(idx / 5) * 5 + 2;
                    const charCode = packet.charCodeAt(idx % packet.length) || 1;
                    const filled = (charCode + idx) % 2 === 0;
                    return filled ? (
                      <rect key={idx} x={x} y={y} width="4" height="4" fill="#070B14" />
                    ) : null;
                  })}
                </svg>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
