import React, { useState } from 'react';
import { Fertilizer, Field, WorkLog } from '../types';
import { generateSingleHtmlCode } from '../utils/singleHtmlExport';
import { X, Copy, Download, Check, FileCode, Code } from 'lucide-react';

interface SingleHtmlModalProps {
  fertilizers: Fertilizer[];
  fields: Field[];
  logs: WorkLog[];
  isOpen: boolean;
  onClose: () => void;
}

export const SingleHtmlModal: React.FC<SingleHtmlModalProps> = ({
  fertilizers,
  fields,
  logs,
  isOpen,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const code = generateSingleHtmlCode(fertilizers, fields, logs);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadHtml = () => {
    const blob = new Blob([code], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '農作業記録＆施肥設計一体型システム_単一ファイル.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-xs">
      <div className="bg-white text-gray-900 rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border-4 border-emerald-600 animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="bg-emerald-800 text-white px-5 py-4 flex items-center justify-between border-b border-emerald-700">
          <div className="flex items-center gap-2">
            <FileCode className="w-6 h-6 text-amber-400" />
            <div>
              <h3 className="text-lg font-black leading-tight">
                単一HTMLファイル (1 File Export)
              </h3>
              <p className="text-xs text-emerald-100">
                天気自動取得 ＆ 農作業記録 ＆ 施肥設計 スタンドアロンオフラインHTMLコード
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-emerald-700 text-white transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
          <div className="p-3 bg-amber-50 border border-amber-300 text-amber-900 rounded-xl text-xs sm:text-sm font-bold flex items-start gap-2">
            <span className="text-lg">💡</span>
            <div>
              <p>1つのHTMLファイルにまとめた完全スタンドアロン型ソースコードです。</p>
              <p className="text-xs opacity-90 mt-0.5">
                「.htmlファイルをダウンロード」を押してスマホやPCのローカルに保存すれば、インターネット・サーバー不要でいつでも現場で起動・利用できます。
              </p>
            </div>
          </div>

          <div className="relative">
            <div className="flex justify-between items-center bg-slate-900 text-slate-300 px-4 py-2 rounded-t-xl text-xs font-mono">
              <span className="flex items-center gap-1">
                <Code className="w-4 h-4 text-emerald-400" />
                agri_worklog_and_fertilizer_system.html
              </span>
              <span className="text-2xs text-slate-400">
                Tailwind CSS CDN + Open-Meteo & Geolocation API
              </span>
            </div>
            <pre className="p-4 bg-slate-950 text-emerald-300 rounded-b-xl text-xs font-mono overflow-x-auto max-h-80 border-2 border-slate-800">
              <code>{code}</code>
            </pre>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-gray-100 px-5 py-4 flex flex-wrap items-center justify-between gap-3 border-t">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-bold text-gray-600 hover:text-gray-900"
          >
            閉じる
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-extrabold px-4 py-2.5 rounded-xl text-sm shadow flex items-center gap-1.5 active:scale-95 transition"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'コピー完了' : 'コードを全コピー'}</span>
            </button>

            <button
              onClick={handleDownloadHtml}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-5 py-2.5 rounded-xl text-sm shadow-lg flex items-center gap-2 active:scale-95 transition"
            >
              <Download className="w-4 h-4" />
              <span>.htmlファイルをダウンロード</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
