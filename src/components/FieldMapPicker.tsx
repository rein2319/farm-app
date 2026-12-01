import React, { useState, useEffect, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Field } from '../types';
import { sortFieldsByNumber } from '../data/pdfFieldData';
import { MapPin, Navigation, Check, X, Search, Layers, Compass, Loader2 } from 'lucide-react';

// Leaflet用 カスタムピンアイコン（アセット未検出エラーを防止）
const selectedPinIcon = L.divIcon({
  className: 'custom-selected-pin',
  html: `
    <div style="position: relative; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center;">
      <div style="width: 20px; height: 20px; background-color: #ef4444; border: 3px solid #ffffff; border-radius: 50%; box-shadow: 0 4px 10px rgba(0,0,0,0.4); animation: pulse 1.5s infinite;"></div>
      <div style="position: absolute; bottom: -6px; width: 0; height: 0; border-left: 6px solid transparent; border-right: 6px solid transparent; border-top: 8px solid #ef4444;"></div>
    </div>
  `,
  iconSize: [36, 36],
  iconAnchor: [18, 36],
  popupAnchor: [0, -36],
});

const existingFieldIcon = L.divIcon({
  className: 'custom-field-pin',
  html: `
    <div style="position: relative; width: 28px; height: 28px; display: flex; align-items: center; justify-content: center;">
      <div style="width: 16px; height: 16px; background-color: #10b981; border: 2px solid #ffffff; border-radius: 50%; box-shadow: 0 2px 6px rgba(0,0,0,0.3);"></div>
    </div>
  `,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -28],
});

interface FieldMapPickerProps {
  fields: Field[];
  selectedLocation: { lat: number; lng: number; address?: string } | null;
  onSelectLocation: (loc: { lat: number; lng: number; address?: string }) => void;
  onClose?: () => void;
  isHighContrast?: boolean;
}

const DEFAULT_CENTER = { lat: 35.6812, lng: 139.7671 }; // 東京近郊・日本中央付近

// 地図中心を制御するコンポーネント
function MapController({ center, zoom }: { center: { lat: number; lng: number }; zoom?: number }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo([center.lat, center.lng], zoom || map.getZoom(), { duration: 1.2 });
  }, [center, map, zoom]);
  return null;
}

// クリック＆ドラッグでピンを移動・選択するコンポーネント
function LocationMarker({
  position,
  setPosition,
}: {
  position: { lat: number; lng: number } | null;
  setPosition: (pos: { lat: number; lng: number }) => void;
}) {
  const map = useMapEvents({
    click(e) {
      setPosition({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });

  const markerRef = useRef<L.Marker>(null);

  const eventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker != null) {
          const latLng = marker.getLatLng();
          setPosition({ lat: latLng.lat, lng: latLng.lng });
        }
      },
    }),
    [setPosition]
  );

  return position === null ? null : (
    <Marker
      draggable={true}
      eventHandlers={eventHandlers}
      position={[position.lat, position.lng]}
      ref={markerRef}
      icon={selectedPinIcon}
    >
      <Popup>
        <div className="text-center p-1">
          <p className="font-extrabold text-xs text-red-600">📍 選択中の圃場位置</p>
          <p className="text-2xs font-mono text-gray-700 mt-1">
            緯度: {position.lat.toFixed(6)}<br />
            経度: {position.lng.toFixed(6)}
          </p>
          <p className="text-2xs text-gray-500 mt-1">（ピンをドラッグして微調整できます）</p>
        </div>
      </Popup>
    </Marker>
  );
}

export const FieldMapPicker: React.FC<FieldMapPickerProps> = ({
  fields,
  selectedLocation,
  onSelectLocation,
  onClose,
  isHighContrast,
}) => {
  const [center, setCenter] = useState<{ lat: number; lng: number }>(
    selectedLocation ? { lat: selectedLocation.lat, lng: selectedLocation.lng } : DEFAULT_CENTER
  );
  const [zoom, setZoom] = useState<number>(selectedLocation ? 16 : 14);
  const [markerPosition, setMarkerPosition] = useState<{ lat: number; lng: number } | null>(
    selectedLocation ? { lat: selectedLocation.lat, lng: selectedLocation.lng } : null
  );

  const [mapType, setMapType] = useState<'standard' | 'satellite'>('satellite'); // 農地が見やすい衛星画像を初期表示
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  // 初回ロード時に登録済み圃場があれば中心を合わせる
  useEffect(() => {
    if (!selectedLocation && fields.length > 0) {
      const validFields = fields.filter((f) => f.lat && f.lng);
      if (validFields.length > 0) {
        setCenter({ lat: validFields[0].lat!, lng: validFields[0].lng! });
        setZoom(15);
      }
    }
  }, []);

  // GPSで現在地に移動
  const handleCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('お使いの端末・ブラウザは位置情報(GPS)機能に対応していません。');
      return;
    }
    setIsLocating(true);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCenter(coords);
        setMarkerPosition(coords);
        setZoom(17);
        setIsLocating(false);
      },
      (err) => {
        setIsLocating(false);
        alert('現在地の取得に失敗しました。スマホの位置情報サービスがONになっているかご確認ください。');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // 住所・地名検索 (Nominatim)
  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          searchQuery.trim()
        )}&limit=1`
      );
      const data = await response.json();
      if (data && data.length > 0) {
        const lat = parseFloat(data[0].lat);
        const lon = parseFloat(data[0].lon);
        const coords = { lat, lng: lon };
        setCenter(coords);
        setMarkerPosition(coords);
        setZoom(16);
      } else {
        alert(`「${searchQuery}」の場所が見つかりませんでした。別の市区町村名や農地名をお試しください。`);
      }
    } catch (err) {
      console.error('Search error:', err);
      alert('検索中にエラーが発生しました。ネットワーク環境をご確認ください。');
    } finally {
      setIsSearching(false);
    }
  };

  // 決定ボタン
  const handleConfirm = () => {
    if (!markerPosition) {
      alert('地図上をタップまたはクリックして圃場の位置にピンを設置してください。');
      return;
    }
    onSelectLocation({
      lat: markerPosition.lat,
      lng: markerPosition.lng,
    });
    if (onClose) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-fadeIn">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden border border-emerald-300 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-800 to-teal-800 text-white p-3 sm:p-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-emerald-700/80 rounded-lg">
              <MapPin className="w-5 h-5 text-emerald-200" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight">
                📍 画面でピンを指して圃場位置を登録
              </h2>
              <p className="text-2xs sm:text-xs text-emerald-200 font-medium">
                地図上をタップ・クリックして赤ピンを設置できます
              </p>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 hover:bg-emerald-700/60 rounded-full transition cursor-pointer text-emerald-100"
            >
              <X className="w-6 h-6" />
            </button>
          )}
        </div>

        {/* Toolbar (Search & Controls) */}
        <div className="p-2 sm:p-3 bg-emerald-50 border-b border-emerald-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          {/* 地名検索 */}
          <form onSubmit={handleSearch} className="flex-1 min-w-[240px] flex items-center gap-1.5">
            <div className="relative flex-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="住所・市町村名・地域名で検索 (例: 北海道帯広市)"
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-emerald-300 rounded-xl font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
              <Search className="w-4 h-4 text-emerald-600 absolute left-2.5 top-1/2 -translate-y-1/2" />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs rounded-xl shadow-2xs transition flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50"
            >
              {isSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : '検索'}
            </button>
          </form>

          {/* 右側アクション (GPS現在地 & 衛星写真固定表示) */}
          <div className="flex items-center gap-2 shrink-0">
            {/* 衛星写真固定バッジ */}
            <div
              className="px-2.5 py-1.5 bg-emerald-800 text-white font-extrabold text-xs rounded-xl shadow-2xs flex items-center gap-1"
              title="衛星写真固定表示"
            >
              <Layers className="w-3.5 h-3.5 text-emerald-300" />
              <span>🛰️ 衛星写真表示中</span>
            </div>

            {/* GPS現在地 */}
            <button
              type="button"
              onClick={handleCurrentLocation}
              disabled={isLocating}
              className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs rounded-xl shadow-2xs transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
              title="GPSで現在地にジャンプ"
            >
              {isLocating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Navigation className="w-3.5 h-3.5" />
              )}
              <span>現在地</span>
            </button>
          </div>
        </div>

        {/* Interactive Map Area */}
        <div className="relative w-full flex-1 min-h-[360px] sm:min-h-[460px] bg-gray-100 z-0">
          <MapContainer
            center={[center.lat, center.lng]}
            zoom={zoom}
            scrollWheelZoom={true}
            style={{ width: '100%', height: '100%', minHeight: '360px' }}
          >
            <MapController center={center} zoom={zoom} />

            {/* Tile Layer (高解像度衛星写真固定) */}
            <TileLayer
              attribution="&copy; Esri World Imagery"
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            />

            {/* 既存圃場の緑色マーカー表示 */}
            {sortFieldsByNumber(fields)
              .filter((f) => f.lat && f.lng)
              .map((f) => (
                <Marker key={f.id} position={[f.lat!, f.lng!]} icon={existingFieldIcon}>
                  <Popup>
                    <div className="p-1 text-center">
                      <p className="font-black text-xs text-emerald-800">🌱 {f.name}</p>
                      <p className="text-2xs text-gray-600 mt-0.5">
                        面積: {f.areaValue} {f.unit}
                      </p>
                    </div>
                  </Popup>
                </Marker>
              ))}

            {/* 現在選択・設置中の赤色マーカー */}
            <LocationMarker position={markerPosition} setPosition={setMarkerPosition} />
          </MapContainer>

          {/* 指示ガイドオーバーレイ */}
          <div className="absolute top-3 left-3 z-[400] bg-black/75 text-white text-2xs sm:text-xs px-3 py-1.5 rounded-full backdrop-blur-xs shadow-md font-bold flex items-center gap-1.5 pointer-events-none">
            <Compass className="w-3.5 h-3.5 text-amber-300 animate-spin" />
            <span>地図上の好きな場所をタップしてピンを立ててください</span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-3 sm:p-4 bg-white border-t border-emerald-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs">
            <span className="font-black text-gray-700">選択座標: </span>
            {markerPosition ? (
              <span className="font-mono text-emerald-700 font-extrabold bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-300">
                緯度: {markerPosition.lat.toFixed(6)}, 経度: {markerPosition.lng.toFixed(6)}
              </span>
            ) : (
              <span className="text-amber-600 font-bold">（まだピンが選ばれていません）</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-extrabold text-xs rounded-xl transition cursor-pointer"
              >
                キャンセル
              </button>
            )}
            <button
              type="button"
              onClick={handleConfirm}
              disabled={!markerPosition}
              className={`px-5 py-2.5 font-extrabold text-xs rounded-xl flex items-center gap-1.5 transition shadow-sm cursor-pointer ${
                markerPosition
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white active:scale-95'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>この位置を圃場座標として確定</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
