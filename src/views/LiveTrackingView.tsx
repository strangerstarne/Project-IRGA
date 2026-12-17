import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Navigation,
  MapPin,
  Car,
  Gauge,
  Radio,
  Search,
  Phone,
  MessageSquare,
  Crosshair,
  Route as RouteIcon,
  ZoomIn,
  ZoomOut,
  Layers,
  X,
  AlertTriangle,
  Truck,
  Bike,
  Activity,
  Satellite,
  Map as MapIcon,
  Zap,
  Compass,
  Play,
  Pause,
} from 'lucide-react';
import {
  APIProvider,
  Map,
  AdvancedMarker,
  InfoWindow,
  useMap,
} from '@vis.gl/react-google-maps';
import { Vehicle, OrderItem, Driver, UnexpectedTask } from '../types';
import { PLANT_1_NAME, PLANT_2_NAME, PLANT_5_NAME } from '../data/masterLocations';

const GOOGLE_MAPS_API_KEY =
  (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY || '';

interface LiveTrackingViewProps {
  vehicles: Vehicle[];
  orders: OrderItem[];
  drivers?: Driver[];
  unexpectedTasks?: UnexpectedTask[];
  onOpenVehicle: (vehicle: Vehicle) => void;
  onOpenOrder: (order: OrderItem) => void;
  onOpenUnexpectedModal?: (initialOrderId?: string, initialVehicleId?: string) => void;
}

interface MapVehicleMarker {
  vehicleId: string;
  nopol: string;
  model: string;
  category: string;
  status: 'dipakai' | 'tersedia' | 'menunggu' | 'perawatan' | 'nonaktif';
  speedKmH: number;
  driverName: string;
  driverPhone: string;
  driverAvatar: string;
  destination: string;
  destinationAddress: string;
  tripKm: number;
  totalKm: number;
  estimatedArrival: string;
  estimatedMinutes: number;
  headingText: string;
  headingDeg: number;
  fuelPercent: number;
  xPercent: number;
  yPercent: number;
  originName: string;
  trafficStatus: 'Lancar' | 'Padat Merayap' | 'Macet';
  orderNumber?: string;
  order?: OrderItem;
  routeTrailPoints: { x: number; y: number }[];
  routeLatLngTrail: { lat: number; lng: number }[];
  lat: number;
  lng: number;
  lastUpdatedGps: string;
  googleMapsQuery: string;
  unexpectedTask?: UnexpectedTask;
}

interface LiveGpsCoordState {
  lat: number;
  lng: number;
  speedKmH: number;
  headingDeg: number;
  stepIndex: number;
  lastUpdatedGps: string;
  trail: { lat: number; lng: number }[];
}

/**
 * Child component inside <Map> to synchronize camera (scope/zoom),
 * attach native Google Maps TrafficLayer, and draw the GPS breadcrumb Polyline.
 */
const MapControllerAndLayers: React.FC<{
  targetCenter: { lat: number; lng: number };
  targetZoom: number;
  scopeTriggerKey: string;
  showTrafficLayer: boolean;
  showBreadcrumbTrail: boolean;
  activeTrail: { lat: number; lng: number }[];
}> = ({
  targetCenter,
  targetZoom,
  scopeTriggerKey,
  showTrafficLayer,
  showBreadcrumbTrail,
  activeTrail,
}) => {
  const map = useMap();
  const trafficLayerRef = useRef<any>(null);
  const polylineRef = useRef<any>(null);

  // Pan and zoom when user selects a vehicle or changes map scope/zoom
  useEffect(() => {
    if (!map) return;
    map.panTo(targetCenter);
    map.setZoom(targetZoom);
  }, [map, scopeTriggerKey, targetZoom]);

  // Toggle native Google Maps TrafficLayer
  useEffect(() => {
    const gmaps = (window as any).google?.maps;
    if (!map || !gmaps) return;

    if (showTrafficLayer) {
      if (!trafficLayerRef.current) {
        trafficLayerRef.current = new gmaps.TrafficLayer();
      }
      trafficLayerRef.current.setMap(map);
    } else if (trafficLayerRef.current) {
      trafficLayerRef.current.setMap(null);
    }

    return () => {
      if (trafficLayerRef.current) {
        trafficLayerRef.current.setMap(null);
      }
    };
  }, [map, showTrafficLayer]);

  // Render GPS Breadcrumb Polyline on the Google Map
  useEffect(() => {
    const gmaps = (window as any).google?.maps;
    if (!map || !gmaps) return;

    if (polylineRef.current) {
      polylineRef.current.setMap(null);
      polylineRef.current = null;
    }

    if (showBreadcrumbTrail && activeTrail.length > 1) {
      polylineRef.current = new gmaps.Polyline({
        path: activeTrail,
        geodesic: true,
        strokeColor: '#013684',
        strokeOpacity: 0.9,
        strokeWeight: 4,
        map,
      });
    }

    return () => {
      if (polylineRef.current) {
        polylineRef.current.setMap(null);
      }
    };
  }, [map, showBreadcrumbTrail, activeTrail]);

  return null;
};

export const LiveTrackingView: React.FC<LiveTrackingViewProps> = ({
  vehicles = [],
  orders,
  unexpectedTasks = [],
  onOpenOrder,
  onOpenUnexpectedModal,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('semua');
  const [statusFilter, setStatusFilter] = useState<'dipakai_only' | 'semua'>('dipakai_only');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('veh-innova-1394');
  const [showInfowindow, setShowInfowindow] = useState<boolean>(true);
  const [isLiveGpsActive, setIsLiveGpsActive] = useState<boolean>(true);

  // Google Maps Controls: Default vs Satelit + Detail Peta Lalu Lintas + Full Jawa Timur vs Track Unit
  const [mapType, setMapType] = useState<'default' | 'satelit'>('satelit');
  const [showTrafficLayer, setShowTrafficLayer] = useState<boolean>(true);
  const [showBreadcrumbTrail, setShowBreadcrumbTrail] = useState<boolean>(true);
  const [mapZoom, setMapZoom] = useState<number>(1);
  const [toastNotice, setToastNotice] = useState<string | null>(null);
  const [mapScope, setMapScope] = useState<'jatim_full' | 'unit_focus' | 'hq' | 'plant1' | 'plant2' | 'plant5'>('jatim_full');
  const [interactiveWebMap, setInteractiveWebMap] = useState<boolean>(true);

  // Real-time GPS coordinate telemetry state for 'dipakai' vehicles
  const [liveGpsCoords, setLiveGpsCoords] = useState<Record<string, LiveGpsCoordState>>({});

  // Modal: Hubungi Driver
  const [contactModalData, setContactModalData] = useState<{
    driverName: string;
    driverPhone: string;
    nopol: string;
    destination: string;
  } | null>(null);
  const [contactMessage, setContactMessage] = useState<string>(
    'Halo, mohon konfirmasi posisi armada dan kondisi lalu lintas menuju lokasi tujuan.'
  );

  // Official PT Indoprima Gemilang Plants + Key Regional Hubs (Real East Java Coordinates)
  const landmarks = [
    { name: PLANT_2_NAME, type: 'hq', x: 52, y: 42, lat: -7.2458, lng: 112.6775, code: 'P2/HQ', query: 'PT+Indoprima+Gemilang+Margomulyo+Surabaya' },
    { name: PLANT_5_NAME, type: 'plant', x: 30, y: 20, lat: -7.1852, lng: 112.6518, code: 'P5', query: 'Jalan+Mayjend+Sungkono+Gresik+Jawa+Timur' },
    { name: PLANT_1_NAME, type: 'plant', x: 14, y: 78, lat: -7.5894, lng: 111.9042, code: 'P1', query: 'Nganjuk+Jawa+Timur' },
    { name: 'Kawasan SIER Rungkut', type: 'industry', x: 62, y: 60, lat: -7.3315, lng: 112.7682, code: 'SIER', query: 'Kawasan+Industri+SIER+Rungkut+Surabaya' },
    { name: 'Bandara Juanda (SUB)', type: 'airport', x: 70, y: 72, lat: -7.3798, lng: 112.7869, code: 'SUB', query: 'Bandara+Internasional+Juanda+Surabaya' },
    { name: 'Simpang Tol Waru', type: 'toll', x: 54, y: 56, lat: -7.3452, lng: 112.7285, code: 'WARU', query: 'Bundaran+Waru+Surabaya' },
  ];

  // Traffic Corridors Data for Detail Peta Lalu Lintas
  const trafficCorridors = [
    {
      id: 'trf-1',
      corridor: `${PLANT_2_NAME} (Koridor Margomulyo – Tandes)`,
      roadName: 'Jl. Raya Margomulyo – Tandes',
      status: 'Padat',
      color: '#EA4335',
      avgSpeed: '18 km/jam',
      delayText: '+12 mnt (Antrean Truk Kontainer)',
    },
    {
      id: 'trf-2',
      corridor: `${PLANT_2_NAME} ➔ ${PLANT_5_NAME}`,
      roadName: 'Tol Surabaya–Gresik (Romokalisari – Kebomas)',
      status: 'Lancar',
      color: '#188038',
      avgSpeed: '74 km/jam',
      delayText: 'Normal (0 mnt tundaan)',
    },
    {
      id: 'trf-3',
      corridor: `${PLANT_2_NAME} ➔ ${PLANT_1_NAME}`,
      roadName: 'Tol Trans Jawa (Sumo – Kertosono – Nganjuk)',
      status: 'Lancar',
      color: '#188038',
      avgSpeed: '82 km/jam',
      delayText: 'Lancar Jaya',
    },
    {
      id: 'trf-4',
      corridor: 'Simpang Dupak ➔ Bundaran Waru / SIER / Juanda',
      roadName: 'Tol Dupak – Waru & Jl. Ahmad Yani',
      status: 'Padat Merayap',
      color: '#F59E0B',
      avgSpeed: '32 km/jam',
      delayText: '+7 mnt jelang Exit Waru',
    },
  ];

  // Base vehicle definitions + any additional 'dipakai' vehicles from props
  const baseVehicles: MapVehicleMarker[] = useMemo(() => {
    const findUt = (nopol: string) =>
      unexpectedTasks.find((u) => !u.id.startsWith('ut-hist-') && u.vehicleNopol === nopol);

    const coreList: MapVehicleMarker[] = [
      {
        vehicleId: 'veh-innova-1394',
        nopol: 'L 1394 IJ',
        model: 'Toyota Kijang Innova 2.0 G',
        category: 'Mobil Operasional Umum',
        status: 'dipakai',
        speedKmH: 52,
        driverName: 'Agus Setiawan',
        driverPhone: '0812-3456-7891',
        driverAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80',
        destination: `${PLANT_5_NAME} (Tiba di Gresik)`,
        destinationAddress: 'Kawasan Industri Mayjend Sungkono KM 18, Gresik',
        tripKm: 22.0,
        totalKm: 22.0,
        estimatedArrival: '12:03 WIB (+Tugas Tambahan HIJAU)',
        estimatedMinutes: 18,
        headingText: 'Gresik - Plant Casting ➔ Surabaya - Plant Breaklining',
        headingDeg: 135,
        fuelPercent: 78,
        xPercent: 32,
        yPercent: 22,
        originName: 'Surabaya - Headquarter',
        trafficStatus: 'Lancar',
        orderNumber: 'ORD-2610-0051',
        order: orders.find((o) => o.orderNumber === 'ORD-2610-0051') || orders[0],
        routeTrailPoints: [
          { x: 52, y: 42 },
          { x: 42, y: 31 },
          { x: 32, y: 22 },
        ],
        routeLatLngTrail: [
          { lat: -7.2458, lng: 112.6775 },
          { lat: -7.2145, lng: 112.6621 },
          { lat: -7.1852, lng: 112.6518 },
        ],
        lat: -7.1852,
        lng: 112.6518,
        lastUpdatedGps: 'Baru saja',
        googleMapsQuery: 'Jalan+Mayjend+Sungkono+Kebomas+Gresik,Jawa+Timur',
        unexpectedTask: findUt('L 1394 IJ'),
      },
      {
        vehicleId: 'veh-9',
        nopol: 'L 8391 AK',
        model: 'Mitsubishi Colt DS FE71 Box',
        category: 'Truk',
        status: 'dipakai',
        speedKmH: 64,
        driverName: 'Hendra Saputra',
        driverPhone: '0812-3456-7894',
        driverAvatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=120&q=80',
        destination: PLANT_5_NAME,
        destinationAddress: 'Kawasan Industri Mayjend Sungkono KM 18, Gresik',
        tripKm: 14.2,
        totalKm: 18.0,
        estimatedArrival: '14:38 WIB',
        estimatedMinutes: 9,
        headingText: 'Exit Tol Romokalisari Gresik (Muatan 2.400 kg)',
        headingDeg: 310,
        fuelPercent: 78,
        xPercent: 36,
        yPercent: 27,
        originName: PLANT_2_NAME,
        trafficStatus: 'Lancar',
        orderNumber: 'ORD-2610-0044',
        order: orders.find((o) => o.orderNumber === 'ORD-2610-0044') || orders[2],
        routeTrailPoints: [
          { x: 45, y: 36 },
          { x: 40, y: 31 },
          { x: 36, y: 27 },
          { x: 30, y: 20 },
        ],
        routeLatLngTrail: [
          { lat: -7.2458, lng: 112.6775 },
          { lat: -7.2210, lng: 112.6680 },
          { lat: -7.1995, lng: 112.6592 },
        ],
        lat: -7.1995,
        lng: 112.6592,
        lastUpdatedGps: 'Baru saja',
        googleMapsQuery: 'Jalan+Mayjend+Sungkono+Kebomas+Gresik,Jawa+Timur',
        unexpectedTask: findUt('L 8391 AK'),
      },
      {
        vehicleId: 'veh-jaecoo-ev',
        nopol: 'L 1902 UUI',
        model: 'Jaecoo J5 EV Executive',
        category: 'Mobil Operasional Tamu',
        status: 'dipakai',
        speedKmH: 72,
        driverName: 'Slamet Riyadi',
        driverPhone: '0812-3456-7896',
        driverAvatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=120&q=80',
        destination: 'Bandara Internasional Juanda T2 (Jalur Darurat)',
        destinationAddress: 'Jl. Ir. H. Juanda, Betro, Sedati, Sidoarjo',
        tripKm: 16.4,
        totalKm: 28.0,
        estimatedArrival: '12:55 WIB',
        estimatedMinutes: 22,
        headingText: 'Tol Waru – Juanda KM 08 (Lancar)',
        headingDeg: 145,
        fuelPercent: 86,
        xPercent: 64,
        yPercent: 65,
        originName: PLANT_2_NAME,
        trafficStatus: 'Lancar',
        orderNumber: 'ORD-2610-0046',
        order: orders.find((o) => o.orderNumber === 'ORD-2610-0046') || orders[1],
        routeTrailPoints: [
          { x: 52, y: 42 },
          { x: 55, y: 56 },
          { x: 64, y: 65 },
          { x: 70, y: 72 },
        ],
        routeLatLngTrail: [
          { lat: -7.2458, lng: 112.6775 },
          { lat: -7.3452, lng: 112.7285 },
          { lat: -7.3798, lng: 112.7869 },
        ],
        lat: -7.3798,
        lng: 112.7869,
        lastUpdatedGps: 'Baru saja',
        googleMapsQuery: 'Bandara+Internasional+Juanda+Surabaya',
        unexpectedTask: findUt('L 1902 UUI'),
      },
      {
        vehicleId: 'veh-2',
        nopol: 'L 1953 PG',
        model: 'Avanza 1.5 G CVT',
        category: 'Mobil Operasional Umum',
        status: 'dipakai',
        speedKmH: 34,
        driverName: 'Bambang Wahyudi',
        driverPhone: '0812-3456-7892',
        driverAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=120&q=80',
        destination: 'Kawasan SIER Rungkut Surabaya',
        destinationAddress: 'Jl. Rungkut Industri III No. 12, Surabaya',
        tripKm: 14.8,
        totalKm: 22.0,
        estimatedArrival: '14:45 WIB',
        estimatedMinutes: 18,
        headingText: 'Tol Dupak ➔ Waru (Padat Merayap)',
        headingDeg: 140,
        fuelPercent: 65,
        xPercent: 55,
        yPercent: 51,
        originName: PLANT_2_NAME,
        trafficStatus: 'Padat Merayap',
        orderNumber: 'ORD-2610-0041',
        order: orders[0],
        routeTrailPoints: [
          { x: 45, y: 36 },
          { x: 50, y: 44 },
          { x: 55, y: 51 },
          { x: 62, y: 60 },
        ],
        routeLatLngTrail: [
          { lat: -7.2458, lng: 112.6775 },
          { lat: -7.2915, lng: 112.7320 },
          { lat: -7.3315, lng: 112.7682 },
        ],
        lat: -7.3315,
        lng: 112.7682,
        lastUpdatedGps: 'Baru saja',
        googleMapsQuery: 'Kawasan+Industri+SIER+Rungkut+Surabaya,Jawa+Timur',
        unexpectedTask: findUt('L 1953 PG'),
      },
      {
        vehicleId: 'veh-4',
        nopol: 'L 9201 IG',
        model: 'HiAce Commuter 2.8 D',
        category: 'Mobil Operasional Tamu',
        status: 'dipakai',
        speedKmH: 78,
        driverName: 'Dwi Kurniawan',
        driverPhone: '0812-3456-7893',
        driverAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=120&q=80',
        destination: PLANT_1_NAME,
        destinationAddress: 'Jl. Raya Surabaya-Madiun KM 68, Nganjuk',
        tripKm: 64.5,
        totalKm: 108.0,
        estimatedArrival: '15:25 WIB',
        estimatedMinutes: 35,
        headingText: 'Tol Sumo – Mojokerto KM 712 (Lancar)',
        headingDeg: 235,
        fuelPercent: 60,
        xPercent: 28,
        yPercent: 68,
        originName: PLANT_2_NAME,
        trafficStatus: 'Lancar',
        orderNumber: 'ORD-2610-0040',
        order: orders[1],
        routeTrailPoints: [
          { x: 52, y: 42 },
          { x: 46, y: 54 },
          { x: 28, y: 68 },
          { x: 14, y: 78 },
        ],
        routeLatLngTrail: [
          { lat: -7.2458, lng: 112.6775 },
          { lat: -7.4120, lng: 112.3450 },
          { lat: -7.5894, lng: 111.9042 },
        ],
        lat: -7.5894,
        lng: 111.9042,
        lastUpdatedGps: 'Baru saja',
        googleMapsQuery: 'Nganjuk,Jawa+Timur',
      },
      {
        vehicleId: 'veh-1',
        nopol: 'L 1024 IG',
        model: 'Innova Zenix 2.0 V',
        category: 'Mobil Operasional Umum',
        status: 'tersedia',
        speedKmH: 0,
        driverName: 'Joko Susilo',
        driverPhone: '0812-3456-7895',
        driverAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80',
        destination: `Standby Pool ${PLANT_2_NAME}`,
        destinationAddress: 'Jl. Margomulyo Indah Blok A-14, Surabaya',
        tripKm: 0,
        totalKm: 0,
        estimatedArrival: 'Standby Siap Jalan',
        estimatedMinutes: 0,
        headingText: 'Parkir Pool Plant 2',
        headingDeg: 0,
        fuelPercent: 82,
        xPercent: 43,
        yPercent: 38,
        originName: PLANT_2_NAME,
        trafficStatus: 'Lancar',
        routeTrailPoints: [],
        routeLatLngTrail: [{ lat: -7.2458, lng: 112.6775 }],
        lat: -7.2458,
        lng: 112.6775,
        lastUpdatedGps: 'Standby',
        googleMapsQuery: 'Jalan+Margomulyo+Indah+Surabaya,Jawa+Timur',
      },
    ];

    // Also include any dynamically assigned 'dipakai' vehicles from the vehicles prop
    const existingNopols = new Set(coreList.map((c) => c.nopol));
    const dynamicDipakai = vehicles
      .filter((v) => v.status === 'dipakai' && !existingNopols.has(v.nopol))
      .map((v, idx): MapVehicleMarker => {
        const baseLat = -7.265 - idx * 0.032;
        const baseLng = 112.695 + idx * 0.028;
        return {
          vehicleId: v.id,
          nopol: v.nopol,
          model: `${v.brand} ${v.model}`,
          category: v.category,
          status: 'dipakai',
          speedKmH: 56,
          driverName: v.defaultDriverName || 'Driver Operasional',
          driverPhone: '0812-3456-7800',
          driverAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80',
          destination: v.baseLocation || PLANT_2_NAME,
          destinationAddress: 'Koridor Operasional Jawa Timur',
          tripKm: 12.5,
          totalKm: 25.0,
          estimatedArrival: '15:10 WIB',
          estimatedMinutes: 15,
          headingText: 'Dalam Perjalanan Dinas Aktif',
          headingDeg: 120,
          fuelPercent: v.fuelLevelPercent || 75,
          xPercent: 48,
          yPercent: 45,
          originName: PLANT_2_NAME,
          trafficStatus: 'Lancar',
          routeTrailPoints: [
            { x: 52, y: 42 },
            { x: 48, y: 45 },
          ],
          routeLatLngTrail: [
            { lat: -7.2458, lng: 112.6775 },
            { lat: baseLat, lng: baseLng },
          ],
          lat: baseLat,
          lng: baseLng,
          lastUpdatedGps: 'Baru saja',
          googleMapsQuery: `${baseLat},${baseLng}`,
          unexpectedTask: findUt(v.nopol),
        };
      });

    return [...coreList, ...dynamicDipakai];
  }, [vehicles, orders, unexpectedTasks]);

  // Real-time GPS coordinate ticker for vehicles with status === 'dipakai'
  useEffect(() => {
    if (!isLiveGpsActive) return;

    const interval = setInterval(() => {
      const nowStr = new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      setLiveGpsCoords((prev) => {
        const next: Record<string, LiveGpsCoordState> = { ...prev };
        baseVehicles.forEach((v, idx) => {
          if (v.status !== 'dipakai') return;
          const current = prev[v.vehicleId] || {
            lat: v.lat,
            lng: v.lng,
            speedKmH: v.speedKmH,
            headingDeg: v.headingDeg,
            stepIndex: 0,
            lastUpdatedGps: nowStr,
            trail: v.routeLatLngTrail,
          };

          const step = current.stepIndex + 1;
          // Smoothly oscillate along corridor direction to simulate real-time GPS movement
          const directionSign = step % 20 < 10 ? 1 : -1;
          const dLat = directionSign * (0.00045 + (idx % 3) * 0.00018);
          const dLng = directionSign * (0.00055 + (idx % 2) * 0.00022);
          const newLat = Number((current.lat + dLat).toFixed(5));
          const newLng = Number((current.lng + dLng).toFixed(5));
          const speedDelta = ((step + idx) % 5) - 2;
          const newSpeed = Math.max(24, Math.min(92, v.speedKmH + speedDelta * 2));
          const newHeading = (v.headingDeg + ((step * 3) % 15)) % 360;

          next[v.vehicleId] = {
            lat: newLat,
            lng: newLng,
            speedKmH: newSpeed,
            headingDeg: newHeading,
            stepIndex: step,
            lastUpdatedGps: `${nowStr} WIB`,
            trail: [...current.trail.slice(-6), { lat: newLat, lng: newLng }],
          };
        });
        return next;
      });
    }, 2500);

    return () => clearInterval(interval);
  }, [isLiveGpsActive, baseVehicles]);

  // Merge baseVehicles with live real-time coordinates
  const mapVehicles: MapVehicleMarker[] = useMemo(() => {
    return baseVehicles.map((v) => {
      const live = liveGpsCoords[v.vehicleId];
      if (!live || v.status !== 'dipakai') return v;
      return {
        ...v,
        lat: live.lat,
        lng: live.lng,
        speedKmH: live.speedKmH,
        headingDeg: live.headingDeg,
        lastUpdatedGps: live.lastUpdatedGps,
        routeLatLngTrail: live.trail,
      };
    });
  }, [baseVehicles, liveGpsCoords]);

  const dipakaiVehicles = useMemo(
    () => mapVehicles.filter((v) => v.status === 'dipakai'),
    [mapVehicles]
  );

  const filteredVehicles = useMemo(() => {
    return mapVehicles.filter((v) => {
      if (statusFilter === 'dipakai_only' && v.status !== 'dipakai') {
        return false;
      }
      if (categoryFilter !== 'semua') {
        if (!v.category.toLowerCase().includes(categoryFilter.toLowerCase())) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          v.nopol.toLowerCase().includes(q) ||
          v.model.toLowerCase().includes(q) ||
          v.driverName.toLowerCase().includes(q) ||
          v.destination.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [mapVehicles, statusFilter, categoryFilter, searchQuery]);

  const activeMarker = useMemo(() => {
    return (
      mapVehicles.find((m) => m.vehicleId === selectedVehicleId) ||
      dipakaiVehicles[0] ||
      mapVehicles[0]
    );
  }, [mapVehicles, dipakaiVehicles, selectedVehicleId]);

  const handleCenterOnVehicle = (vehicleId: string) => {
    setSelectedVehicleId(vehicleId);
    setMapScope('unit_focus');
    setShowInfowindow(true);
  };

  // Compute target center & zoom for Google Maps API camera
  const mapCameraTarget = useMemo(() => {
    const baseZoom = Math.round(
      (mapScope === 'jatim_full' ? 10 : 14) * mapZoom
    );
    const clampedZoom = Math.max(7, Math.min(18, baseZoom));

    let center = { lat: -7.285, lng: 112.62 };
    if (mapScope === 'unit_focus' && activeMarker) {
      center = { lat: activeMarker.lat, lng: activeMarker.lng };
    } else if (mapScope === 'hq') {
      center = { lat: -7.2512, lng: 112.6845 };
    } else if (mapScope === 'plant2') {
      center = { lat: -7.2458, lng: 112.6775 };
    } else if (mapScope === 'plant5') {
      center = { lat: -7.1852, lng: 112.6518 };
    } else if (mapScope === 'plant1') {
      center = { lat: -7.5894, lng: 111.9042 };
    }

    return {
      center,
      zoom: clampedZoom,
      scopeKey: `${mapScope}-${selectedVehicleId}`,
    };
  }, [mapScope, activeMarker, mapZoom, selectedVehicleId]);

  const handleOpenContactModal = (marker: MapVehicleMarker) => {
    setContactModalData({
      driverName: marker.driverName,
      driverPhone: marker.driverPhone,
      nopol: marker.nopol,
      destination: marker.destination,
    });
  };

  return (
    <div className="space-y-4">
      {/* Toast Notice */}
      {toastNotice && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0A2457] text-white px-4 py-3 rounded-xl shadow-2xl border border-white/15 flex items-center gap-2.5 text-xs font-bold animate-in fade-in">
          <span>{toastNotice}</span>
          <button onClick={() => setToastNotice(null)} className="text-white/70 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ================= PAGE TOP HEADER ================= */}
      <div className="bg-white p-4.5 rounded-2xl border border-[#E3E8F0] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#013684] uppercase tracking-wider">
            <Radio className="w-4 h-4 text-[#EE020E] animate-pulse" />
            <span>Google Maps JavaScript API · Real-Time GPS Telematics</span>
            <span>·</span>
            <span>PT Indoprima Gemilang</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-[#0F1B33] mt-0.5">
            Live Tracking Armada &amp; Koordinat Real-Time (Status: Dipakai)
          </h1>
          <p className="text-xs text-[#5B6B85]">
            Integrasi Google Maps API untuk memantau koordinat Latitude/Longitude real-time dari setiap kendaraan berstatus <b>Dipakai</b> antar Headquarter Surabaya, Plant 2, Plant 5 Gresik &amp; Plant 1 Nganjuk.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsLiveGpsActive((prev) => !prev)}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border transition-all cursor-pointer ${
              isLiveGpsActive
                ? 'bg-blue-50 text-[#013684] border-blue-200'
                : 'bg-slate-100 text-slate-700 border-slate-300'
            }`}
            title="Aktifkan/Jeda pembaruan koordinat GPS real-time"
          >
            {isLiveGpsActive ? (
              <>
                <Pause className="w-3.5 h-3.5 text-[#013684]" />
                <span>GPS Stream: Live (2.5d)</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 text-slate-700" />
                <span>GPS Stream: Dijeda</span>
              </>
            )}
          </button>

          {onOpenUnexpectedModal && (
            <button
              type="button"
              onClick={() =>
                onOpenUnexpectedModal(
                  activeMarker?.order?.id,
                  activeMarker?.vehicleId
                )
              }
              className="px-3.5 py-2 rounded-xl bg-[#EE020E] hover:bg-[#c5020c] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              <span>+ Tugas Mendadak</span>
            </button>
          )}
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span>{dipakaiVehicles.length} Armada Dipakai (On-Trip)</span>
          </span>
        </div>
      </div>

      {/* ================= REAL-TIME COORDINATE TELEMETRY STRIP (STATUS: DIPAKAI) ================= */}
      <div className="bg-white p-3.5 rounded-2xl border border-[#E3E8F0] shadow-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#0F1B33]">
            <Compass className="w-4 h-4 text-[#013684]" />
            <span>Telemetri Koordinat GPS Real-Time — Kendaraan Berstatus &apos;Dipakai&apos; ({dipakaiVehicles.length} Unit)</span>
          </div>
          <span className="text-[11px] font-semibold text-[#5B6B85]">
            Klik kartu koordinat untuk memusatkan kamera Google Maps ke posisi kendaraan
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {dipakaiVehicles.map((veh) => {
            const isSelected = activeMarker?.vehicleId === veh.vehicleId;
            return (
              <button
                key={veh.vehicleId}
                type="button"
                onClick={() => handleCenterOnVehicle(veh.vehicleId)}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#E6EEFB] border-[#013684] ring-1 ring-[#013684]'
                    : 'bg-[#F8FAFC] border-[#E3E8F0] hover:bg-white hover:border-[#013684]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono font-extrabold text-xs text-[#013684]">
                    {veh.nopol}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-blue-100 text-[#013684] font-mono text-[10px] font-bold">
                    {veh.speedKmH} km/j
                  </span>
                </div>
                <div className="mt-1 font-mono text-[11px] font-bold text-[#0F1B33] bg-white px-2 py-1 rounded border border-[#E3E8F0] flex items-center justify-between">
                  <span>
                    {veh.lat.toFixed(5)}, {veh.lng.toFixed(5)}
                  </span>
                  <Navigation
                    className="w-3 h-3 text-[#EE020E] shrink-0"
                    style={{ transform: `rotate(${veh.headingDeg}deg)` }}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px] text-[#5B6B85] truncate">
                  <span className="truncate">{veh.driverName}</span>
                  <span className="font-mono text-[9px] text-emerald-700 font-semibold">
                    {veh.lastUpdatedGps}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================= MAIN CONTAINER: LEFT LIST & GOOGLE MAPS (RIGHT) ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* PANEL KIRI (Cols 1-4): DAFTAR KENDARAAN */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-4.5 border border-[#E3E8F0] shadow-xs space-y-3.5 flex flex-col">
          <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
            <div>
              <h2 className="text-sm font-bold text-[#0F1B33]">Daftar Armada Live GPS</h2>
              <span className="text-[11px] text-[#5B6B85]">Klik unit untuk fokus koordinat Google Maps</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#013684] text-white text-xs font-bold">
              {filteredVehicles.length} Unit
            </span>
          </div>

          {/* Filter Status: Hanya Dipakai vs Semua */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F4F6FA] border border-[#E3E8F0] text-xs font-bold">
            <button
              type="button"
              onClick={() => setStatusFilter('dipakai_only')}
              className={`py-1.5 px-2 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'dipakai_only'
                  ? 'bg-[#013684] text-white shadow-xs'
                  : 'text-[#5B6B85] hover:text-[#0F1B33]'
              }`}
            >
              Status: Dipakai ({dipakaiVehicles.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('semua')}
              className={`py-1.5 px-2 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'semua'
                  ? 'bg-[#013684] text-white shadow-xs'
                  : 'text-[#5B6B85] hover:text-[#0F1B33]'
              }`}
            >
              Semua Armada ({mapVehicles.length})
            </button>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#5B6B85] absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Cari plat nomor, driver, plant tujuan..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#013684]/20 font-medium"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-1 text-xs">
            {[
              { id: 'semua', label: 'Semua' },
              { id: 'Umum', label: 'Umum' },
              { id: 'Tamu', label: 'Tamu VIP' },
              { id: 'Truk', label: 'Truk' },
              { id: 'Motor', label: 'Motor' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setCategoryFilter(f.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors whitespace-nowrap cursor-pointer ${
                  categoryFilter === f.id
                    ? 'bg-[#013684] text-white border-[#013684]'
                    : 'bg-[#F4F6FA] text-[#5B6B85] border-[#E3E8F0] hover:bg-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="space-y-2.5 max-h-[590px] overflow-y-auto pr-1">
            {filteredVehicles.map((item) => {
              const isSelected = selectedVehicleId === item.vehicleId;
              const isMoving = item.status === 'dipakai';

              return (
                <div
                  key={item.vehicleId}
                  onClick={() => handleCenterOnVehicle(item.vehicleId)}
                  className={`p-3.5 rounded-xl border text-xs cursor-pointer transition-all space-y-2 relative ${
                    isSelected
                      ? 'bg-[#E6EEFB] border-[#013684] shadow-xs ring-1 ring-[#013684]'
                      : 'border-[#E3E8F0] bg-white hover:bg-[#F8FAFC] hover:border-[#CBD5E1]'
                  }`}
                >
                  {isSelected && (
                    <div className="absolute left-0 top-2 bottom-2 w-1 bg-[#EE020E] rounded-r-md" />
                  )}

                  <div className="flex items-center justify-between pl-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-xs text-[#013684]">
                        {item.nopol}
                      </span>
                      <span className="text-[10px] text-[#5B6B85]">· {item.model}</span>
                      {item.unexpectedTask && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold text-white ${
                            item.unexpectedTask.isEmergencyLane
                              ? 'bg-[#EE020E] animate-pulse'
                              : item.unexpectedTask.impactColor === 'HIJAU'
                              ? 'bg-emerald-600'
                              : item.unexpectedTask.impactColor === 'KUNING'
                              ? 'bg-amber-500'
                              : 'bg-[#EE020E]'
                          }`}
                        >
                          {item.unexpectedTask.isEmergencyLane
                            ? 'Jalur Darurat'
                            : `Tak Terduga (${item.unexpectedTask.impactColor})`}
                        </span>
                      )}
                    </div>

                    {isMoving ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-[#013684] flex items-center gap-1">
                        <Gauge className="w-3 h-3" />
                        <span>{item.speedKmH} km/j</span>
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        Standby
                      </span>
                    )}
                  </div>

                  {/* Live GPS Coordinate Badge */}
                  <div className="pl-1 flex items-center justify-between text-[10px] font-mono bg-slate-50 px-2 py-1 rounded border border-slate-200">
                    <span className="text-[#013684] font-bold">
                      GPS: {item.lat.toFixed(5)}, {item.lng.toFixed(5)}
                    </span>
                    <span className="text-[#5B6B85]">Hdg {item.headingDeg}°</span>
                  </div>

                  <div className="flex items-center justify-between pl-1 text-[11px]">
                    <div className="flex items-center gap-2">
                      <img
                        src={item.driverAvatar}
                        alt={item.driverName}
                        className="w-6 h-6 rounded-full object-cover border border-[#E3E8F0]"
                      />
                      <span className="font-bold text-[#0F1B33]">{item.driverName}</span>
                    </div>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                        item.trafficStatus === 'Lancar'
                          ? 'bg-emerald-100 text-emerald-800'
                          : item.trafficStatus === 'Padat Merayap'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      Lalu Lintas: {item.trafficStatus}
                    </span>
                  </div>

                  <div className="p-2 bg-[#F8FAFC] rounded-lg border border-[#E3E8F0] text-[11px] space-y-1">
                    <div className="flex items-center gap-1.5 text-[#0F1B33] font-semibold truncate">
                      <MapPin className="w-3.5 h-3.5 text-[#EE020E] shrink-0" />
                      <span className="truncate">{item.destination}</span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-[#5B6B85]">
                      <span>Asal: {item.originName}</span>
                      {isMoving && (
                        <span className="text-[#013684] font-bold">
                          ETA {item.estimatedArrival}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ============================================================== */}
        {/* SISI KANAN (Cols 5-12): GOOGLE MAPS API REAL-TIME TRACKING     */}
        {/* ============================================================== */}
        <div className="lg:col-span-8 space-y-4">
          {/* Quick Scope Bar: Peta Full Jawa Timur & Track Location Plant / Armada */}
          <div className="bg-white p-3 rounded-2xl border border-[#E3E8F0] shadow-xs flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-extrabold text-[#013684] uppercase tracking-wider mr-1">
                Cakupan Google Maps:
              </span>
              {[
                { id: 'jatim_full', label: '🗺️ Peta Full Jawa Timur' },
                { id: 'unit_focus', label: `📍 Track Unit (${activeMarker.nopol})` },
                { id: 'hq', label: 'HQ Surabaya' },
                { id: 'plant2', label: 'Plant 2 Surabaya' },
                { id: 'plant5', label: 'Plant 5 Gresik' },
                { id: 'plant1', label: 'Plant 1 Nganjuk' },
              ].map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setMapScope(sc.id as any)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    mapScope === sc.id
                      ? 'bg-[#013684] text-white shadow-xs'
                      : 'bg-[#F4F6FA] text-[#0F1B33] hover:bg-[#E6EEFB] border border-[#E3E8F0]'
                  }`}
                >
                  {sc.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setInteractiveWebMap(!interactiveWebMap)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                interactiveWebMap
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : 'bg-slate-100 text-slate-700 border-slate-300'
              }`}
              title="Tampilkan koordinat GPS langsung pada setiap marker kendaraan"
            >
              {interactiveWebMap ? '📍 Label Koordinat Marker Aktif' : '📌 Label Ringkas'}
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-[#CBD5E1] shadow-md overflow-hidden relative flex flex-col justify-between min-h-[600px]">
            {/* ================= GOOGLE MAPS FLOATING TOP CONTROLS ================= */}
            <div className="absolute top-3.5 left-3.5 right-3.5 z-30 flex flex-wrap items-center justify-between gap-2.5 pointer-events-none">
              {/* Top-Left: Google Maps Mode Switcher (Peta Default vs Satelit) */}
              <div className="pointer-events-auto flex items-center bg-white/95 backdrop-blur-md p-1 rounded-xl shadow-lg border border-[#CBD5E1]">
                <button
                  type="button"
                  onClick={() => setMapType('default')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                    mapType === 'default'
                      ? 'bg-[#013684] text-white shadow-xs'
                      : 'text-[#0F1B33] hover:bg-[#F4F6FA]'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>Peta Default</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMapType('satelit')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                    mapType === 'satelit'
                      ? 'bg-[#0A2457] text-white shadow-xs'
                      : 'text-[#0F1B33] hover:bg-[#F4F6FA]'
                  }`}
                >
                  <Satellite className="w-3.5 h-3.5" />
                  <span>Satelit Google Maps</span>
                </button>

                <div className="h-5 w-[1px] bg-[#CBD5E1] mx-1.5" />

                {/* Toggle Detail Peta Lalu Lintas */}
                <button
                  type="button"
                  onClick={() => setShowTrafficLayer(!showTrafficLayer)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                    showTrafficLayer
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-[#F4F6FA] text-[#5B6B85] hover:text-[#0F1B33]'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>Lalu Lintas {showTrafficLayer ? '(Aktif)' : '(Nonaktif)'}</span>
                </button>
              </div>

              {/* Top-Right: Jejak Rute & Pusatkan */}
              <div className="pointer-events-auto flex items-center gap-1.5 bg-white/95 backdrop-blur-md p-1.5 rounded-xl shadow-lg border border-[#CBD5E1]">
                <button
                  type="button"
                  onClick={() => handleCenterOnVehicle(activeMarker.vehicleId)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#F4F6FA] hover:bg-[#E6EEFB] text-[#013684] flex items-center gap-1 border border-[#E3E8F0] cursor-pointer"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  <span>Track Unit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowBreadcrumbTrail(!showBreadcrumbTrail)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
                    showBreadcrumbTrail
                      ? 'bg-[#013684] text-white'
                      : 'bg-[#F4F6FA] text-[#5B6B85] border border-[#E3E8F0]'
                  }`}
                >
                  <RouteIcon className="w-3.5 h-3.5" />
                  <span>Jejak GPS</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenContactModal(activeMarker)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#EE020E] hover:bg-[#D0020C] text-white flex items-center gap-1 cursor-pointer"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Hubungi</span>
                </button>
              </div>
            </div>

            {/* ================= GOOGLE MAPS JAVASCRIPT API (@vis.gl/react-google-maps) ================= */}
            <div className="relative w-full h-[580px] overflow-hidden select-none">
              <APIProvider apiKey={GOOGLE_MAPS_API_KEY} libraries={['marker']}>
                <Map
                  mapId="DEMO_MAP_ID"
                  defaultCenter={{ lat: -7.285, lng: 112.62 }}
                  defaultZoom={10}
                  mapTypeId={mapType === 'satelit' ? 'hybrid' : 'roadmap'}
                  gestureHandling="greedy"
                  disableDefaultUI={true}
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                  className="w-full h-full"
                >
                  <MapControllerAndLayers
                    targetCenter={mapCameraTarget.center}
                    targetZoom={mapCameraTarget.zoom}
                    scopeTriggerKey={mapCameraTarget.scopeKey}
                    showTrafficLayer={showTrafficLayer}
                    showBreadcrumbTrail={showBreadcrumbTrail}
                    activeTrail={activeMarker?.routeLatLngTrail || []}
                  />

                  {/* Official Plant & Hub Landmark AdvancedMarkers */}
                  {landmarks.map((lm) => (
                    <AdvancedMarker
                      key={lm.code}
                      position={{ lat: lm.lat, lng: lm.lng }}
                      title={lm.name}
                    >
                      <div className="flex flex-col items-center pointer-events-none">
                        <div
                          className={`px-1.5 py-0.5 rounded-md text-[9px] font-extrabold text-white shadow-md border border-white ${
                            lm.type === 'hq'
                              ? 'bg-[#013684]'
                              : lm.type === 'plant'
                              ? 'bg-[#EE020E]'
                              : 'bg-slate-700'
                          }`}
                        >
                          {lm.code}
                        </div>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md shadow-sm border whitespace-nowrap mt-0.5 bg-white/95 text-[#0F1B33] border-[#CBD5E1]">
                          {lm.name}
                        </span>
                      </div>
                    </AdvancedMarker>
                  ))}

                  {/* Real-Time Vehicle AdvancedMarkers */}
                  {filteredVehicles.map((marker) => {
                    const isSelected = activeMarker?.vehicleId === marker.vehicleId;
                    let pinBg = 'bg-[#2E7BE6]';
                    if (marker.status === 'tersedia') pinBg = 'bg-[#12A150]';
                    if (marker.status === 'perawatan') pinBg = 'bg-[#9AA5B8]';

                    return (
                      <AdvancedMarker
                        key={marker.vehicleId}
                        position={{ lat: marker.lat, lng: marker.lng }}
                        onClick={() => {
                          setSelectedVehicleId(marker.vehicleId);
                          setShowInfowindow(true);
                        }}
                        title={`${marker.nopol} (${marker.lat.toFixed(5)}, ${marker.lng.toFixed(5)})`}
                      >
                        <div className="cursor-pointer flex flex-col items-center group">
                          <div className="relative flex items-center justify-center">
                            {marker.status === 'dipakai' && (
                              <span className="absolute -inset-2 rounded-full bg-blue-500 animate-ping opacity-50" />
                            )}
                            <div
                              className={`relative w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-white shadow-lg transition-transform group-hover:scale-125 ${pinBg} ${
                                isSelected ? 'ring-4 ring-[#EE020E]/70 scale-110' : ''
                              }`}
                            >
                              {marker.category === 'Truk' ? (
                                <Truck className="w-4 h-4" />
                              ) : marker.category === 'Sepeda Motor' ? (
                                <Bike className="w-4 h-4" />
                              ) : (
                                <Car className="w-4 h-4" />
                              )}
                            </div>
                          </div>

                          <div
                            className={`mt-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold shadow-md whitespace-nowrap flex flex-col items-center border border-black/10 ${
                              isSelected
                                ? 'bg-[#013684] text-white ring-1 ring-white'
                                : 'bg-white text-[#0F1B33]'
                            }`}
                          >
                            <div className="flex items-center gap-1">
                              <span>{marker.nopol}</span>
                              {marker.speedKmH > 0 && <span>· {marker.speedKmH} km/j</span>}
                            </div>
                            {interactiveWebMap && (
                              <span
                                className={`text-[9px] font-mono ${
                                  isSelected ? 'text-amber-300' : 'text-[#5B6B85]'
                                }`}
                              >
                                {marker.lat.toFixed(4)}, {marker.lng.toFixed(4)}
                              </span>
                            )}
                          </div>
                        </div>
                      </AdvancedMarker>
                    );
                  })}

                  {/* Active Vehicle InfoWindow */}
                  {showInfowindow && activeMarker && (
                    <InfoWindow
                      position={{ lat: activeMarker.lat, lng: activeMarker.lng }}
                      pixelOffset={[0, -42]}
                      onCloseClick={() => setShowInfowindow(false)}
                    >
                      <div className="w-64 p-1 text-xs space-y-2 text-[#0F1B33]">
                        <div className="border-b border-[#E3E8F0] pb-1.5">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="font-mono font-extrabold text-xs text-[#013684]">
                              {activeMarker.nopol}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                                activeMarker.status === 'dipakai'
                                  ? 'bg-blue-100 text-[#013684]'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {activeMarker.status}
                            </span>
                          </div>
                          <span className="text-[10px] text-[#5B6B85] block">
                            {activeMarker.model} · Driver: <b>{activeMarker.driverName}</b>
                          </span>
                        </div>

                        {/* Real-Time Coordinates Box inside InfoWindow */}
                        <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 font-mono text-[10px] space-y-0.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[#5B6B85]">Latitude:</span>
                            <span className="font-bold text-[#013684]">
                              {activeMarker.lat.toFixed(5)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-[#5B6B85]">Longitude:</span>
                            <span className="font-bold text-[#013684]">
                              {activeMarker.lng.toFixed(5)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-[#5B6B85]">Heading / Speed:</span>
                            <span className="font-bold text-[#0F1B33]">
                              {activeMarker.headingDeg}° · {activeMarker.speedKmH} km/j
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1 text-[11px]">
                          <div className="flex items-start gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#EE020E] shrink-0 mt-0.5" />
                            <div>
                              <span className="text-[10px] text-[#5B6B85] block">
                                Rute &amp; Tujuan:
                              </span>
                              <span className="font-bold text-[#0F1B33] leading-tight block">
                                {activeMarker.originName} ➔ {activeMarker.destination}
                              </span>
                            </div>
                          </div>

                          <div className="p-1.5 bg-[#E6EEFB]/60 rounded-lg border border-[#013684]/20 flex items-center justify-between text-[10px]">
                            <span className="text-[#013684] font-medium">Estimasi Tiba:</span>
                            <span className="font-bold text-[#013684]">
                              {activeMarker.estimatedArrival}
                            </span>
                          </div>
                        </div>

                        <div className="pt-1 flex items-center justify-between gap-1.5 border-t border-[#E3E8F0]">
                          <button
                            type="button"
                            onClick={() => handleOpenContactModal(activeMarker)}
                            className="flex-1 py-1.5 bg-[#013684] hover:bg-[#0A2457] text-white rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Phone className="w-3 h-3" />
                            <span>Hubungi Driver</span>
                          </button>

                          {activeMarker.order && (
                            <button
                              type="button"
                              onClick={() => onOpenOrder(activeMarker.order!)}
                              className="px-2.5 py-1.5 bg-[#F4F6FA] hover:bg-[#E6EEFB] text-[#013684] rounded-lg text-[10px] font-bold border border-[#E3E8F0] cursor-pointer"
                            >
                              Buka SPJ
                            </button>
                          )}
                        </div>
                      </div>
                    </InfoWindow>
                  )}
                </Map>
              </APIProvider>

              {/* ================= BOTTOM GOOGLE MAPS TRAFFIC LEGEND BAR ================= */}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 bg-white/95 backdrop-blur-md px-4 py-2 rounded-xl shadow-lg border border-[#CBD5E1] flex items-center gap-3 text-[11px]">
                <span className="font-extrabold text-[#0F1B33]">Lalu Lintas Langsung:</span>
                <span className="text-emerald-700 font-bold">Lancar</span>
                <div className="flex items-center gap-1">
                  <span className="w-6 h-2 rounded-xs bg-[#188038]" />
                  <span className="w-6 h-2 rounded-xs bg-[#84CC16]" />
                  <span className="w-6 h-2 rounded-xs bg-[#F59E0B]" />
                  <span className="w-6 h-2 rounded-xs bg-[#EA4335]" />
                  <span className="w-6 h-2 rounded-xs bg-[#991B1B]" />
                </div>
                <span className="text-[#EE020E] font-bold">Padat</span>
              </div>

              {/* Bottom Right: Zoom Controls */}
              <div className="absolute bottom-4 right-4 z-20 flex flex-col bg-white rounded-xl shadow-lg border border-[#CBD5E1] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setMapZoom(Math.min(1.8, Number((mapZoom + 0.2).toFixed(2))))}
                  className="p-2 text-[#5B6B85] hover:text-[#0F1B33] hover:bg-[#F4F6FA] border-b border-[#E3E8F0] cursor-pointer"
                  title="Perbesar"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setMapZoom(Math.max(0.8, Number((mapZoom - 0.2).toFixed(2))))}
                  className="p-2 text-[#5B6B85] hover:text-[#0F1B33] hover:bg-[#F4F6FA] cursor-pointer"
                  title="Perkecil"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* ================= DETAIL PETA LALU LINTAS ANTAR-PLANT ================= */}
          <div className="bg-white rounded-2xl p-4 border border-[#E3E8F0] shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#013684]" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F1B33]">
                  Detail Lalu Lintas Koridor Utama PT Indoprima Gemilang
                </h3>
              </div>
              <span className="text-[10px] font-semibold text-[#5B6B85]">
                Diperbarui langsung dari Google Maps Traffic
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {trafficCorridors.map((trf) => (
                <div
                  key={trf.id}
                  className="p-3 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: trf.color }}
                      />
                      <span className="text-xs font-bold text-[#0F1B33] truncate">
                        {trf.corridor}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5B6B85] mt-0.5 truncate">{trf.roadName}</p>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className="inline-block px-2 py-0.5 rounded text-[10px] font-extrabold text-white"
                      style={{ backgroundColor: trf.color }}
                    >
                      {trf.status} · {trf.avgSpeed}
                    </span>
                    <span className="block text-[10px] text-[#5B6B85] mt-0.5">
                      {trf.delayText}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ================= MODAL: HUBUNGI DRIVER ================= */}
      {contactModalData && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#E3E8F0] shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#E6EEFB] text-[#013684] flex items-center justify-center">
                  <Phone className="w-4 h-4 text-[#013684]" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#0F1B33]">Hubungi Driver Bertugas</h3>
                  <span className="text-xs text-[#5B6B85]">Komunikasi Dispatcher dengan Pengemudi</span>
                </div>
              </div>
              <button
                onClick={() => setContactModalData(null)}
                className="p-1 rounded-lg text-[#5B6B85] hover:bg-[#F4F6FA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 bg-[#F8FAFC] rounded-xl border border-[#E3E8F0] space-y-1">
                <span className="font-bold text-xs text-[#0F1B33] block">
                  {contactModalData.driverName}
                </span>
                <span className="text-[11px] text-[#5B6B85] block">
                  Armada: <b>{contactModalData.nopol}</b> · Menuju: {contactModalData.destination}
                </span>
                <span className="text-[11px] font-mono text-[#013684] font-bold block pt-1">
                  No. Telepon / WhatsApp: {contactModalData.driverPhone}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F1B33] mb-1">
                  Pesan Cepat Dispatcher:
                </label>
                <textarea
                  rows={3}
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-[#E3E8F0] focus:outline-none focus:ring-2 focus:ring-[#013684]/20 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <a
                  href={`tel:${contactModalData.driverPhone}`}
                  className="py-2.5 px-3 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white font-bold text-center transition-colors flex items-center justify-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Panggilan Telepon</span>
                </a>

                <button
                  type="button"
                  onClick={() => {
                    setToastNotice(
                      `Pesan WhatsApp terkirim ke ${contactModalData.driverName} (${contactModalData.driverPhone})`
                    );
                    setContactModalData(null);
                  }}
                  className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-center transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Kirim WhatsApp</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
