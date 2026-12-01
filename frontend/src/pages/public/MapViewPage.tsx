import React, { useState, useEffect, useRef } from 'react';
import { roomService } from '../../services/room.service';
import { aiService } from '../../services/ai.service';
import { MapMarker, AiMapResponse } from '../../types';
import {
  MapPin,
  Sparkles,
  Loader2,
  ArrowRight,
  Search,
  LocateFixed,
  X,
  Compass,
  Navigation,
  School,
  Building2,
  ChevronRight,
  ArrowUpDown,
  Car,
  Footprints,
  Crosshair,
  CornerUpRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import L from 'leaflet';

interface PlaceLocation {
  name: string;
  address: string;
  lat: number;
  lng: number;
  type: 'university' | 'district' | 'city' | 'street' | 'room' | 'other';
}

interface RouteInfo {
  distanceKm: number;
  durationMin: number;
  coordinates: [number, number][];
  isFallback?: boolean;
}

function normalizeVietnamese(str: string): string {
  if (!str) return '';
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .trim();
}

const NATIONWIDE_PRESET_LOCATIONS: PlaceLocation[] = [
  // 1. Thái Bình
  { name: 'Đại học Y Dược Thái Bình (TBUMP)', address: '292 Phố Quang Trung, TP. Thái Bình', lat: 20.4431, lng: 106.3378, type: 'university' },
  { name: 'Đại học Thái Bình (TBU)', address: 'Xã Tân Bình, TP. Thái Bình', lat: 20.4682, lng: 106.3045, type: 'university' },
  { name: 'Tỉnh Thái Bình', address: 'Tỉnh Thái Bình, Đồng bằng sông Hồng, Việt Nam', lat: 20.4463, lng: 106.3365, type: 'city' },
  { name: 'Thành phố Thái Bình', address: 'Thành phố Thái Bình, Tỉnh Thái Bình', lat: 20.4509, lng: 106.3476, type: 'city' },

  // 2. Hà Nội - Các trường Đại học
  { name: 'Trường Đại học Xây dựng Hà Nội (HUCE)', address: '55 Giải Phóng, Đồng Tâm, Hai Bà Trưng, Hà Nội', lat: 21.0033, lng: 105.8431, type: 'university' },
  { name: 'Đại học Bách Khoa Hà Nội (HUST)', address: 'Số 1 Đại Cồ Việt, Hai Bà Trưng, Hà Nội', lat: 21.0044, lng: 105.8433, type: 'university' },
  { name: 'Đại học Kinh Tế Quốc Dân (NEU)', address: '207 Giải Phóng, Hai Bà Trưng, Hà Nội', lat: 21.0007, lng: 105.8427, type: 'university' },
  { name: 'Đại học Thương Mại (TMU)', address: '79 Hồ Tùng Mậu, Mai Dịch, Cầu Giấy, Hà Nội', lat: 21.0366, lng: 105.7745, type: 'university' },
  { name: 'Đại học Công Nghiệp Hà Nội (HaUI)', address: '298 Cầu Diễn, Bắc Từ Liêm, Hà Nội', lat: 21.0534, lng: 105.7355, type: 'university' },
  { name: 'Đại học Quốc Gia Hà Nội (VNU)', address: '144 Xuân Thủy, Cầu Giấy, Hà Nội', lat: 21.0382, lng: 105.7827, type: 'university' },
  { name: 'Đại học Sư Phạm Hà Nội (HNUE)', address: '136 Xuân Thủy, Cầu Giấy, Hà Nội', lat: 21.0371, lng: 105.7836, type: 'university' },
  { name: 'Đại học Y Hà Nội (HMU)', address: 'Số 1 Tôn Thất Tùng, Kim Liên, Đống Đa, Hà Nội', lat: 21.0035, lng: 105.8315, type: 'university' },
  { name: 'Đại học Luật Hà Nội (HLU)', address: '87 Nguyễn Chí Thanh, Láng Thượng, Đống Đa, Hà Nội', lat: 21.0189, lng: 105.8087, type: 'university' },
  { name: 'Đại học Thủy Lợi (TLU)', address: '175 Tây Sơn, Trung Liệt, Đống Đa, Hà Nội', lat: 21.0076, lng: 105.8236, type: 'university' },
  { name: 'Đại học Giao Thông Vận Tải (UTC)', address: 'Số 3 Cầu Giấy, Láng Thượng, Đống Đa, Hà Nội', lat: 21.0289, lng: 105.8016, type: 'university' },
  { name: 'Học viện Báo chí và Tuyên truyền (AJC)', address: '36 Xuân Thủy, Dịch Vọng Hậu, Cầu Giấy, Hà Nội', lat: 21.0368, lng: 105.7885, type: 'university' },
  { name: 'Học viện Công nghệ Bưu chính Viễn thông (PTIT)', address: 'Km 10 Nguyễn Trãi, Mộ Lao, Hà Đông, Hà Nội', lat: 20.9806, lng: 105.7876, type: 'university' },
  { name: 'Đại học Ngoại Thương (FTU)', address: '91 Chùa Láng, Láng Thượng, Đống Đa, Hà Nội', lat: 21.0232, lng: 105.8032, type: 'university' },
  { name: 'Đại học Kiến Trúc Hà Nội (HAU)', address: 'Km 10 Đường Nguyễn Trãi, Văn Quán, Hà Đông, Hà Nội', lat: 20.9818, lng: 105.7891, type: 'university' },
  { name: 'Đại học Hà Nội (HANU)', address: 'Km 9 Đường Nguyễn Trãi, Trung Văn, Nam Từ Liêm, Hà Nội', lat: 20.9877, lng: 105.7946, type: 'university' },

  // 3. Hà Nội - Các quận chính
  { name: 'Quận Cầu Giấy', address: 'Khu vực Cầu Giấy, Hà Nội', lat: 21.0333, lng: 105.7933, type: 'district' },
  { name: 'Quận Bắc Từ Liêm', address: 'Khu vực Bắc Từ Liêm, Hà Nội', lat: 21.0667, lng: 105.7667, type: 'district' },
  { name: 'Quận Nam Từ Liêm', address: 'Khu vực Nam Từ Liêm, Hà Nội', lat: 21.0189, lng: 105.7656, type: 'district' },
  { name: 'Quận Đống Đa', address: 'Khu vực Đống Đa, Hà Nội', lat: 21.0167, lng: 105.8250, type: 'district' },
  { name: 'Quận Hai Bà Trưng', address: 'Khu vực Hai Bà Trưng, Hà Nội', lat: 21.0050, lng: 105.8550, type: 'district' },
  { name: 'Quận Thanh Xuân', address: 'Khu vực Thanh Xuân, Hà Nội', lat: 20.9989, lng: 105.8094, type: 'district' },
  { name: 'Quận Ba Đình', address: 'Khu vực Ba Đình, Hà Nội', lat: 21.0341, lng: 105.8275, type: 'district' },
  { name: 'Quận Hà Đông', address: 'Khu vực Hà Đông, Hà Nội', lat: 20.9722, lng: 105.7778, type: 'district' },
  { name: 'Thành phố Hà Nội', address: 'Thủ đô Hà Nội, Việt Nam', lat: 21.0285, lng: 105.8542, type: 'city' },

  // 4. Các trường và tỉnh thành lớn toàn quốc
  { name: 'Đại học Hàng Hải Việt Nam (VMU)', address: '484 Lạch Tray, Kênh Dương, Lê Chân, Hải Phòng', lat: 20.8354, lng: 106.6967, type: 'university' },
  { name: 'Thành phố Hải Phòng', address: 'Thành phố Hải Phòng, Việt Nam', lat: 20.8449, lng: 106.6881, type: 'city' },
  { name: 'Đại học Bách Khoa - ĐH Đà Nẵng (DUT)', address: '54 Nguyễn Lương Bằng, Liên Chiểu, Đà Nẵng', lat: 16.0748, lng: 108.1498, type: 'university' },
  { name: 'Thành phố Đà Nẵng', address: 'Thành phố Đà Nẵng, Việt Nam', lat: 16.0544, lng: 108.2022, type: 'city' },
  { name: 'Đại học Bách Khoa TP.HCM (HCMUT)', address: '268 Lý Thường Kiệt, Phường 14, Quận 10, TP.HCM', lat: 10.7725, lng: 106.6578, type: 'university' },
  { name: 'Đại học Kinh Tế TP.HCM (UEH)', address: '59C Nguyễn Đình Chiểu, Phường 6, Quận 3, TP.HCM', lat: 10.7828, lng: 106.6958, type: 'university' },
  { name: 'Đại học Quốc Gia TP.HCM (VNU-HCM)', address: 'Phường Linh Trung, TP. Thủ Đức, TP.HCM', lat: 10.8700, lng: 106.8030, type: 'university' },
  { name: 'Thành phố Hồ Chí Minh', address: 'TP. Hồ Chí Minh, Việt Nam', lat: 10.8231, lng: 106.6297, type: 'city' },
  { name: 'Đại học Cần Thơ (CTU)', address: 'Khu II, Đường 3/2, Xuân Khánh, Ninh Kiều, Cần Thơ', lat: 10.0309, lng: 105.7689, type: 'university' },
  { name: 'Thành phố Cần Thơ', address: 'Thành phố Cần Thơ, Việt Nam', lat: 10.0452, lng: 105.7469, type: 'city' },
  { name: 'Đại học Thái Nguyên (TNU)', address: 'Phường Tân Thịnh, TP. Thái Nguyên, Thái Nguyên', lat: 21.5855, lng: 105.8083, type: 'university' },
  { name: 'Tỉnh Thái Nguyên', address: 'Tỉnh Thái Nguyên, Việt Nam', lat: 21.5928, lng: 105.8442, type: 'city' },
  { name: 'Tỉnh Nam Định', address: 'Tỉnh Nam Định, Việt Nam', lat: 20.4172, lng: 106.1683, type: 'city' },
  { name: 'Tỉnh Ninh Bình', address: 'Tỉnh Ninh Bình, Việt Nam', lat: 20.2506, lng: 105.9744, type: 'city' },
  { name: 'Tỉnh Thanh Hóa', address: 'Tỉnh Thanh Hóa, Việt Nam', lat: 19.8067, lng: 105.7852, type: 'city' },
  { name: 'Tỉnh Nghệ An', address: 'Tỉnh Nghệ An, Việt Nam', lat: 19.2343, lng: 104.9200, type: 'city' },
  { name: 'Thành phố Huế', address: 'Thành phố Huế, Tỉnh Thừa Thiên Huế, Việt Nam', lat: 16.4637, lng: 107.5909, type: 'city' },
  { name: 'Tỉnh Quảng Ninh', address: 'Tỉnh Quảng Ninh, Việt Nam', lat: 21.0064, lng: 107.2925, type: 'city' },
  { name: 'Tỉnh Hưng Yên', address: 'Tỉnh Hưng Yên, Việt Nam', lat: 20.6464, lng: 106.0511, type: 'city' },
  { name: 'Tỉnh Hải Dương', address: 'Tỉnh Hải Dương, Việt Nam', lat: 20.9372, lng: 106.3151, type: 'city' },
  { name: 'Tỉnh Bắc Ninh', address: 'Tỉnh Bắc Ninh, Việt Nam', lat: 21.1861, lng: 106.0763, type: 'city' },
  { name: 'Tỉnh Vĩnh Phúc', address: 'Tỉnh Vĩnh Phúc, Việt Nam', lat: 21.3609, lng: 105.5474, type: 'city' },
  { name: 'Tỉnh Khánh Hòa', address: 'TP. Nha Trang, Tỉnh Khánh Hòa, Việt Nam', lat: 12.2388, lng: 109.1967, type: 'city' },
  { name: 'Tỉnh Lâm Đồng', address: 'TP. Đà Lạt, Tỉnh Lâm Đồng, Việt Nam', lat: 11.9404, lng: 108.4583, type: 'city' },
  { name: 'Tỉnh Bình Dương', address: 'Tỉnh Bình Dương, Việt Nam', lat: 11.1643, lng: 106.6718, type: 'city' },
  { name: 'Tỉnh Đồng Nai', address: 'Tỉnh Đồng Nai, Việt Nam', lat: 11.0526, lng: 107.0425, type: 'city' },
  { name: 'Tỉnh Bà Rịa - Vũng Tàu', address: 'Tỉnh Bà Rịa - Vũng Tàu, Việt Nam', lat: 10.5425, lng: 107.2429, type: 'city' },
];

async function searchPlacesOnline(query: string): Promise<PlaceLocation[]> {
  const results: PlaceLocation[] = [];
  const seen = new Set<string>();

  try {
    // 1. Photon API biased to Vietnam
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=6&lat=21.0285&lon=105.8542`;
    const res = await fetch(photonUrl);
    if (res.ok) {
      const data = await res.json();
      (data?.features || []).forEach((f: any) => {
        const p = f.properties || {};
        const coords = f.geometry?.coordinates || [0, 0];
        if (p.countrycode && p.countrycode !== 'VN') return;
        const name = p.name || p.street || query;
        const parts = [p.street, p.district, p.city || p.county, p.state, p.country].filter(Boolean);
        const address = parts.join(', ') || 'Việt Nam';
        const key = `${name.toLowerCase()}-${coords[1].toFixed(3)}`;
        if (!seen.has(key)) {
          seen.add(key);
          let type: PlaceLocation['type'] = 'street';
          if (['university', 'school', 'college'].includes(p.osm_value)) type = 'university';
          else if (p.osm_value === 'administrative' || p.osm_key === 'boundary') type = 'city';
          results.push({ name, address, lat: coords[1], lng: coords[0], type });
        }
      });
    }
  } catch (e) {
    console.warn('Photon search error:', e);
  }

  // 2. Fallback to Nominatim OpenStreetMap (countrycodes=vn) if few results
  if (results.length < 3) {
    try {
      const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=vn&limit=5&addressdetails=1&q=${encodeURIComponent(query)}`;
      const res = await fetch(nomUrl, { headers: { 'Accept-Language': 'vi' } });
      if (res.ok) {
        const data = await res.json();
        (data || []).forEach((item: any) => {
          const name = item.name || item.display_name?.split(',')[0] || query;
          const lat = parseFloat(item.lat);
          const lng = parseFloat(item.lon);
          const key = `${name.toLowerCase()}-${lat.toFixed(3)}`;
          if (!seen.has(key)) {
            seen.add(key);
            let type: PlaceLocation['type'] = 'other';
            if (item.type === 'university' || item.type === 'college' || item.type === 'school') type = 'university';
            else if (item.type === 'administrative' || item.class === 'boundary') type = 'city';
            results.push({
              name,
              address: item.display_name || 'Việt Nam',
              lat,
              lng,
              type,
            });
          }
        });
      }
    } catch (e) {
      console.warn('Nominatim search error:', e);
    }
  }

  return results;
}

export const MapViewPage: React.FC = () => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const searchPinLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);

  const [markers, setMarkers] = useState<MapMarker[]>([]);
  const [allOriginalMarkers, setAllOriginalMarkers] = useState<MapMarker[]>([]);
  const [selectedMarker, setSelectedMarker] = useState<MapMarker | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Google Maps style Search & Place Card
  const [isPanelCollapsed, setIsPanelCollapsed] = useState(false);
  const [searchLocation, setSearchLocation] = useState('');
  const [showLocationSuggestions, setShowLocationSuggestions] = useState(false);
  const [geocodeSuggestions, setGeocodeSuggestions] = useState<PlaceLocation[]>([]);
  const [isSearchingGeocode, setIsSearchingGeocode] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState<PlaceLocation | null>(null);
  const [nearbyCount, setNearbyCount] = useState<number | null>(null);

  // Google Maps Directions Mode
  const [isDirectionsMode, setIsDirectionsMode] = useState(false);
  const [travelMode, setTravelMode] = useState<'driving' | 'foot'>('driving');
  const [originQuery, setOriginQuery] = useState('');
  const [originPlace, setOriginPlace] = useState<PlaceLocation | null>(null);
  const [originSuggestions, setOriginSuggestions] = useState<PlaceLocation[]>([]);
  const [showOriginSuggestions, setShowOriginSuggestions] = useState(false);

  const [destQuery, setDestQuery] = useState('');
  const [destPlace, setDestPlace] = useState<PlaceLocation | null>(null);
  const [destSuggestions, setDestSuggestions] = useState<PlaceLocation[]>([]);
  const [showDestSuggestions, setShowDestSuggestions] = useState(false);

  const [pickingOriginOnMap, setPickingOriginOnMap] = useState(false);
  const [isCalculatingRoute, setIsCalculatingRoute] = useState(false);
  const [routeInfo, setRouteInfo] = useState<RouteInfo | null>(null);

  // AI Map Assistant modal state
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isAiSearching, setIsAiSearching] = useState(false);
  const [aiResponse, setAiResponse] = useState<AiMapResponse | null>(null);

  const defaultCenter: [number, number] = [21.0285, 105.8542];

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      zoomControl: false,
    }).setView(defaultCenter, 13);
    mapInstanceRef.current = map;

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const googleStreetLayer = L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      attribution: '&copy; Google Maps',
      subdomains: ['0', '1', '2', '3'],
      maxZoom: 20,
    });

    const googleHybridLayer = L.tileLayer('https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
      attribution: '&copy; Google Maps',
      subdomains: ['0', '1', '2', '3'],
      maxZoom: 20,
    });

    const esriStreetLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
      attribution: '&copy; Esri &mdash; OpenStreetMap contributors',
      maxZoom: 19,
    });

    googleStreetLayer.addTo(map);

    L.control.layers(
      {
        'Bản đồ đường phố': googleStreetLayer,
        'Bản đồ vệ tinh': googleHybridLayer,
        'Esri Street': esriStreetLayer,
      },
      undefined,
      { position: 'bottomright' }
    ).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    searchPinLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);

    const timer = setTimeout(() => map.invalidateSize(), 200);
    loadMarkers();

    const handleResize = () => map.invalidateSize();
    window.addEventListener('resize', handleResize);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', handleResize);
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Map click handler for "Chọn điểm xuất phát trên bản đồ"
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const handleMapClick = (e: L.LeafletMouseEvent) => {
      setShowLocationSuggestions(false);
      setShowOriginSuggestions(false);
      setShowDestSuggestions(false);
      if (!pickingOriginOnMap) return;
      const { lat, lng } = e.latlng;
      const picked: PlaceLocation = {
        name: `Điểm đã chọn (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
        address: 'Tọa độ chọn trực tiếp trên bản đồ',
        lat,
        lng,
        type: 'other',
      };
      setOriginPlace(picked);
      setOriginQuery(picked.name);
      setPickingOriginOnMap(false);
    };

    map.on('click', handleMapClick);
    return () => {
      map.off('click', handleMapClick);
    };
  }, [pickingOriginOnMap]);

  const loadMarkers = async () => {
    setIsLoading(true);
    try {
      const data = await roomService.getMapMarkers();
      const list = data || [];
      setMarkers(list);
      setAllOriginalMarkers(list);
      renderMarkers(list);
      if (list.length > 0 && mapInstanceRef.current) {
        fitToMarkers(list);
      }
    } catch (err) {
      console.error('Failed to load map markers:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fitToMarkers = (markerList: MapMarker[]) => {
    if (!mapInstanceRef.current) return;
    const validPoints = markerList
      .filter((m) => m.latitude && m.longitude)
      .map((m) => [Number(m.latitude), Number(m.longitude)] as [number, number]);

    if (validPoints.length > 0) {
      const bounds = L.latLngBounds(validPoints);
      mapInstanceRef.current.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 });
    }
  };

  const renderMarkers = (markerList: MapMarker[]) => {
    if (!mapInstanceRef.current || !markersLayerRef.current) return;
    markersLayerRef.current.clearLayers();

    markerList.forEach((item) => {
      if (item.latitude && item.longitude) {
        const priceMillions = (Number(item.price) / 1000000).toFixed(1).replace('.0', '');
        const customIcon = L.divIcon({
          className: 'custom-map-marker',
          html: `
            <div style="
              background-color: #2563eb;
              color: white;
              border-radius: 9999px;
              padding: 4px 10px;
              font-weight: 700;
              font-size: 12px;
              box-shadow: 0 4px 8px -1px rgba(0,0,0,0.3);
              border: 2px solid white;
              white-space: nowrap;
              cursor: pointer;
              display: flex;
              align-items: center;
              gap: 4px;
            ">
              <span>🏠</span><span>${priceMillions} tr</span>
            </div>
          `,
          iconSize: [68, 28],
          iconAnchor: [34, 14],
        });

        const marker = L.marker([Number(item.latitude), Number(item.longitude)], { icon: customIcon });
        marker.on('click', () => {
          setSelectedMarker(item);
        });
        markersLayerRef.current?.addLayer(marker);
      }
    });
  };

  const getLocalSuggestions = (queryText: string): PlaceLocation[] => {
    const q = normalizeVietnamese(queryText);
    const list: PlaceLocation[] = [];
    const seen = new Set<string>();

    NATIONWIDE_PRESET_LOCATIONS.forEach((loc) => {
      const nName = normalizeVietnamese(loc.name);
      const nAddr = normalizeVietnamese(loc.address);
      if (!q || nName.includes(q) || nAddr.includes(q) || q.includes(nName)) {
        seen.add(loc.name.toLowerCase());
        list.push(loc);
      }
    });

    // Also include matching TroFinder rooms
    if (q.length >= 2) {
      allOriginalMarkers.forEach((m) => {
        if (m.latitude && m.longitude) {
          const nTitle = normalizeVietnamese(m.title);
          const nAddr = normalizeVietnamese(m.address);
          if (nTitle.includes(q) || nAddr.includes(q)) {
            if (!seen.has(m.title.toLowerCase())) {
              seen.add(m.title.toLowerCase());
              list.push({
                name: m.title,
                address: m.address,
                lat: Number(m.latitude),
                lng: Number(m.longitude),
                type: 'room',
              });
            }
          }
        }
      });
    }

    return list;
  };

  // Debounced geocoding for Main Search
  useEffect(() => {
    const query = searchLocation.trim();
    if (!query || query.length < 2) {
      setGeocodeSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      setIsSearchingGeocode(true);
      const online = await searchPlacesOnline(query);
      setGeocodeSuggestions(online);
      setIsSearchingGeocode(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchLocation]);

  // Debounced geocoding for Origin input
  useEffect(() => {
    const query = originQuery.trim();
    if (!query || query.length < 2 || !showOriginSuggestions) {
      setOriginSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      const local = getLocalSuggestions(query);
      const online = await searchPlacesOnline(query);
      setOriginSuggestions([...local, ...online].slice(0, 7));
    }, 280);
    return () => clearTimeout(timer);
  }, [originQuery, showOriginSuggestions]);

  // Debounced geocoding for Destination input
  useEffect(() => {
    const query = destQuery.trim();
    if (!query || query.length < 2 || !showDestSuggestions) {
      setDestSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      const local = getLocalSuggestions(query);
      const online = await searchPlacesOnline(query);
      setDestSuggestions([...local, ...online].slice(0, 7));
    }, 280);
    return () => clearTimeout(timer);
  }, [destQuery, showDestSuggestions]);

  // Calculate & draw route whenever originPlace, destPlace, or travelMode changes
  useEffect(() => {
    if (isDirectionsMode && originPlace && destPlace) {
      fetchAndDrawRoute(originPlace, destPlace, travelMode);
    }
  }, [isDirectionsMode, originPlace, destPlace, travelMode]);

  const fetchAndDrawRoute = async (origin: PlaceLocation, dest: PlaceLocation, mode: 'driving' | 'foot') => {
    if (!mapInstanceRef.current || !routeLayerRef.current) return;
    setIsCalculatingRoute(true);
    routeLayerRef.current.clearLayers();
    if (searchPinLayerRef.current) searchPinLayerRef.current.clearLayers();

    try {
      const profile = mode === 'driving' ? 'driving' : 'foot';
      const url = `https://router.project-osrm.org/route/v1/${profile}/${origin.lng},${origin.lat};${dest.lng},${dest.lat}?overview=full&geometries=geojson`;
      const res = await fetch(url);
      let coords: [number, number][] = [];
      let distKm = 0;
      let durMin = 0;
      let isFallback = false;

      if (res.ok) {
        const data = await res.json();
        if (data?.routes && data.routes.length > 0) {
          const route = data.routes[0];
          distKm = Number((route.distance / 1000).toFixed(2));
          durMin = Math.max(1, Math.round(route.duration / 60));
          coords = (route.geometry?.coordinates || []).map((c: [number, number]) => [c[1], c[0]]);
        }
      }

      if (coords.length === 0) {
        isFallback = true;
        distKm = Number(calculateHaversineKm(origin.lat, origin.lng, dest.lat, dest.lng).toFixed(2));
        durMin = Math.max(1, Math.round((distKm / (mode === 'driving' ? 30 : 5)) * 60));
        coords = [
          [origin.lat, origin.lng],
          [dest.lat, dest.lng],
        ];
      }

      // Draw Google Maps style blue route line
      if (!isFallback) {
        L.polyline(coords, { color: '#1557b0', weight: 8, opacity: 0.75 }).addTo(routeLayerRef.current);
        L.polyline(coords, { color: '#1a73e8', weight: 5, opacity: 1 }).addTo(routeLayerRef.current);
      } else {
        L.polyline(coords, { color: '#1a73e8', weight: 4, dashArray: '8, 8' }).addTo(routeLayerRef.current);
      }

      // Start (A) and End (B) pins
      const startIcon = L.divIcon({
        className: 'route-pin-a',
        html: `<div style="background:#16a34a;color:white;border:3px solid white;border-radius:9999px;width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;box-shadow:0 3px 8px rgba(0,0,0,0.35);">A</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });
      const endIcon = L.divIcon({
        className: 'route-pin-b',
        html: `<div style="background:#dc2626;color:white;border:3px solid white;border-radius:9999px;width:30px;height:30px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;box-shadow:0 3px 8px rgba(0,0,0,0.35);">B</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });

      L.marker([origin.lat, origin.lng], { icon: startIcon })
        .bindPopup(`<strong>Điểm đi:</strong> ${origin.name}`)
        .addTo(routeLayerRef.current);
      L.marker([dest.lat, dest.lng], { icon: endIcon })
        .bindPopup(`<strong>Điểm đến:</strong> ${dest.name}`)
        .addTo(routeLayerRef.current);

      const bounds = L.latLngBounds(coords);
      mapInstanceRef.current.fitBounds(bounds, { padding: [80, 80] });

      setRouteInfo({ distanceKm: distKm, durationMin: durMin, coordinates: coords, isFallback });
    } catch (err) {
      console.error('Routing error:', err);
    } finally {
      setIsCalculatingRoute(false);
    }
  };

  const handleSelectLocation = (loc: PlaceLocation) => {
    setSearchLocation(loc.name);
    setShowLocationSuggestions(false);
    setSelectedPlace(loc);
    setIsDirectionsMode(false);
    if (routeLayerRef.current) routeLayerRef.current.clearLayers();
    setRouteInfo(null);

    if (mapInstanceRef.current) {
      const zoom = loc.type === 'city' ? 12 : loc.type === 'district' ? 14 : 16;
      mapInstanceRef.current.flyTo([loc.lat, loc.lng], zoom, { duration: 1.2 });

      if (searchPinLayerRef.current) {
        searchPinLayerRef.current.clearLayers();
        const pinIcon = L.divIcon({
          className: 'target-pin',
          html: `
            <div style="background-color: #dc2626; color: white; border-radius: 9999px; border: 3px solid white; box-shadow: 0 4px 14px rgba(0,0,0,0.45); display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; font-size: 18px;">
              📍
            </div>
          `,
          iconSize: [36, 36],
          iconAnchor: [18, 36],
        });
        L.marker([loc.lat, loc.lng], { icon: pinIcon })
          .bindPopup(`<strong>${loc.name}</strong><br/><span style="font-size:11px;color:#64748b">${loc.address}</span>`)
          .openPopup()
          .addTo(searchPinLayerRef.current);
      }

      const nearby = allOriginalMarkers.filter((m) => {
        if (!m.latitude || !m.longitude) return false;
        return calculateHaversineKm(loc.lat, loc.lng, Number(m.latitude), Number(m.longitude)) <= 10.0;
      });
      setNearbyCount(nearby.length);
      setMarkers(nearby.length > 0 ? nearby : allOriginalMarkers);
      renderMarkers(nearby.length > 0 ? nearby : allOriginalMarkers);
    }
  };

  const handleStandardSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchLocation.trim()) return;
    setShowLocationSuggestions(false);

    const local = getLocalSuggestions(searchLocation.trim());
    if (local.length > 0) {
      handleSelectLocation(local[0]);
      return;
    }

    setIsSearchingGeocode(true);
    const online = await searchPlacesOnline(searchLocation.trim());
    setIsSearchingGeocode(false);

    if (online.length > 0) {
      handleSelectLocation(online[0]);
    } else {
      alert('Không tìm thấy địa điểm này. Vui lòng thử từ khóa cụ thể hơn!');
    }
  };

  const openDirectionsTo = (destination: PlaceLocation | null) => {
    setIsPanelCollapsed(false);
    setIsDirectionsMode(true);
    setSelectedPlace(null);
    if (destination) {
      setDestPlace(destination);
      setDestQuery(destination.name);
    }
    if (!originPlace) {
      // Default origin to current geolocation if possible, or leave blank for user to choose
      handleUseMyLocation(false);
    }
  };

  const handleUseMyLocation = (alertOnError = true) => {
    if (!navigator.geolocation) {
      if (alertOnError) alert('Trình duyệt của bạn không hỗ trợ định vị GPS.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const myLoc: PlaceLocation = {
          name: 'Vị trí hiện tại của bạn',
          address: `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          type: 'other',
        };
        setOriginPlace(myLoc);
        setOriginQuery(myLoc.name);
      },
      () => {
        if (alertOnError) alert('Không thể truy cập vị trí GPS. Bạn có thể gõ địa chỉ hoặc chọn trực tiếp trên bản đồ.');
      },
      { timeout: 6000 }
    );
  };

  const handleSwapOriginDest = () => {
    const tempPlace = originPlace;
    const tempQuery = originQuery;
    setOriginPlace(destPlace);
    setOriginQuery(destQuery);
    setDestPlace(tempPlace);
    setDestQuery(tempQuery);
  };

  const clearDirections = () => {
    setIsDirectionsMode(false);
    setRouteInfo(null);
    setPickingOriginOnMap(false);
    if (routeLayerRef.current) routeLayerRef.current.clearLayers();
  };

  const handleAiMapSearch = async (promptText?: string) => {
    const textToSearch = promptText || aiPrompt;
    if (!textToSearch.trim()) return;

    setIsAiSearching(true);
    try {
      const res = await aiService.searchMapByAi(textToSearch);
      if (res) {
        setAiResponse(res);
        if (res.markers && res.markers.length > 0) {
          setMarkers(res.markers);
          renderMarkers(res.markers);
        }
        if (mapInstanceRef.current && res.centerLat && res.centerLng) {
          mapInstanceRef.current.flyTo([Number(res.centerLat), Number(res.centerLng)], res.zoom || 14, { duration: 1.5 });
        } else if (res.markers && res.markers.length > 0) {
          fitToMarkers(res.markers);
        }
      }
    } catch (err) {
      console.error('AI map search failed:', err);
      alert('Không thể kết nối trợ lý AI bản đồ lúc này. Vui lòng thử lại sau.');
    } finally {
      setIsAiSearching(false);
    }
  };

  const calculateHaversineKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  const getImageSrc = (thumb?: string | null) => {
    if (!thumb) return 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=300&q=80';
    if (thumb.startsWith('http')) return thumb;
    return `http://localhost:8080${thumb}`;
  };

  const combinedSuggestions: PlaceLocation[] = React.useMemo(() => {
    const local = getLocalSuggestions(searchLocation);
    const seen = new Set(local.map((l) => l.name.toLowerCase()));
    const merged = [...local];
    geocodeSuggestions.forEach((loc) => {
      if (!seen.has(loc.name.toLowerCase())) {
        seen.add(loc.name.toLowerCase());
        merged.push(loc);
      }
    });
    return merged.slice(0, 10);
  }, [searchLocation, geocodeSuggestions, allOriginalMarkers]);

  return (
    <div className="relative h-[calc(100vh-4rem)] flex flex-col overflow-hidden">
      {/* 1. GOOGLE MAPS STYLE LEFT PANEL (Search + Place Card + Directions) */}
      {isPanelCollapsed ? (
        <div className="absolute top-4 left-4 z-[1000] flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsPanelCollapsed(false)}
            className="bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs px-4 py-2.5 rounded-full shadow-lg border border-slate-200 flex items-center gap-2 transition-all"
          >
            {isDirectionsMode && routeInfo ? (
              <>
                <Navigation className="w-4 h-4 text-blue-600" />
                <span>
                  {routeInfo.durationMin >= 60
                    ? `${Math.floor(routeInfo.durationMin / 60)}g ${routeInfo.durationMin % 60}p`
                    : `${routeInfo.durationMin} phút`}{' '}
                  ({routeInfo.distanceKm} km)
                </span>
              </>
            ) : (
              <>
                <Search className="w-4 h-4 text-blue-600" />
                <span>{selectedPlace ? selectedPlace.name : 'Tìm kiếm / Đường đi'}</span>
              </>
            )}
          </button>
          {isDirectionsMode && routeInfo && (
            <button
              type="button"
              onClick={clearDirections}
              title="Xóa đường đi"
              className="bg-white hover:bg-red-50 text-slate-500 hover:text-red-600 p-2.5 rounded-full shadow-lg border border-slate-200 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      ) : (
      <div className="absolute top-4 left-4 z-[1000] w-[370px] max-w-[calc(100vw-2rem)] space-y-2.5">
        {!isDirectionsMode ? (
          <>
            {/* Search Box */}
            <div className="relative">
              <form
                onSubmit={handleStandardSearchSubmit}
                className="bg-white rounded-full shadow-lg border border-slate-200 px-3 py-1.5 flex items-center gap-2"
              >
                <Search className="w-4 h-4 text-slate-500 ml-1 shrink-0" />
                <input
                  type="text"
                  value={searchLocation}
                  onChange={(e) => {
                    setSearchLocation(e.target.value);
                    setShowLocationSuggestions(true);
                  }}
                  onFocus={() => setShowLocationSuggestions(true)}
                  placeholder="Tìm kiếm trên bản đồ (VD: ĐH Xây Dựng, Cầu Giấy)..."
                  className="flex-1 py-1.5 text-xs sm:text-sm bg-transparent border-none focus:outline-none text-slate-800 placeholder-slate-400"
                />
                {isSearchingGeocode && <Loader2 className="w-4 h-4 text-blue-600 animate-spin shrink-0" />}
                {searchLocation && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchLocation('');
                      setSelectedPlace(null);
                      setNearbyCount(null);
                      setMarkers(allOriginalMarkers);
                      renderMarkers(allOriginalMarkers);
                      if (searchPinLayerRef.current) searchPinLayerRef.current.clearLayers();
                    }}
                    className="text-slate-400 hover:text-slate-700 p-1"
                    title="Xóa tìm kiếm"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <div className="h-5 w-px bg-slate-200" />
                <button
                  type="button"
                  onClick={() => openDirectionsTo(selectedPlace)}
                  title="Chỉ đường đi"
                  className="p-2 rounded-full text-blue-600 hover:bg-blue-50 transition-colors shrink-0"
                >
                  <CornerUpRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowLocationSuggestions(false);
                    setIsPanelCollapsed(true);
                  }}
                  title="Ẩn thanh tìm kiếm để xem toàn bộ bản đồ"
                  className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </form>

              {/* Autocomplete Suggestions */}
              {showLocationSuggestions && combinedSuggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-80 overflow-y-auto z-[1001]">
                  <div className="px-4 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[11px] font-semibold text-slate-500 sticky top-0 z-10">
                    <span>Gợi ý địa điểm</span>
                    <button
                      type="button"
                      onClick={() => setShowLocationSuggestions(false)}
                      className="flex items-center gap-1 text-slate-500 hover:text-slate-800 px-2 py-0.5 rounded-lg hover:bg-slate-200/70 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" /> Đóng
                    </button>
                  </div>
                  {combinedSuggestions.map((loc, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectLocation(loc)}
                      className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-center gap-3 border-b border-slate-50 last:border-none transition-colors"
                    >
                      <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                        {loc.type === 'university' ? (
                          <School className="w-4 h-4 text-indigo-600" />
                        ) : loc.type === 'city' ? (
                          <Compass className="w-4 h-4 text-blue-600" />
                        ) : loc.type === 'district' ? (
                          <Building2 className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <MapPin className="w-4 h-4 text-red-500" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate">{loc.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{loc.address}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Selected Place Card (Google Maps style) */}
            {selectedPlace && (
              <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in slide-in-from-top-2">
                <div className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 leading-snug">{selectedPlace.name}</h2>
                      <span className="text-[11px] text-slate-500 block mt-0.5">
                        {selectedPlace.type === 'university'
                          ? 'Trường đại học'
                          : selectedPlace.type === 'room'
                          ? 'Phòng trọ TroFinder'
                          : 'Địa điểm'}
                      </span>
                    </div>
                    <button
                      onClick={() => setSelectedPlace(null)}
                      className="p-1 rounded-full hover:bg-slate-100 text-slate-400"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Action Circles */}
                  <div className="flex items-center gap-4 pt-1">
                    <button
                      type="button"
                      onClick={() => openDirectionsTo(selectedPlace)}
                      className="flex flex-col items-center gap-1.5 group"
                    >
                      <div className="w-11 h-11 rounded-full bg-teal-700 group-hover:bg-teal-800 text-white flex items-center justify-center shadow-md transition-colors">
                        <CornerUpRight className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-semibold text-teal-800">Đường đi</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMarkers(allOriginalMarkers);
                        renderMarkers(allOriginalMarkers);
                        fitToMarkers(allOriginalMarkers);
                      }}
                      className="flex flex-col items-center gap-1.5 group"
                    >
                      <div className="w-11 h-11 rounded-full border border-teal-700/30 bg-teal-50 group-hover:bg-teal-100 text-teal-700 flex items-center justify-center transition-colors">
                        <LocateFixed className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-medium text-teal-800">Tất cả phòng</span>
                    </button>
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                    <div className="flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                      <span>{selectedPlace.address}</span>
                    </div>
                    {nearbyCount !== null && (
                      <div className="text-[11px] font-medium text-blue-700 bg-blue-50 px-3 py-1.5 rounded-xl">
                        Tìm thấy <strong>{nearbyCount}</strong> phòng trọ trong bán kính 10km quanh đây.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          /* DIRECTIONS PANEL (Google Maps style) */
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 p-4 space-y-3">
            {/* Header: Travel Modes + Close */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTravelMode('driving')}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    travelMode === 'driving' ? 'bg-blue-100 text-blue-700' : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  <Car className="w-4 h-4" /> Xe máy / Ô tô
                </button>
                <button
                  type="button"
                  onClick={() => setTravelMode('foot')}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    travelMode === 'foot' ? 'bg-blue-100 text-blue-700' : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  <Footprints className="w-4 h-4" /> Đi bộ
                </button>
              </div>
              <div className="flex items-center gap-1">
                {routeInfo && (
                  <button
                    type="button"
                    onClick={clearDirections}
                    className="px-2.5 py-1 rounded-full text-[11px] font-semibold text-red-600 hover:bg-red-50 transition-colors"
                    title="Xóa tuyến đường khỏi bản đồ"
                  >
                    Xóa lộ trình
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowOriginSuggestions(false);
                    setShowDestSuggestions(false);
                    setIsPanelCollapsed(true);
                  }}
                  className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
                  title="Thu gọn bảng để xem toàn bộ bản đồ (giữ nguyên đường đi)"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Origin & Destination Inputs */}
            <div className="flex items-center gap-2">
              <div className="flex-1 space-y-2">
                {/* Origin */}
                <div className="relative">
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-300 focus-within:border-blue-500 bg-slate-50/50">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0" />
                    <input
                      type="text"
                      value={originQuery}
                      onChange={(e) => {
                        setOriginQuery(e.target.value);
                        setShowOriginSuggestions(true);
                      }}
                      onFocus={() => setShowOriginSuggestions(true)}
                      placeholder="Chọn điểm đi hoặc bấm nút bên..."
                      className="flex-1 text-xs bg-transparent focus:outline-none text-slate-800"
                    />
                  </div>
                  {showOriginSuggestions && originSuggestions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-xl border border-slate-200 max-h-48 overflow-y-auto z-[1002]">
                      {originSuggestions.map((loc, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => {
                            setOriginPlace(loc);
                            setOriginQuery(loc.name);
                            setShowOriginSuggestions(false);
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-blue-50 text-xs border-b border-slate-50 last:border-none"
                        >
                          <div className="font-semibold text-slate-800 truncate">{loc.name}</div>
                          <div className="text-[10px] text-slate-500 truncate">{loc.address}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Destination */}
                <div className="relative">
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-300 focus-within:border-blue-500 bg-slate-50/50">
                    <MapPin className="w-3.5 h-3.5 text-red-600 shrink-0" />
                    <input
                      type="text"
                      value={destQuery}
                      onChange={(e) => {
                        setDestQuery(e.target.value);
                        setShowDestSuggestions(true);
                      }}
                      onFocus={() => setShowDestSuggestions(true)}
                      placeholder="Chọn điểm đến..."
                      className="flex-1 text-xs bg-transparent focus:outline-none text-slate-800"
                    />
                  </div>
                  {showDestSuggestions && destSuggestions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-xl border border-slate-200 max-h-48 overflow-y-auto z-[1002]">
                      {destSuggestions.map((loc, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => {
                            setDestPlace(loc);
                            setDestQuery(loc.name);
                            setShowDestSuggestions(false);
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-blue-50 text-xs border-b border-slate-50 last:border-none"
                        >
                          <div className="font-semibold text-slate-800 truncate">{loc.name}</div>
                          <div className="text-[10px] text-slate-500 truncate">{loc.address}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Swap Button */}
              <button
                type="button"
                onClick={handleSwapOriginDest}
                title="Đảo chiều điểm đi & điểm đến"
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 shrink-0"
              >
                <ArrowUpDown className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Origin Helpers */}
            <div className="flex items-center gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => handleUseMyLocation(true)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium flex items-center gap-1"
              >
                <LocateFixed className="w-3.5 h-3.5 text-blue-600" /> Vị trí của bạn
              </button>
              <button
                type="button"
                onClick={() => setPickingOriginOnMap(!pickingOriginOnMap)}
                className={`px-2.5 py-1.5 rounded-lg font-medium flex items-center gap-1 transition-colors ${
                  pickingOriginOnMap
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <Crosshair className="w-3.5 h-3.5" />
                {pickingOriginOnMap ? 'Đang chờ bấm trên bản đồ...' : 'Chọn trên bản đồ'}
              </button>
            </div>

            {/* Route Result */}
            {isCalculatingRoute ? (
              <div className="p-3 rounded-xl bg-blue-50 text-blue-700 text-xs flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Đang tìm đường đi tối ưu...
              </div>
            ) : routeInfo ? (
              <div className="p-3.5 rounded-2xl bg-blue-50/80 border border-blue-200 flex items-center justify-between">
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-extrabold text-blue-700">
                      {routeInfo.durationMin >= 60
                        ? `${Math.floor(routeInfo.durationMin / 60)} giờ ${routeInfo.durationMin % 60} phút`
                        : `${routeInfo.durationMin} phút`}
                    </span>
                    <span className="text-xs font-semibold text-slate-600">({routeInfo.distanceKm} km)</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {travelMode === 'driving' ? 'Lộ trình xe máy / ô tô' : 'Lộ trình đi bộ'}
                    {routeInfo.isFallback ? ' (Ước tính đường chim bay)' : ' qua tuyến đường nhanh nhất'}
                  </p>
                </div>
                <Navigation className="w-6 h-6 text-blue-600 shrink-0" />
              </div>
            ) : (
              <p className="text-[11px] text-slate-400 text-center py-1">
                Chọn điểm đi và điểm đến để xem đường đi trên bản đồ.
              </p>
            )}
          </div>
        )}
      </div>
      )}

      {/* 2. MAP CONTAINER */}
      <div
        ref={mapContainerRef}
        style={{ height: 'calc(100vh - 4rem)', width: '100%', minHeight: '500px' }}
        className={`w-full flex-1 ${pickingOriginOnMap ? 'cursor-crosshair' : ''}`}
      />

      {/* 3. BOTTOM AI ASSISTANT BUTTON */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[1000] flex flex-col items-center gap-2">
        {!isAiDrawerOpen && (
          <button
            onClick={() => setIsAiDrawerOpen(true)}
            className="group bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold px-5 py-3 rounded-full shadow-2xl flex items-center gap-2 transition-all hover:scale-105 border-2 border-white/60"
          >
            <Sparkles className="w-4 h-4 text-yellow-300 animate-pulse" />
            <span className="text-xs sm:text-sm">Hỏi Trợ lý AI Bản đồ</span>
          </button>
        )}
      </div>

      {/* 4. AI MAP DRAWER */}
      {isAiDrawerOpen && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[1001] w-full max-w-2xl px-4 animate-in fade-in slide-in-from-bottom duration-300">
          <div className="bg-white rounded-3xl p-5 shadow-2xl border border-indigo-200 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  <Sparkles className="w-5 h-5 text-indigo-600" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Trợ lý AI Bản đồ TroFinder</h3>
                  <p className="text-[11px] text-slate-500">
                    Tìm phòng thông minh theo trường học và khoảng cách thực tế.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAiDrawerOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAiMapSearch();
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="VD: Tìm phòng quanh ĐH Bách Khoa và ĐH Xây Dựng dưới 4 triệu..."
                className="flex-1 px-4 py-3 text-xs sm:text-sm bg-slate-50 border border-indigo-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                disabled={isAiSearching}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold px-5 py-3 rounded-2xl flex items-center gap-1.5 shrink-0 disabled:opacity-50"
              >
                {isAiSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>Hỏi AI</span>
              </button>
            </form>

            {aiResponse && (
              <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-indigo-900">📍 Điểm mốc: {aiResponse.anchorName}</span>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                    Ghim {aiResponse.totalFound} phòng
                  </span>
                </div>
                <p className="text-xs text-slate-700 whitespace-pre-line bg-white/80 p-3 rounded-xl border border-indigo-100">
                  {aiResponse.aiAnalysis}
                </p>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAiDrawerOpen(false);
                      if (aiResponse.markers?.length) fitToMarkers(aiResponse.markers);
                    }}
                    className="text-xs font-semibold text-indigo-600 flex items-center gap-1"
                  >
                    Xem trên bản đồ <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. SELECTED ROOM POPUP CARD */}
      {selectedMarker && (
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-[1000] max-w-md w-full mx-auto px-4">
          <div className="bg-white rounded-2xl p-4 shadow-2xl border border-slate-200 flex gap-3 relative">
            <button
              onClick={() => setSelectedMarker(null)}
              className="absolute top-2 right-2 w-6 h-6 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-xs font-bold"
            >
              ✕
            </button>
            <div className="w-20 h-20 rounded-xl bg-slate-100 overflow-hidden shrink-0">
              <img
                src={getImageSrc(selectedMarker.thumbnail)}
                alt={selectedMarker.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 flex flex-col justify-between min-w-0">
              <div>
                <span className="text-sm font-bold text-red-600 block">
                  {(Number(selectedMarker.price) / 1000000).toLocaleString('vi-VN')} tr/tháng
                </span>
                <h4 className="text-xs font-semibold text-slate-900 line-clamp-1">{selectedMarker.title}</h4>
                <p className="text-[11px] text-slate-500 line-clamp-1">{selectedMarker.address}</p>
              </div>
              <div className="flex items-center gap-3 mt-1.5">
                <Link
                  to={`/rooms/${selectedMarker.id}`}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
                >
                  Xem chi tiết <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    openDirectionsTo({
                      name: selectedMarker.title,
                      address: selectedMarker.address,
                      lat: Number(selectedMarker.latitude),
                      lng: Number(selectedMarker.longitude),
                      type: 'room',
                    });
                    setSelectedMarker(null);
                  }}
                  className="text-xs font-semibold text-teal-700 hover:text-teal-800 flex items-center gap-1"
                >
                  <CornerUpRight className="w-3.5 h-3.5" /> Đường đi
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
