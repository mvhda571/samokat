import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet.markercluster';
import type { Scooter } from '../types';

export type MapTheme = 'street' | 'osm' | 'satellite' | 'dark';

const TILE_LAYERS: Record<
  MapTheme,
  { url: string; options: L.TileLayerOptions }
> = {
  street: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    options: {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    },
  },
  osm: {
    url: 'https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png',
    options: {
      subdomains: ['a', 'b', 'c'],
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors &copy; OpenStreetMap France',
    },
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    options: {
      maxZoom: 19,
      attribution:
        'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community',
    },
  },
  dark: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    options: {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
      className: 'dark-map-tiles',
    },
  },
};

interface ScooterMapProps {
  scooters: Scooter[];
  selectedScooterId: number | null;
  userLocation: { lat: number; lng: number } | null;
  flyToTarget: { lat: number; lng: number; zoom?: number; key: number } | null;
  mapTheme: MapTheme;
  onSelectScooter: (scooter: Scooter) => void;
}

function getPinColors(scooter: Scooter, isSelected: boolean) {
  if (scooter.reservedByMe) {
    return {
      bg: '#2563eb',
      ring: isSelected ? '#93c5fd' : '#ffffff',
      text: '#ffffff',
    };
  }
  if (scooter.status === 'in_use' || scooter.status === 'reserved') {
    return {
      bg: '#64748b',
      ring: isSelected ? '#cbd5e1' : '#ffffff',
      text: '#ffffff',
    };
  }
  if (scooter.batteryPercent >= 70) {
    return {
      bg: '#10b981',
      ring: isSelected ? '#6ee7b7' : '#ffffff',
      text: '#ffffff',
    };
  }
  if (scooter.batteryPercent >= 35) {
    return {
      bg: '#f59e0b',
      ring: isSelected ? '#fde68a' : '#ffffff',
      text: '#ffffff',
    };
  }
  return {
    bg: '#f43f5e',
    ring: isSelected ? '#fda4af' : '#ffffff',
    text: '#ffffff',
  };
}

function createScooterIcon(scooter: Scooter, isSelected: boolean): L.DivIcon {
  const colors = getPinColors(scooter, isSelected);
  const scale = isSelected ? 'transform: scale(1.18);' : '';
  const shadow = isSelected
    ? 'box-shadow: 0 12px 24px rgba(15, 23, 42, 0.35);'
    : 'box-shadow: 0 6px 14px rgba(15, 23, 42, 0.24);';

  const html = `
    <div style="display:flex;flex-direction:column;align-items:center;${scale}transition:transform 0.2s ease;">
      <div style="display:flex;align-items:center;gap:4px;padding:5px 9px;border-radius:9999px;background:${colors.bg};color:${colors.text};border:2.5px solid ${colors.ring};${shadow}font-weight:700;font-size:12px;line-height:1;white-space:nowrap;">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="5.5" cy="17.5" r="2.5"></circle>
          <circle cx="18.5" cy="17.5" r="2.5"></circle>
          <path d="M15 6h-3l2 9H8"></path>
          <path d="M15 6l2.5 9"></path>
          <path d="M12 6h4"></path>
        </svg>
        <span>${scooter.batteryPercent}%</span>
      </div>
      <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:7px solid ${colors.bg};margin-top:-1px;"></div>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'scooter-pin-wrapper',
    iconSize: [74, 38],
    iconAnchor: [37, 36],
  });
}

export function ScooterMap({
  scooters,
  selectedScooterId,
  userLocation,
  flyToTarget,
  mapTheme,
  onSelectScooter,
}: ScooterMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const clusterRef = useRef<L.MarkerClusterGroup | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const onSelectRef = useRef(onSelectScooter);
  onSelectRef.current = onSelectScooter;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [41.3111, 69.2797],
      zoom: 12,
      zoomControl: false,
      attributionControl: false,
    });

    L.control.attribution({ prefix: false, position: 'bottomright' }).addTo(map);
    L.control.zoom({ position: 'bottomleft' }).addTo(map);

    const initial = TILE_LAYERS[mapTheme];
    tileLayerRef.current = L.tileLayer(initial.url, initial.options).addTo(map);

    const clusterGroup = L.markerClusterGroup({
      maxClusterRadius: 52,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      iconCreateFunction: (cluster) => {
        const count = cluster.getChildCount();
        const size = count >= 30 ? 50 : count >= 10 ? 44 : 38;
        const bg =
          count >= 30
            ? 'linear-gradient(135deg, #0f172a, #1e293b)'
            : count >= 10
              ? 'linear-gradient(135deg, #059669, #0d9488)'
              : 'linear-gradient(135deg, #10b981, #14b8a6)';
        return L.divIcon({
          html: `<div class="scooter-cluster-badge" style="width:${size}px;height:${size}px;background:${bg};">${count}</div>`,
          className: 'scooter-cluster-icon',
          iconSize: L.point(size, size),
        });
      },
    });

    map.addLayer(clusterGroup);
    mapRef.current = map;
    clusterRef.current = clusterGroup;

    const resizeTimer = setTimeout(() => map.invalidateSize(), 150);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      clusterRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
    }
    const next = TILE_LAYERS[mapTheme];
    tileLayerRef.current = L.tileLayer(next.url, next.options).addTo(map);
  }, [mapTheme]);

  useEffect(() => {
    const cluster = clusterRef.current;
    if (!cluster) return;
    cluster.clearLayers();

    const markers = scooters.map((scooter) => {
      const marker = L.marker([scooter.latitude, scooter.longitude], {
        icon: createScooterIcon(scooter, scooter.id === selectedScooterId),
      });
      marker.on('click', () => {
        onSelectRef.current(scooter);
      });
      return marker;
    });

    cluster.addLayers(markers);
  }, [scooters, selectedScooterId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (userLocation) {
      const icon = L.divIcon({
        html: '<div class="user-location-dot"></div>',
        className: 'scooter-pin-wrapper',
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });
      if (!userMarkerRef.current) {
        userMarkerRef.current = L.marker([userLocation.lat, userLocation.lng], {
          icon,
          zIndexOffset: 1000,
        }).addTo(map);
      } else {
        userMarkerRef.current.setLatLng([userLocation.lat, userLocation.lng]);
      }
    } else if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }
  }, [userLocation]);

  useEffect(() => {
    if (!flyToTarget || !mapRef.current) return;
    mapRef.current.flyTo(
      [flyToTarget.lat, flyToTarget.lng],
      flyToTarget.zoom ?? 15,
      { duration: 0.7 },
    );
  }, [flyToTarget]);

  return <div ref={containerRef} className="h-full w-full" />;
}
