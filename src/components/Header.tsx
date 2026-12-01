import React from 'react';
import { Leaf, Download, FileCode, Sun, SunMoon, RefreshCw, Cloud } from 'lucide-react';
import { Fertilizer, Field, WorkLog } from '../types';
import { exportToCSV, exportWorkLogsToCSV } from '../utils/calculator';

interface HeaderProps {
  fertilizers: Fertilizer[];
  fields: Field[];
  logs: WorkLog[];
  isHighContrast: boolean;
  setIsHighContrast: (val: boolean) => void;
  onOpenSingleHtmlModal: () => void;
  onResetAll: () => void;
  syncStatusText?: string;
  onForceSync?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  fertilizers,
  fields,
  logs,
  isHighContrast,
  setIsHighContrast,
  onOpenSingleHtmlModal,
  onResetAll,
  syncStatusText = 'リアルタイム自動同期中',
  onForceSync,
}) => {
  return (
    <header
      className={`sticky top-0 z-40 transition-colors shadow-lg ${
        isHighContrast
          ? 'bg-black text-yellow-300 border-b-4 border-yellow-400'
          : 'bg-emerald-800 text-white border-b-4 border-emerald-600'
      }`}
    >
      <div className="max-w-5xl mx-auto px-4 py-3 sm:py-4 flex flex-wrap items-center justify-between gap-3">
        {/* Title */}
        <div className="flex items-center gap-3">
          <div
            className={`p-2 rounded-xl font-bold ${
              isHighContrast ? 'bg-yellow-400 text-black' : 'bg-emerald-700 text-emerald-100'
            }`}
          >
            <Leaf className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-2xl font-black tracking-tight leading-tight">
                農作業記録 ＆ 施肥設計一体型システム
              </h1>
              <button
                type="button"
                onClick={onForceSync}
                title="クリックで手動全データ同期を実行"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-2xs font-extrabold bg-emerald-950/60 hover:bg-emerald-900 text-emerald-100 border border-emerald-400/50 shadow-2xs transition active:scale-95"
              >
                <Cloud className="w-3.5 h-3.5 text-emerald-300 animate-pulse" />
                <span>スマホ ⇄ PC ({syncStatusText})</span>
                <RefreshCw className="w-3 h-3 text-emerald-300 ml-0.5" />
              </button>
            </div>
            <p className="text-xs sm:text-sm font-medium opacity-90">
              現在地天気自動取得 ＆ 複数肥料併用・圃場別20kg袋数計算
            </p>
          </div>
        </div>

        {/* Control Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Outdoor High Contrast Toggle */}
          <button
            onClick={() => setIsHighContrast(!isHighContrast)}
            type="button"
            className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 shadow active:scale-95 transition ${
              isHighContrast
                ? 'bg-yellow-400 text-black hover:bg-yellow-300'
                : 'bg-emerald-700 hover:bg-emerald-600 text-white'
            }`}
            title="屋外での日差し対策（高コントラスト表示）"
          >
            {isHighContrast ? <SunMoon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            <span>{isHighContrast ? '標準' : '屋外高輝度'}</span>
          </button>

          {/* CSV Export Button (作業記録 & 施肥設計) */}
          <button
            onClick={() => {
              if (logs.length > 0) {
                exportWorkLogsToCSV(logs);
              } else {
                exportToCSV(fields, fertilizers);
              }
            }}
            type="button"
            className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-black px-3 py-2 rounded-xl text-xs sm:text-sm shadow flex items-center gap-1.5 active:scale-95 transition"
            title="記録・計算データをCSV形式でダウンロード"
          >
            <Download className="w-4 h-4" />
            <span>CSV出力</span>
          </button>

          {/* Single HTML Export Code Modal Button */}
          <button
            onClick={onOpenSingleHtmlModal}
            type="button"
            className="bg-sky-600 hover:bg-sky-700 text-white font-extrabold px-3 py-2 rounded-xl text-xs sm:text-sm shadow flex items-center gap-1.5 active:scale-95 transition"
            title="単一HTMLファイルのダウンロード・コード表示"
          >
            <FileCode className="w-4 h-4" />
            <span>単一HTML</span>
          </button>

          {/* Reset All */}
          <button
            onClick={onResetAll}
            type="button"
            className="p-2 rounded-xl bg-red-600/30 hover:bg-red-600/50 text-white text-xs font-bold transition"
            title="全データをリセット"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
