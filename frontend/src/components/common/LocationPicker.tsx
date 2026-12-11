import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Search, Loader2 } from 'lucide-react';
import { addressService, AddressOption } from '../../services/address.service';

interface LocationPickerProps {
  provinceId?: number;
  districtId?: number;
  wardId?: number;
  address: string;
  latitude?: number;
  longitude?: number;
  onAddressChange: (address: string) => void;
  onWardChange: (wardId: number) => void;
  onCoordinatesChange: (lat: number, lng: number) => void;
}

const DEFAULT_LAT = 21.0285;
const DEFAULT_LNG = 105.8542;

export const LocationPicker: React.FC<LocationPickerProps> = ({
  provinceId: initialProvinceId,
  districtId: initialDistrictId,
  wardId: initialWardId,
  address,
  latitude,
  longitude,
  onAddressChange,
  onWardChange,
  onCoordinatesChange,
}) => {
  const [provinces, setProvinces] = useState<AddressOption[]>([]);
  const [districts, setDistricts] = useState<AddressOption[]>([]);
  const [wards, setWards] = useState<AddressOption[]>([]);

  const [selectedProvinceId, setSelectedProvinceId] = useState<number>(initialProvinceId || 0);
  const [selectedDistrictId, setSelectedDistrictId] = useState<number>(initialDistrictId || 0);
  const [selectedWardId, setSelectedWardId] = useState<number>(initialWardId || 0);

  const [isGeocoding, setIsGeocoding] = useState(false);
  const [geocodeHint, setGeocodeHint] = useState<string>('');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  // Sync initial IDs when editing an existing room
  useEffect(() => {
    if (initialProvinceId) setSelectedProvinceId(initialProvinceId);
    if (initialDistrictId) setSelectedDistrictId(initialDistrictId);
    if (initialWardId) setSelectedWardId(initialWardId);
  }, [initialProvinceId, initialDistrictId, initialWardId]);

  // Load provinces
  useEffect(() => {
    addressService.getProvinces().then((list) => {
      setProvinces(list);
      if (!initialProvinceId && list.length > 0 && selectedProvinceId === 0) {
        const haNoi = list.find((p) => p.name.toLowerCase().includes('hà nội')) || list[0];
        setSelectedProvinceId(haNoi.id);
      }
    }).catch(() => {});
  }, []);

  // Load districts when province changes
  useEffect(() => {
    if (!selectedProvinceId) {
      setDistricts([]);
      return;
    }
    addressService.getDistricts(selectedProvinceId).then((list) => {
      setDistricts(list);
      if (list.length > 0) {
        const hasCurrent = list.some((d) => d.id === selectedDistrictId);
        if (!hasCurrent) {
          setSelectedDistrictId(list[0].id);
        }
      } else {
        setSelectedDistrictId(0);
      }
    }).catch(() => {});
  }, [selectedProvinceId]);

  // Load wards when district changes
  useEffect(() => {
    if (!selectedDistrictId) {
      setWards([]);
      return;
    }
    addressService.getWards(selectedDistrictId).then((list) => {
      setWards(list);
      if (list.length > 0) {
        const hasCurrent = list.some((w) => w.id === selectedWardId);
        const nextWardId = hasCurrent ? selectedWardId : list[0].id;
        setSelectedWardId(nextWardId);
        onWardChange(nextWardId);
      }
    }).catch(() => {});
  }, [selectedDistrictId]);

  // Initialize Leaflet mini-map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const startLat = latitude || DEFAULT_LAT;
    const startLng = longitude || DEFAULT_LNG;

    const map = L.map(mapContainerRef.current, {
      center: [startLat, startLng],
      zoom: latitude && longitude ? 16 : 13,
      zoomControl: true,
    });

    const googleStreetLayer = L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      subdomains: ['0', '1', '2', '3'],
      attribution: '&copy; Google Maps',
      maxZoom: 20,
    }).addTo(map);

    const googleHybridLayer = L.tileLayer('https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
      subdomains: ['0', '1', '2', '3'],
      attribution: '&copy; Google Maps Satellite',
      maxZoom: 20,
    });

    L.control.layers(
      {
        'Bản đồ Google': googleStreetLayer,
        'Vệ tinh': googleHybridLayer,
      },
      undefined,
      { position: 'topright' }
    ).addTo(map);

    setTimeout(() => {
      map.invalidateSize();
    }, 200);

    const pinIcon = L.divIcon({
      className: 'custom-location-pin',
      html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;background:#dc2626;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.35);"></div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 28],
    });

    const marker = L.marker([startLat, startLng], {
      draggable: true,
      icon: pinIcon,
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      onCoordinatesChange(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
      setGeocodeHint('Đã cập nhật vị trí theo ghim bạn kéo trên bản đồ.');
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      marker.setLatLng(e.latlng);
      onCoordinatesChange(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      setGeocodeHint('Đã chọn vị trí ghim trên bản đồ.');
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  // Sync external coordinate changes onto map
  useEffect(() => {
    if (latitude && longitude && mapRef.current && markerRef.current) {
      markerRef.current.setLatLng([latitude, longitude]);
      mapRef.current.setView([latitude, longitude], 16, { animate: true });
    }
  }, [latitude, longitude]);

  const handleGeocodeAddress = async () => {
    const provinceName = provinces.find((p) => p.id === selectedProvinceId)?.name || '';
    const districtName = districts.find((d) => d.id === selectedDistrictId)?.name || '';
    const wardName = wards.find((w) => w.id === selectedWardId)?.name || '';

    const queries = [
      [address, wardName, districtName, provinceName, 'Việt Nam'].filter(Boolean).join(', '),
      [address, districtName, provinceName, 'Việt Nam'].filter(Boolean).join(', '),
      [wardName, districtName, provinceName, 'Việt Nam'].filter(Boolean).join(', '),
      [districtName, provinceName, 'Việt Nam'].filter(Boolean).join(', '),
    ].filter((q, idx, arr) => q.length > 0 && arr.indexOf(q) === idx);

    if (queries.length === 0) return;

    setIsGeocoding(true);
    setGeocodeHint('');

    try {
      for (const q of queries) {
        try {
          const res = await fetch(
            `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=1`
          );
          if (res.ok) {
            const data = await res.json();
            const coords = data?.features?.[0]?.geometry?.coordinates;
            if (Array.isArray(coords) && coords.length >= 2) {
              const lng = Number(coords[0].toFixed(6));
              const lat = Number(coords[1].toFixed(6));
              onCoordinatesChange(lat, lng);
              setGeocodeHint(`Đã định vị: ${q}`);
              return;
            }
          }
        } catch {
          // try next fallback
        }

        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=vn&q=${encodeURIComponent(q)}`
          );
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data) && data.length > 0) {
              const lat = Number(parseFloat(data[0].lat).toFixed(6));
              const lng = Number(parseFloat(data[0].lon).toFixed(6));
              onCoordinatesChange(lat, lng);
              setGeocodeHint(`Đã định vị: ${q}`);
              return;
            }
          }
        } catch {
          // try next fallback
        }
      }
      setGeocodeHint('Không tìm thấy địa chỉ chính xác, bạn hãy bấm hoặc kéo ghim đỏ trực tiếp trên bản đồ bên dưới.');
    } finally {
      setIsGeocoding(false);
    }
  };

  return (
    <div className="space-y-4 p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
          <MapPin className="w-4 h-4 text-red-500" />
          Địa chỉ & Vị trí trên bản đồ
        </span>
        {latitude && longitude && (
          <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
            {latitude.toFixed(5)}, {longitude.toFixed(5)}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-1">Tỉnh / Thành phố *</label>
          <select
            value={selectedProvinceId}
            onChange={(e) => {
              setSelectedProvinceId(Number(e.target.value));
              setSelectedDistrictId(0);
              setSelectedWardId(0);
            }}
            className="w-full p-2.5 text-xs border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
          >
            <option value={0}>-- Chọn Tỉnh/Thành --</option>
            {provinces.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-1">Quận / Huyện *</label>
          <select
            value={selectedDistrictId}
            onChange={(e) => {
              setSelectedDistrictId(Number(e.target.value));
              setSelectedWardId(0);
            }}
            disabled={!selectedProvinceId}
            className="w-full p-2.5 text-xs border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none disabled:bg-slate-100"
          >
            <option value={0}>-- Chọn Quận/Huyện --</option>
            {districts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-1">Phường / Xã *</label>
          <select
            value={selectedWardId}
            onChange={(e) => {
              const id = Number(e.target.value);
              setSelectedWardId(id);
              onWardChange(id);
            }}
            disabled={!selectedDistrictId}
            className="w-full p-2.5 text-xs border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none disabled:bg-slate-100"
          >
            <option value={0}>-- Chọn Phường/Xã --</option>
            {wards.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="text-xs font-semibold text-slate-700 block mb-1">Địa chỉ chi tiết *</label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            required
            value={address}
            onChange={(e) => onAddressChange(e.target.value)}
            placeholder="Số nhà, ngõ ngách, tên đường..."
            className="flex-1 p-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleGeocodeAddress}
            disabled={isGeocoding}
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
          >
            {isGeocoding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            Tìm vị trí trên bản đồ
          </button>
        </div>
        {geocodeHint && <p className="text-[11px] text-blue-600 mt-1">{geocodeHint}</p>}
      </div>

      <div>
        <div
          ref={mapContainerRef}
          className="w-full h-64 rounded-xl border border-slate-300 overflow-hidden z-0"
        />
        <p className="text-[11px] text-slate-500 mt-1.5">
          Mẹo: Bấm nút <strong>Tìm vị trí trên bản đồ</strong> hoặc <strong>bấm / kéo ghim đỏ</strong> trực tiếp tới đúng vị trí nhà trọ của bạn.
        </p>
      </div>
    </div>
  );
};
