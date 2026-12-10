import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App from '../App';

// Mock Leaflet so jsdom does not require real canvas/SVG layout
vi.mock('leaflet', () => {
  const chainable = () => ({
    addTo: vi.fn().mockReturnThis(),
    bindTooltip: vi.fn().mockReturnThis(),
    clearLayers: vi.fn(),
    setUrl: vi.fn(),
    remove: vi.fn(),
  });
  return {
    default: {
      map: vi.fn(() => chainable()),
      tileLayer: vi.fn(() => chainable()),
      layerGroup: vi.fn(() => chainable()),
      polygon: vi.fn(() => chainable()),
      marker: vi.fn(() => chainable()),
      divIcon: vi.fn(() => ({})),
      circleMarker: vi.fn(() => chainable()),
      polyline: vi.fn(() => chainable()),
      control: { zoom: vi.fn(() => chainable()) },
    },
  };
});

describe('App Integration', () => {
  it('renders tactical HUD, injects disruption, and toggles Field Mesh Mode', () => {
    render(<App />);

    expect(screen.getByText('AEGIS-SWARM')).toBeInTheDocument();
    expect(screen.getByText('Agent Swarm Matrix')).toBeInTheDocument();

    // Inject Flash Flood
    const floodBtn = screen.getByRole('button', { name: /Trigger Flash Flood/i });
    fireEvent.click(floodBtn);
    expect(screen.getByText(/Flood spotted/i)).toBeInTheDocument();

    // Toggle Offline Radio Mode
    const meshBtn = screen.getByRole('button', { name: /Toggle Offline Radio Mode/i });
    fireEvent.click(meshBtn);
    expect(screen.getByText(/Field Mesh Mode \(LoRaWAN \/ SMS Blackout Relay\)/i)).toBeInTheDocument();

    // Open Help Guide
    const helpBtn = screen.getByRole('button', { name: /Open Help Guide/i });
    fireEvent.click(helpBtn);
    expect(screen.getByText(/AEGIS-SWARM Quick Guide/i)).toBeInTheDocument();
  });
});
