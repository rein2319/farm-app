import React, { useState } from 'react';
import { WorkLog, Field, AgriMaterial } from '../types';
import { fetchCurrentWeather, PRESET_LOCATIONS, fetchWeatherByCoords } from '../utils/weather';
import { exportWorkLogsToCSV, getUnitLabel } from '../utils/calculator';
import { compressImage } from '../utils/imageCompressor';
import { saveDocument, deleteDocument } from '../lib/firebase';
import { sortFieldsByNumber } from '../data/pdfFieldData';
import {
  MapPin,
  CloudSun,
  Plus,
  Search,
  Trash2,
  Edit2,
  Copy,
  Download,
  Calendar,
  Thermometer,
  Droplets,
  ClipboardList,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Clock,
  Camera,
  Image as ImageIcon,
  X,
  Maximize2,
  Package,
  Compass,
  Navigation,
  CheckSquare,
  Square,
  Check,
  Layers,
} from 'lucide-react';

interface WorkLogSectionProps {
  logs: WorkLog[];
  setLogs: React.Dispatch<React.SetStateAction<WorkLog[]>>;
  fields: Field[];
  setFields?: React.Dispatch<React.SetStateAction<Field[]>>;
  agriMaterials?: AgriMaterial[];
  isHighContrast: boolean;
}

const WORK_TYPE_PRESETS = [
  '施肥・元肥',
  '追肥',
  '耕起・代かき',
  '播種・定植',
  '防除・消毒',
  '中耕・除草',
  '水管理',
  '整枝・収穫前管理',
  '収穫・出荷',
  '機材整備',
];

export const WorkLogSection: React.FC<WorkLogSectionProps> = ({
  logs,
  setLogs,
  fields,
  setFields,
  agriMaterials = [],
  isHighContrast,
}) => {
  // 今日の日付 (YYYY-MM-DD)
  const getTodayStr = () => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const [date, setDate] = useState(getTodayStr());
  const [fieldName, setFieldName] = useState('');
  const [selectedFields, setSelectedFields] = useState<string[]>([]);
  const [showMultiSelect, setShowMultiSelect] = useState<boolean>(false);
  const [isBulkCreate, setIsBulkCreate] = useState<boolean>(false);
  const [multiSaveNotice, setMultiSaveNotice] = useState<string | null>(null);

  const [workType, setWorkType] = useState('施肥・元肥');

  // 複数圃場の選択・解除トグル
  const handleToggleField = (fName: string) => {
    let next: string[];
    if (selectedFields.includes(fName)) {
      next = selectedFields.filter((item) => item !== fName);
    } else {
      next = [...selectedFields, fName];
    }
    setSelectedFields(next);
    setFieldName(next.join(', '));
  };

  const handleSelectAllFields = () => {
    const allNames = sortFieldsByNumber(fields).map((f) => f.name);
    setSelectedFields(allNames);
    setFieldName(allNames.join(', '));
  };

  const handleClearAllFields = () => {
    setSelectedFields([]);
    setFieldName('');
  };
  const [materials, setMaterials] = useState('');
  const [weather, setWeather] = useState('');
  const [temperature, setTemperature] = useState('');
  const [maxTemp, setMaxTemp] = useState('');
  const [minTemp, setMinTemp] = useState('');
  const [humidity, setHumidity] = useState('');
  const [notes, setNotes] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [isCompressingImage, setIsCompressingImage] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState(false);
  const [weatherStatusMsg, setWeatherStatusMsg] = useState<{
    text: string;
    isError: boolean;
  } | null>(null);

  // 現在地からの距離計算・近い圃場自動判定用ステート
  const [isLocatingNearField, setIsLocatingNearField] = useState(false);
  const [nearFieldMessage, setNearFieldMessage] = useState<{
    text: string;
    isError: boolean;
    userCoords?: { lat: number; lng: number };
  } | null>(null);
  const [sortedFieldsByDist, setSortedFieldsByDist] = useState<
    { field: Field; distanceMeters: number }[]
  >([]);

  // 2点間の直線距離計算 (メートル単位・Haversine公式)
  const calculateDistanceMeters = (
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number => {
    const R = 6371e3; // 地球半径(m)
    const rad = Math.PI / 180;
    const dLat = (lat2 - lat1) * rad;
    const dLon = (lon2 - lon1) * rad;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * rad) *
        Math.cos(lat2 * rad) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c);
  };

  // 現在地を取得して最も近い圃場を自動選択
  const handleSelectNearestField = () => {
    if (!navigator.geolocation) {
      setNearFieldMessage({
        text: 'お使いの端末・ブラウザは位置情報(GPS)機能に対応していません。',
        isError: true,
      });
      return;
    }

    setIsLocatingNearField(true);
    setNearFieldMessage(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocatingNearField(false);
        const userLat = pos.coords.latitude;
        const userLng = pos.coords.longitude;

        // GPS座標(lat, lng)が登録されている圃場を抽出
        const fieldsWithCoords = fields.filter(
          (f) => typeof f.lat === 'number' && typeof f.lng === 'number'
        );

        if (fieldsWithCoords.length === 0) {
          setNearFieldMessage({
            text: `📍 現在地 (緯度:${userLat.toFixed(5)}, 経度:${userLng.toFixed(5)}) を検出しました。\nまだマップ位置(GPS)が設定された圃場がありません。「現在地を対象圃場として保存」で設定するか、「圃場一覧」タブのマップで位置を設定してください。`,
            isError: true,
            userCoords: { lat: userLat, lng: userLng },
          });
          return;
        }

        // 距離計算して近い順にソート
        const calculated = fieldsWithCoords
          .map((f) => ({
            field: f,
            distanceMeters: calculateDistanceMeters(userLat, userLng, f.lat!, f.lng!),
          }))
          .sort((a, b) => a.distanceMeters - b.distanceMeters);

        setSortedFieldsByDist(calculated);

        const nearest = calculated[0];
        setFieldName(nearest.field.name);

        const distText =
          nearest.distanceMeters >= 1000
            ? `${(nearest.distanceMeters / 1000).toFixed(2)}km`
            : `${nearest.distanceMeters}m`;

        setNearFieldMessage({
          text: `📍 現在地から最も近い圃場「${nearest.field.name}」 (現在地から約${distText}) を自動選択しました！`,
          isError: false,
          userCoords: { lat: userLat, lng: userLng },
        });
      },
      (err) => {
        setIsLocatingNearField(false);
        let msg = '位置情報の取得に失敗しました。';
        if (err.code === err.PERMISSION_DENIED) {
          msg = '位置情報の利用が許可されていません。端末またはブラウザの位置情報設定をONにしてください。';
        }
        setNearFieldMessage({
          text: msg,
          isError: true,
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  };

  // 現在地のGPS位置情報を選択中圃場に保存・同期する機能
  const handleQuickSaveCurrentLocationToField = (
    targetName: string,
    coords: { lat: number; lng: number }
  ) => {
    const targetField = fields.find((f) => f.name === targetName);
    if (!targetField) {
      alert(`圃場「${targetName}」が見つかりませんでした。`);
      return;
    }

    const updatedField: Field = {
      ...targetField,
      lat: coords.lat,
      lng: coords.lng,
    };

    saveDocument('fields', updatedField);
    if (setFields) {
      setFields((prev) =>
        prev.map((f) => (f.id === targetField.id ? updatedField : f))
      );
    }

    setNearFieldMessage({
      text: `✅ 圃場「${targetName}」に現在地 (緯度:${coords.lat.toFixed(5)}, 経度:${coords.lng.toFixed(5)}) のマップ位置を保存しました！`,
      isError: false,
      userCoords: coords,
    });

    // 自動再計算
    setTimeout(() => {
      handleSelectNearestField();
    }, 400);
  };

  // 検索キーワード
  const [searchTerm, setSearchTerm] = useState('');

  // 拡大プレビュー用モーダル状態
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // 選択地域からの天気取得ハンドラー
  const handleFetchWeatherByPreset = async (lat: number, lon: number, locationName: string) => {
    setIsLoadingWeather(true);
    setWeatherStatusMsg(null);
    try {
      const info = await fetchWeatherByCoords(lat, lon);
      setWeather(info.weather);
      setTemperature(info.temperature.toString());
      if (info.maxTemp !== undefined) setMaxTemp(info.maxTemp.toString());
      if (info.minTemp !== undefined) setMinTemp(info.minTemp.toString());
      setHumidity(info.humidity.toString());

      const maxMinStr =
        info.maxTemp !== undefined && info.minTemp !== undefined
          ? ` / 最高${info.maxTemp}℃ / 最低${info.minTemp}℃`
          : '';

      setWeatherStatusMsg({
        text: `🌤️ ${locationName} の気象情報を反映しました (${info.weather} / 現在${info.temperature}℃${maxMinStr} / 湿度${info.humidity}%)`,
        isError: false,
      });
    } catch (err: any) {
      setWeatherStatusMsg({
        text: err.message || '気象データの取得に失敗しました。',
        isError: true,
      });
    } finally {
      setIsLoadingWeather(false);
    }
  };

  // 天気自動取得処理
  const handleFetchWeather = async () => {
    setIsLoadingWeather(true);
    setWeatherStatusMsg(null);
    try {
      const info = await fetchCurrentWeather();
      setWeather(info.weather);
      setTemperature(info.temperature.toString());
      if (info.maxTemp !== undefined) setMaxTemp(info.maxTemp.toString());
      if (info.minTemp !== undefined) setMinTemp(info.minTemp.toString());
      setHumidity(info.humidity.toString());

      const maxMinStr =
        info.maxTemp !== undefined && info.minTemp !== undefined
          ? ` / 最高${info.maxTemp}℃ / 最低${info.minTemp}℃`
          : '';

      setWeatherStatusMsg({
        text: `📍 現在地の天気を自動取得しました (${info.weather} / 現在${info.temperature}℃${maxMinStr} / 湿度${info.humidity}%)`,
        isError: false,
      });
    } catch (err: any) {
      setWeatherStatusMsg({
        text: err.message || '天気の自動取得に失敗しました。GPS拒否の場合や屋内の場合は、下部から都道府県を選んで取得することもできます。',
        isError: true,
      });
    } finally {
      setIsLoadingWeather(false);
    }
  };

  // 画像アップロード・カメラ撮影ハンドラー
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsCompressingImage(true);
    try {
      const compressedList: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const compressed = await compressImage(files[i]);
        compressedList.push(compressed);
      }
      setImages((prev) => [...prev, ...compressedList]);
    } catch (err) {
      alert('画像の処理に失敗しました。別の画像で試してください。');
      console.error(err);
    } finally {
      setIsCompressingImage(false);
      // reset file input
      e.target.value = '';
    }
  };

  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !workType.trim()) {
      alert('「日付」と「作業内容」は必須項目です。');
      return;
    }

    if (editingId) {
      const existing = logs.find((l) => l.id === editingId);
      const updatedLog: WorkLog = {
        ...(existing || { id: editingId, createdAt: Date.now() }),
        date,
        fieldName: fieldName.trim(),
        workType: workType.trim(),
        materials: materials.trim(),
        weather: weather.trim(),
        temperature: temperature.toString().trim(),
        maxTemp: maxTemp.toString().trim(),
        minTemp: minTemp.toString().trim(),
        humidity: humidity.toString().trim(),
        notes: notes.trim(),
        images: images,
      };
      setLogs((prev) => prev.map((log) => (log.id === editingId ? updatedLog : log)));
      saveDocument('workLogs', updatedLog);
      setEditingId(null);
    } else {
      // 新規記録保存
      if (isBulkCreate && selectedFields.length > 1) {
        // 各圃場ごとに個別記録を一括生成
        const newLogs: WorkLog[] = selectedFields.map((fName, idx) => ({
          id: 'log_' + (Date.now() + idx) + '_' + Math.random().toString(36).substr(2, 4),
          date,
          fieldName: fName.trim(),
          workType: workType.trim(),
          materials: materials.trim(),
          weather: weather.trim(),
          temperature: temperature.toString().trim(),
          maxTemp: maxTemp.toString().trim(),
          minTemp: minTemp.toString().trim(),
          humidity: humidity.toString().trim(),
          notes: notes.trim(),
          images: images,
          createdAt: Date.now() + idx,
        }));

        newLogs.forEach((log) => {
          saveDocument('workLogs', log);
        });

        setLogs((prev) => [...newLogs, ...prev]);
        setMultiSaveNotice(`全${selectedFields.length}件の圃場（${selectedFields.join(', ')}）に個別で作業記録を一括登録しました！`);
        setTimeout(() => setMultiSaveNotice(null), 6000);
      } else {
        // 1件の記録として保存
        const newLog: WorkLog = {
          id: 'log_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
          date,
          fieldName: fieldName.trim(),
          workType: workType.trim(),
          materials: materials.trim(),
          weather: weather.trim(),
          temperature: temperature.toString().trim(),
          maxTemp: maxTemp.toString().trim(),
          minTemp: minTemp.toString().trim(),
          humidity: humidity.toString().trim(),
          notes: notes.trim(),
          images: images,
          createdAt: Date.now(),
        };
        setLogs((prev) => [newLog, ...prev]);
        saveDocument('workLogs', newLog);
      }
    }

    // Reset Form
    setSelectedFields([]);
    setFieldName('');
    setMaterials('');
    setMaxTemp('');
    setMinTemp('');
    setNotes('');
    setImages([]);
  };

  const handleEdit = (log: WorkLog) => {
    setEditingId(log.id);
    setDate(log.date);
    setFieldName(log.fieldName);
    // カンマ区切りの圃場名を分解して selectedFields に復元
    if (log.fieldName) {
      const parts = log.fieldName.split(/[,、]/).map((s) => s.trim()).filter(Boolean);
      setSelectedFields(parts);
    } else {
      setSelectedFields([]);
    }
    setWorkType(log.workType);
    setMaterials(log.materials || '');
    setWeather(log.weather || '');
    setTemperature(log.temperature || '');
    setMaxTemp(log.maxTemp || '');
    setMinTemp(log.minTemp || '');
    setHumidity(log.humidity || '');
    setNotes(log.notes || '');
    setImages(log.images || []);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDuplicate = (log: WorkLog) => {
    const dup: WorkLog = {
      ...log,
      id: 'log_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      date: getTodayStr(),
      notes: log.notes ? `${log.notes} (再記録)` : '',
      createdAt: Date.now(),
    };
    setLogs((prev) => [dup, ...prev]);
    saveDocument('workLogs', dup);
  };

  const [deletingLogId, setDeletingLogId] = useState<string | null>(null);

  const handleDelete = (id: string) => {
    setLogs((prev) => prev.filter((l) => l.id !== id));
    deleteDocument('workLogs', id);
    setDeletingLogId(null);
  };

  // 検索フィルタリング
  const filteredLogs = logs.filter((log) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      log.fieldName.toLowerCase().includes(term) ||
      log.workType.toLowerCase().includes(term) ||
      (log.materials && log.materials.toLowerCase().includes(term)) ||
      (log.notes && log.notes.toLowerCase().includes(term)) ||
      (log.weather && log.weather.toLowerCase().includes(term)) ||
      log.date.includes(term)
    );
  });

  return (
    <section
      className={`rounded-2xl p-4 sm:p-6 shadow-md transition-all ${
        isHighContrast
          ? 'bg-black text-white border-4 border-yellow-400'
          : 'bg-white text-gray-900 border-2 border-emerald-200'
      }`}
    >
      {/* Title Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <span
            className={`px-3 py-1 rounded-lg text-sm font-black ${
              isHighContrast ? 'bg-yellow-400 text-black' : 'bg-sky-100 text-sky-900'
            }`}
          >
            日誌
          </span>
          <h2 className="text-xl sm:text-2xl font-black flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-sky-600" />
            農作業記録 ＆ 写真保存 ＆ 天気自動取得
          </h2>
        </div>

        <button
          type="button"
          onClick={() => exportWorkLogsToCSV(logs)}
          className="text-xs font-bold px-3 py-1.5 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 flex items-center gap-1 active:scale-95 transition"
        >
          <Download className="w-4 h-4 text-sky-700" />
          <span>作業記録CSV出力</span>
        </button>
      </div>

      {/* 天気自動取得ボタンバー */}
      <div
        className={`p-4 rounded-2xl mb-5 border-2 shadow-sm ${
          isHighContrast
            ? 'bg-gray-900 border-yellow-400'
            : 'bg-gradient-to-r from-sky-50 to-blue-50 border-sky-200'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-extrabold text-sky-800 flex items-center gap-1">
              <Sparkles className="w-4 h-4 text-amber-500" />
              ワンタップで現場の天気・気温・湿度を自動取得 (Open-Meteo API連動)
            </span>
            <p className="text-2xs sm:text-xs text-gray-600 mt-0.5">
              スマホの現在地GPS、または都道府県の選択からリアルタイム気象データをフォームへ反映します。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {/* GPS取得ボタン */}
            <button
              type="button"
              disabled={isLoadingWeather}
              onClick={handleFetchWeather}
              className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm shadow-md flex items-center justify-center gap-1.5 transition active:scale-95 ${
                isLoadingWeather
                  ? 'bg-gray-400 text-white cursor-wait'
                  : isHighContrast
                  ? 'bg-yellow-400 text-black hover:bg-yellow-300'
                  : 'bg-sky-600 hover:bg-sky-700 text-white'
              }`}
            >
              <MapPin className={`w-4 h-4 ${isLoadingWeather ? 'animate-bounce' : ''}`} />
              <span>{isLoadingWeather ? '取得中...' : '📍 GPSで現在地の天気を取得'}</span>
            </button>

            {/* 都道府県プリセット選択 */}
            <div className="flex-1 sm:flex-none flex items-center gap-1 bg-white border border-sky-300 rounded-xl px-2 py-1.5 shadow-2xs">
              <span className="text-2xs font-extrabold text-gray-600 whitespace-nowrap">地域選択:</span>
              <select
                disabled={isLoadingWeather}
                onChange={(e) => {
                  const val = e.target.value;
                  if (!val) return;
                  const [latStr, lonStr, name] = val.split(',');
                  handleFetchWeatherByPreset(parseFloat(latStr), parseFloat(lonStr), name);
                  e.target.value = '';
                }}
                className="text-xs font-bold bg-transparent text-sky-950 focus:outline-none cursor-pointer w-full"
              >
                <option value="">都道府県を選んで取得...</option>
                {PRESET_LOCATIONS.map((loc, idx) => (
                  <option key={idx} value={`${loc.lat},${loc.lon},${loc.name}`}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {weatherStatusMsg && (
          <div
            className={`mt-3 p-3 rounded-xl text-xs font-bold flex flex-col gap-1.5 ${
              weatherStatusMsg.isError
                ? 'bg-red-50 text-red-900 border-2 border-red-300'
                : 'bg-emerald-50 text-emerald-900 border-2 border-emerald-300'
            }`}
          >
            <div className="flex items-center gap-2">
              {weatherStatusMsg.isError ? (
                <AlertCircle className="w-5 h-5 shrink-0 text-red-600" />
              ) : (
                <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
              )}
              <span className="whitespace-pre-wrap">{weatherStatusMsg.text}</span>
            </div>

            {weatherStatusMsg.isError && (
              <div className="mt-1 pt-2 border-t border-red-200 text-2xs space-y-1 text-red-950 font-normal">
                <p className="font-extrabold text-xs">📱 【iPhone / スマホで位置情報エラーが出る場合】</p>
                <ol className="list-decimal list-inside space-y-0.5">
                  <li>iPhoneの「設定」アプリ ➔ 「プライバシーとセキュリティ」 ➔ 「位置情報サービス」がオンになっているか確認します。</li>
                  <li>リストから「Safari」または使用中のブラウザを選択し、「このAppの使用中のみ許可」を選びます。</li>
                  <li>ブラウザでページを再読み込みし、許可ダイアログが表示されたら「許可」をタップしてください。</li>
                </ol>
                <p className="text-gray-600 pt-1">
                  💡 GPSが利用できない場合は、右側の「都道府県を選んで取得」からいつでも天気を自動補完できます。
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 作業記録入力フォーム */}
      <form
        onSubmit={handleSubmit}
        className={`p-4 sm:p-5 rounded-2xl border-2 mb-6 ${
          isHighContrast
            ? 'bg-gray-900 border-yellow-400'
            : 'bg-slate-50 border-sky-300'
        }`}
      >
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-black text-base text-sky-950 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-sky-600" />
            <span>{editingId ? '作業記録を編集' : '新しい作業記録を登録'}</span>
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setMaterials('');
                setNotes('');
                setImages([]);
              }}
              className="text-xs text-red-600 font-bold hover:underline"
            >
              編集キャンセル
            </button>
          )}
        </div>

        {/* 一括保存完了メッセージ */}
        {multiSaveNotice && (
          <div className="mb-3 p-3 bg-emerald-100 border-2 border-emerald-500 rounded-xl text-emerald-950 font-black text-xs flex items-center gap-2 shadow-sm animate-fade-in">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{multiSaveNotice}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 mb-3">
          {/* 日付 */}
          <div className="sm:col-span-3">
            <label className="block text-xs font-black text-gray-700 mb-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-sky-600" />
              作業日付 <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full p-2.5 text-sm font-extrabold rounded-xl border border-gray-300 bg-white"
            />
          </div>

          {/* 圃場名 (複数選択対応 & 現在地自動判定 & プルダウン & 一括登録) */}
          <div className="sm:col-span-9">
            <div className="flex items-center justify-between mb-1.5 flex-wrap gap-1.5">
              <label className="block text-xs font-black text-gray-700 flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                対象圃場
                {selectedFields.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-extrabold text-2xs border border-emerald-300">
                    {selectedFields.length}件選択中
                  </span>
                )}
              </label>

              <div className="flex items-center gap-1.5 flex-wrap">
                {/* 複数選択パネルトグルボタン */}
                <button
                  type="button"
                  onClick={() => setShowMultiSelect(!showMultiSelect)}
                  className={`text-2xs font-black px-2.5 py-1 rounded-lg border flex items-center gap-1.5 shadow-2xs active:scale-95 transition cursor-pointer ${
                    showMultiSelect || selectedFields.length > 1
                      ? 'bg-emerald-700 text-white border-emerald-800'
                      : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-300'
                  }`}
                  title="複数圃場の一括選択・解除パネルを開閉"
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  <span>
                    {showMultiSelect
                      ? '複数選択パネルを閉じる'
                      : selectedFields.length > 1
                      ? `複数選択中 (${selectedFields.length}件)`
                      : '☑ 複数圃場を選択'}
                  </span>
                </button>

                {/* 現在地から最も近い圃場を判定・自動選択ボタン */}
                <button
                  type="button"
                  disabled={isLocatingNearField}
                  onClick={handleSelectNearestField}
                  className={`text-2xs font-black px-2.5 py-1 rounded-lg border flex items-center gap-1 shadow-2xs active:scale-95 transition cursor-pointer ${
                    isLocatingNearField
                      ? 'bg-gray-200 text-gray-600 border-gray-300'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700'
                  }`}
                  title="現在地GPSを取得し、一番近い圃場を自動判定して選択"
                >
                  <Compass className={`w-3.5 h-3.5 ${isLocatingNearField ? 'animate-spin text-amber-300' : ''}`} />
                  <span>{isLocatingNearField ? '現在地判定中...' : '📍 GPSで近い圃場'}</span>
                </button>
              </div>
            </div>

            {/* 複数選択・チップ一覧パネル (常時またはトグル表示) */}
            {(showMultiSelect || selectedFields.length > 1) && (
              <div className="mb-2 p-3 bg-emerald-50/90 rounded-xl border-2 border-emerald-300 space-y-2.5 shadow-2xs">
                <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-emerald-200">
                  <div className="flex items-center gap-1 text-2xs font-black text-emerald-950">
                    <Layers className="w-3.5 h-3.5 text-emerald-700" />
                    <span>複数圃場選択 (タップでオン/オフ):</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleSelectAllFields}
                      className="text-2xs font-black px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white transition active:scale-95 cursor-pointer"
                    >
                      全圃場を選択 ({fields.length}件)
                    </button>
                    <button
                      type="button"
                      onClick={handleClearAllFields}
                      className="text-2xs font-bold px-2 py-1 rounded bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 transition active:scale-95 cursor-pointer"
                    >
                      選択解除
                    </button>
                  </div>
                </div>

                {/* 圃場チップ一覧 */}
                <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto p-1 bg-white/80 rounded-lg border border-emerald-200">
                  {sortFieldsByNumber(fields).map((f) => {
                    const isSelected = selectedFields.includes(f.name);
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => handleToggleField(f.name)}
                        className={`text-2xs font-black px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 transition active:scale-95 cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-600 text-white border-emerald-700 shadow-2xs'
                            : 'bg-white text-gray-800 border-gray-300 hover:bg-emerald-50 hover:border-emerald-300'
                        }`}
                      >
                        {isSelected ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        )}
                        <span>{f.name}</span>
                        {f.areaValue > 0 && (
                          <span className={isSelected ? 'opacity-90' : 'text-gray-500 font-normal'}>
                            ({f.areaValue}{getUnitLabel(f.unit)})
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* 複数選択時の個別一括登録オプション */}
                {!editingId && selectedFields.length > 1 && (
                  <div className="pt-2 border-t border-emerald-200/80 flex items-center justify-between flex-wrap gap-2">
                    <label className="flex items-center gap-2 cursor-pointer bg-amber-100/80 px-2.5 py-1.5 rounded-lg border border-amber-300 text-xs font-black text-amber-950">
                      <input
                        type="checkbox"
                        checked={isBulkCreate}
                        onChange={(e) => setIsBulkCreate(e.target.checked)}
                        className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer"
                      />
                      <span>選択した全{selectedFields.length}件の圃場に「個別で同じ作業記録を一括作成」する</span>
                    </label>
                    <span className="text-2xs text-gray-600 font-bold">
                      {isBulkCreate
                        ? `※「登録する」ボタン1回で ${selectedFields.length}件の独立した作業記録が生成されます`
                        : `※1件の作業記録に「${selectedFields.join(', ')}」としてまとめて記録されます`}
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2">
              {/* プルダウン選択 (単一追加・選択用) */}
              <select
                value={
                  fields.some((f) => f.name === fieldName)
                    ? fieldName
                    : fieldName === ''
                    ? ''
                    : '__custom__'
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '__custom__') {
                    setFieldName('');
                    setSelectedFields([]);
                  } else if (val === '') {
                    setFieldName('');
                    setSelectedFields([]);
                  } else {
                    setFieldName(val);
                    setSelectedFields([val]);
                  }
                }}
                className="w-full p-2.5 text-sm font-extrabold rounded-xl border-2 border-emerald-300 bg-white text-emerald-950 focus:ring-2 focus:ring-emerald-500 focus:outline-none shadow-2xs cursor-pointer"
              >
                <option value="">🌐 指定なし (全体作業)</option>
                <optgroup label="登録済み圃場一覧 (単一選択)">
                  {sortFieldsByNumber(fields).map((f) => (
                    <option key={f.id} value={f.name}>
                      🌾 {f.name} ({f.areaValue} {getUnitLabel(f.unit)}){f.note || f.memo ? ` - 📝 ${f.note || f.memo}` : ''}
                    </option>
                  ))}
                </optgroup>
                <option value="__custom__">✏️ 直接入力 / カンマ区切りで複数指定</option>
              </select>

              {/* テキスト入力 */}
              <input
                type="text"
                value={fieldName}
                onChange={(e) => {
                  const val = e.target.value;
                  setFieldName(val);
                  if (val) {
                    const parts = val.split(/[,、]/).map((s) => s.trim()).filter(Boolean);
                    setSelectedFields(parts);
                  } else {
                    setSelectedFields([]);
                  }
                }}
                placeholder="選択内容の確認・直接入力（カンマ区切りで複数指定も可能）"
                className="w-full p-2 text-xs font-bold rounded-lg border border-gray-300 bg-gray-50/70 text-gray-800 focus:bg-white focus:ring-1 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            {/* 近い圃場判定結果 & クイック選択・保存エリア */}
            {nearFieldMessage && (
              <div
                className={`mt-2 p-2.5 rounded-xl text-xs font-bold shadow-xs ${
                  nearFieldMessage.isError
                    ? 'bg-amber-50 text-amber-950 border border-amber-300'
                    : 'bg-emerald-50 text-emerald-950 border border-emerald-300'
                }`}
              >
                <div className="flex items-start gap-1.5">
                  {nearFieldMessage.isError ? (
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 space-y-1.5">
                    <p className="whitespace-pre-line leading-relaxed">{nearFieldMessage.text}</p>

                    {/* 現在地の位置情報を選択中の圃場へ保存・登録するクイックボタン */}
                    {nearFieldMessage.userCoords && fieldName && (
                      <div className="pt-1.5 border-t border-emerald-200/80 flex items-center justify-between flex-wrap gap-1">
                        <span className="text-2xs text-gray-600 font-extrabold">
                          今いる場所を「{fieldName}」の位置として保存:
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleQuickSaveCurrentLocationToField(
                              fieldName,
                              nearFieldMessage.userCoords!
                            )
                          }
                          className="text-2xs font-black px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white flex items-center gap-1 active:scale-95 transition shadow-2xs cursor-pointer"
                        >
                          <MapPin className="w-3.5 h-3.5 text-amber-300" />
                          <span>現在地を「{fieldName}」の位置に登録</span>
                        </button>
                      </div>
                    )}

                    {/* 近い順トップ5のクイック切替チップ */}
                    {sortedFieldsByDist.length > 0 && (
                      <div className="pt-1.5 border-t border-emerald-200/80">
                        <span className="text-2xs font-extrabold text-gray-700 block mb-1">
                          📍 現在地から近い順（タップで即選択）:
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {sortedFieldsByDist.slice(0, 5).map((item, idx) => {
                            const dStr =
                              item.distanceMeters >= 1000
                                ? `${(item.distanceMeters / 1000).toFixed(2)}km`
                                : `${item.distanceMeters}m`;
                            const isSelected = fieldName === item.field.name;
                            return (
                              <button
                                key={item.field.id}
                                type="button"
                                onClick={() => setFieldName(item.field.name)}
                                className={`text-2xs font-extrabold px-2 py-1 rounded-lg border transition flex items-center gap-1 cursor-pointer ${
                                  isSelected
                                    ? 'bg-emerald-700 text-white border-emerald-800 shadow-2xs'
                                    : 'bg-white text-emerald-900 border-emerald-300 hover:bg-emerald-100'
                                }`}
                              >
                                <span>
                                  {idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'} {item.field.name}
                                </span>
                                <span className="opacity-80">({dStr})</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 作業内容 */}
          <div className="sm:col-span-5">
            <label className="block text-xs font-black text-gray-700 mb-1">
              作業内容 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={workType}
              onChange={(e) => setWorkType(e.target.value)}
              placeholder="例: 元肥施肥, 防除, 収穫"
              className="w-full p-2.5 text-sm font-extrabold rounded-xl border border-gray-300 bg-white mb-1"
            />
            {/* Quick Presets */}
            <div className="flex flex-wrap gap-1">
              {WORK_TYPE_PRESETS.map((wt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setWorkType(wt)}
                  className="text-2xs font-bold px-2 py-0.5 rounded bg-white hover:bg-sky-100 border border-gray-300 text-gray-800"
                >
                  {wt}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 気象項目5点セット（自動取得されるまたは手動入力） */}
        <div className="p-3 bg-white rounded-xl border border-sky-200 mb-3">
          <span className="block text-xs font-black text-sky-900 mb-2 flex items-center gap-1">
            <CloudSun className="w-4 h-4 text-sky-600" />
            気象データ（現在地取得または手動入力・最高最低気温対応）:
          </span>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {/* 天気 */}
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-2xs font-bold text-gray-600 mb-1">天気</label>
              <input
                type="text"
                value={weather}
                onChange={(e) => setWeather(e.target.value)}
                placeholder="例: 晴れ ☀️"
                className="w-full p-2 text-xs font-bold rounded-lg border border-gray-300 bg-sky-50/50"
              />
            </div>

            {/* 作業時気温 */}
            <div>
              <label className="block text-2xs font-bold text-gray-600 mb-1 flex items-center gap-0.5">
                <Thermometer className="w-3 h-3 text-amber-500" />
                作業時気温 (℃)
              </label>
              <input
                type="text"
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
                placeholder="24.5"
                className="w-full p-2 text-xs font-bold rounded-lg border border-gray-300 bg-amber-50/40 text-right"
              />
            </div>

            {/* 最高気温 */}
            <div>
              <label className="block text-2xs font-bold text-red-600 mb-1 flex items-center gap-0.5">
                <Thermometer className="w-3 h-3 text-red-600" />
                最高気温 (℃)
              </label>
              <input
                type="text"
                value={maxTemp}
                onChange={(e) => setMaxTemp(e.target.value)}
                placeholder="28.0"
                className="w-full p-2 text-xs font-black rounded-lg border border-red-200 bg-red-50/50 text-red-900 text-right"
              />
            </div>

            {/* 最低気温 */}
            <div>
              <label className="block text-2xs font-bold text-sky-700 mb-1 flex items-center gap-0.5">
                <Thermometer className="w-3 h-3 text-sky-600" />
                最低気温 (℃)
              </label>
              <input
                type="text"
                value={minTemp}
                onChange={(e) => setMinTemp(e.target.value)}
                placeholder="18.5"
                className="w-full p-2 text-xs font-black rounded-lg border border-sky-200 bg-sky-50/50 text-sky-900 text-right"
              />
            </div>

            {/* 湿度 */}
            <div>
              <label className="block text-2xs font-bold text-gray-600 mb-1 flex items-center gap-0.5">
                <Droplets className="w-3 h-3 text-blue-500" />
                湿度 (%)
              </label>
              <input
                type="text"
                value={humidity}
                onChange={(e) => setHumidity(e.target.value)}
                placeholder="60"
                className="w-full p-2 text-xs font-bold rounded-lg border border-gray-300 bg-blue-50/40 text-right"
              />
            </div>
          </div>
        </div>

        {/* 使用資材・量 & メモ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-black text-gray-700">
                使用資材・投入量
              </label>
              {agriMaterials.length > 0 && (
                <span className="text-2xs font-extrabold text-purple-700 flex items-center gap-1">
                  <Package className="w-3 h-3" />
                  登録資材から選択可
                </span>
              )}
            </div>
            <input
              type="text"
              value={materials}
              onChange={(e) => setMaterials(e.target.value)}
              placeholder="例: 高度化成14-14-14 60kg, トレボン乳剤 1000倍 200L"
              className="w-full p-2.5 text-sm font-bold rounded-xl border border-gray-300 bg-white mb-1.5"
            />

            {/* 登録済み資材ワンタップ挿入チップ */}
            {agriMaterials.length > 0 && (
              <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto p-1 bg-purple-50/50 rounded-xl border border-purple-100">
                {agriMaterials.slice(0, 10).map((mat) => (
                  <button
                    key={mat.id}
                    type="button"
                    onClick={() => {
                      const itemText = `${mat.name}${
                        mat.standardDose ? ` (${mat.standardDose})` : ''
                      }`;
                      setMaterials((prev) =>
                        prev ? `${prev}, ${itemText}` : itemText
                      );
                    }}
                    className="text-2xs font-bold px-2 py-0.5 rounded-lg bg-white hover:bg-purple-100 border border-purple-200 text-purple-900 shadow-2xs transition flex items-center gap-1"
                    title={`${mat.category} - ${mat.notes || ''}`}
                  >
                    <span>＋ {mat.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-black text-gray-700 mb-1">
              備考・生育メモ
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="例: 草丈20cm、病害虫なし。順調に生育中。"
              className="w-full p-2.5 text-sm font-bold rounded-xl border border-gray-300 bg-white"
            />
          </div>
        </div>

        {/* 写真アップロード・カメラ撮影セクション */}
        <div className="p-3 bg-white rounded-xl border border-sky-200 mb-4">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-black text-sky-900 flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-emerald-600" />
              <span>現場写真・病害虫・生育状況画像の添付</span>
            </label>
            <span className="text-2xs font-bold text-gray-500">
              ※高画質写真は自動軽量化圧縮されます
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 mb-3">
            {/* アルバム・ファイルから選択 */}
            <label className="cursor-pointer bg-sky-100 hover:bg-sky-200 text-sky-900 border border-sky-300 px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 active:scale-95 transition">
              <ImageIcon className="w-4 h-4 text-sky-700" />
              <span>写真・ライブラリから選択</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>

            {/* スマホカメラ撮影 */}
            <label className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 active:scale-95 transition shadow-sm">
              <Camera className="w-4 h-4" />
              <span>カメラで撮影</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>

            {isCompressingImage && (
              <span className="text-xs text-emerald-700 font-bold animate-pulse">
                📸 画像を軽量圧縮中...
              </span>
            )}
          </div>

          {/* 画像プレビューリスト */}
          {images.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
              {images.map((imgUrl, idx) => (
                <div
                  key={idx}
                  className="relative group w-20 h-20 rounded-xl overflow-hidden border-2 border-emerald-300 bg-gray-100 shadow-sm shrink-0"
                >
                  <img
                    src={imgUrl}
                    alt={`添付写真 ${idx + 1}`}
                    className="w-full h-full object-cover cursor-pointer hover:opacity-90 transition"
                    onClick={() => setPreviewImage(imgUrl)}
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(idx)}
                    className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-0.5 shadow hover:bg-red-700 transition"
                    title="写真を削除"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          className={`w-full py-3 px-4 rounded-xl font-black text-base shadow-md active:scale-98 transition flex items-center justify-center gap-2 ${
            editingId
              ? 'bg-amber-500 hover:bg-amber-600 text-slate-950'
              : isHighContrast
              ? 'bg-yellow-400 text-black hover:bg-yellow-300'
              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
          }`}
        >
          <Plus className="w-5 h-5 stroke-[3]" />
          <span>{editingId ? '作業記録を更新' : '農作業記録を保存する'}</span>
        </button>
      </form>

      {/* 作業記録一覧 ＆ 簡易検索 */}
      <div className="mt-8">
        <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
          <h3 className="text-base font-black flex items-center gap-2">
            <span>作業記録・日誌履歴</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-sky-600 text-white">
              {logs.length} 件
            </span>
          </h3>

          {/* 簡易検索窓 */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="圃場・作業・メモで検索..."
              className="w-full pl-9 pr-3 py-1.5 text-xs font-bold rounded-xl border border-gray-300 bg-white focus:outline-none focus:border-sky-500"
            />
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="text-center py-10 px-4 rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50/50">
            <ClipboardList className="w-10 h-10 mx-auto text-gray-400 mb-2" />
            <p className="text-base font-bold text-gray-600">
              {searchTerm ? '該当する作業記録が見つかりませんでした。' : '作業記録がまだ登録されていません'}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              上のフォームから作業日誌を記録してください。天気データや写真も同時に記録されます。
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredLogs.map((log) => (
              <div
                key={log.id}
                className={`p-4 rounded-2xl border-2 shadow-2xs transition-all ${
                  editingId === log.id
                    ? 'border-amber-400 bg-amber-50/80 ring-2 ring-amber-300'
                    : isHighContrast
                    ? 'bg-gray-900 border-yellow-400 text-white'
                    : 'bg-white border-gray-200 hover:border-sky-300'
                }`}
              >
                <div className="flex flex-wrap justify-between items-start gap-2 mb-2 pb-2 border-b border-gray-100">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black px-2.5 py-0.5 rounded-lg bg-sky-100 text-sky-900">
                      {log.date}
                    </span>
                    {log.fieldName ? (
                      <span className="text-base font-black text-gray-900">{log.fieldName}</span>
                    ) : (
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-gray-100 text-gray-600 border border-gray-300 italic">
                        🌐 指定なし (全体作業)
                      </span>
                    )}
                    <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300">
                      {log.workType}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleEdit(log)}
                      title="編集"
                      className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDuplicate(log)}
                      title="複製"
                      className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    {deletingLogId === log.id ? (
                      <div className="flex items-center gap-1 bg-red-50 p-1 rounded-xl border border-red-200 animate-fadeIn">
                        <span className="text-2xs font-bold text-red-700">削除？</span>
                        <button
                          type="button"
                          onClick={() => handleDelete(log.id)}
                          className="px-2 py-0.5 bg-red-600 hover:bg-red-700 text-white font-black text-2xs rounded transition"
                        >
                          確定
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingLogId(null)}
                          className="px-2 py-0.5 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold text-2xs rounded transition"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setDeletingLogId(log.id)}
                        title="削除"
                        className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Weather & Temperature Badges */}
                {(log.weather || log.temperature || log.maxTemp || log.minTemp || log.humidity) && (
                  <div className="flex flex-wrap items-center gap-2 mb-2 text-xs font-extrabold text-sky-950">
                    <span className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 flex items-center gap-1">
                      <CloudSun className="w-3.5 h-3.5 text-sky-600" />
                      {log.weather || '天気未記録'}
                    </span>
                    {log.temperature && (
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 flex items-center gap-1">
                        <Thermometer className="w-3.5 h-3.5 text-amber-500" />
                        作業時 {log.temperature}℃
                      </span>
                    )}
                    {log.maxTemp && (
                      <span className="px-2 py-0.5 rounded bg-red-50 text-red-900 border border-red-200 flex items-center gap-1">
                        <Thermometer className="w-3.5 h-3.5 text-red-600" />
                        最高 {log.maxTemp}℃
                      </span>
                    )}
                    {log.minTemp && (
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-900 border border-blue-200 flex items-center gap-1">
                        <Thermometer className="w-3.5 h-3.5 text-blue-600" />
                        最低 {log.minTemp}℃
                      </span>
                    )}
                    {log.humidity && (
                      <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-900 border border-sky-200 flex items-center gap-1">
                        <Droplets className="w-3.5 h-3.5 text-blue-500" />
                        湿度 {log.humidity}%
                      </span>
                    )}
                  </div>
                )}

                {/* Materials & Notes */}
                <div className="text-xs space-y-1 mb-2">
                  {log.materials && (
                    <div className="text-gray-800 font-bold">
                      <span className="text-gray-500">使用資材: </span>
                      {log.materials}
                    </div>
                  )}
                  {log.notes && (
                    <div className="text-gray-600 font-medium bg-gray-50 p-2 rounded-lg border border-gray-100">
                      <span className="font-bold text-gray-500">メモ: </span>
                      {log.notes}
                    </div>
                  )}
                </div>

                {/* Attached Images */}
                {log.images && log.images.length > 0 && (
                  <div className="pt-2 border-t border-gray-100">
                    <span className="text-2xs font-extrabold text-gray-500 mb-1 flex items-center gap-1">
                      <Camera className="w-3 h-3 text-emerald-600" />
                      添付写真 ({log.images.length}枚) - タップで拡大:
                    </span>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {log.images.map((img, i) => (
                        <div
                          key={i}
                          onClick={() => setPreviewImage(img)}
                          className="relative group w-16 h-16 rounded-lg overflow-hidden border border-gray-300 cursor-pointer shadow-2xs hover:border-emerald-500 transition"
                        >
                          <img
                            src={img}
                            alt={`現場写真 ${i + 1}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition"
                          />
                          <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                            <Maximize2 className="w-4 h-4 text-white" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 写真拡大表示モーダル (ライトボックス) */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] bg-black rounded-2xl overflow-hidden shadow-2xl border border-gray-700"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute top-3 right-3 z-10 bg-black/60 hover:bg-black text-white p-2 rounded-full backdrop-blur-xs transition"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={previewImage}
              alt="現場写真 拡大"
              className="max-w-full max-h-[85vh] object-contain mx-auto"
            />
          </div>
        </div>
      )}
    </section>
  );
};
