import { Fertilizer, Field, WorkLog } from '../types';

/**
 * 完全に単一なHTMLファイル（Tailwind CDN + バニラJavaScript & HTML/CSS）
 * ・現在地の天気・気温・湿度自動取得（Open-Meteo API & Geolocation API）
 * ・農作業記録・日誌機能 ＆ 現場写真添付 ＆ CSV出力
 * ・複数肥料の施肥設計・反当り成分＆圃場別20kg袋数計算
 * 屋外スマホでも動作する完全オフライン・スタンドアロン対応シングルファイルHTMLコードを生成する関数。
 */
export function generateSingleHtmlCode(
  fertilizersInput: Fertilizer[] | Fertilizer,
  fields: Field[],
  logs: WorkLog[] = []
): string {
  const fertList = Array.isArray(fertilizersInput) ? fertilizersInput : [fertilizersInput];
  const initialFertilizersJson = JSON.stringify(fertList);
  const initialFieldsJson = JSON.stringify(fields);
  const initialLogsJson = JSON.stringify(logs);

  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>農作業記録 ＆ 施肥設計一体型システム</title>
  <!-- Tailwind CSS CDN -->
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      touch-action: manipulation;
    }
    input[type="number"], input[type="text"], select {
      font-size: 1rem;
    }
  </style>
</head>
<body class="bg-gray-100 text-gray-900 min-h-screen pb-32">

  <!-- ヘッダー -->
  <header class="bg-emerald-800 text-white p-4 shadow-lg sticky top-0 z-50">
    <div class="max-w-4xl mx-auto flex flex-wrap justify-between items-center gap-2">
      <div>
        <h1 class="text-lg md:text-2xl font-black flex items-center gap-2">
          <span>🌱</span> 農作業記録 ＆ 施肥設計一体型システム
        </h1>
        <p class="text-xs text-emerald-100 mt-0.5">現在地天気自動取得 ＆ 現場写真添付 ＆ 複数肥料・圃場計算</p>
      </div>
      <div class="flex gap-2">
        <button onclick="exportAllCSV()" class="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-2 px-3 rounded-lg text-xs sm:text-sm shadow flex items-center gap-1 active:scale-95 transition">
          📥 作業記録CSV出力
        </button>
      </div>
    </div>
  </header>

  <!-- メインナビゲーションタブ -->
  <div class="bg-emerald-900 text-white shadow-inner border-b border-emerald-700">
    <div class="max-w-4xl mx-auto flex">
      <button id="tabBtnLog" onclick="switchTab('log')" class="flex-1 py-3 px-4 font-black text-sm sm:text-base border-b-4 border-amber-400 bg-emerald-800 flex items-center justify-center gap-2">
        <span>📝 1. 農作業記録 ＆ 天気取得</span>
      </button>
      <button id="tabBtnFert" onclick="switchTab('fert')" class="flex-1 py-3 px-4 font-black text-sm sm:text-base border-b-4 border-transparent hover:bg-emerald-800/50 flex items-center justify-center gap-2 text-emerald-200">
        <span>🧪 2. 施肥設計・圃場計算</span>
      </button>
    </div>
  </div>

  <main class="max-w-4xl mx-auto p-3 sm:p-5 space-y-6">

    <!-- ==================== タブ 1: 農作業記録 ==================== -->
    <div id="tabLogSection" class="space-y-6">

      <!-- 天気自動取得カード -->
      <section class="bg-gradient-to-r from-sky-50 to-blue-50 border-2 border-sky-300 rounded-2xl p-4 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span class="text-xs font-black text-sky-900 flex items-center gap-1">
              ✨ スマホの現在地から天気・気温・湿度を自動取得 (Open-Meteo API)
            </span>
            <p class="text-xs text-gray-600 mt-0.5">GPS位置情報から現在の気象データを入力欄へ自動挿入します。</p>
          </div>
          <button id="btnFetchWeather" onclick="fetchWeather()" class="w-full sm:w-auto bg-sky-600 hover:bg-sky-700 text-white font-black py-3 px-5 rounded-xl shadow-md active:scale-95 transition text-sm flex items-center justify-center gap-1">
            <span>📍 現在地の天気を自動取得</span>
          </button>
        </div>
        <div id="weatherMsg" class="mt-2 text-xs font-bold hidden"></div>
      </section>

      <!-- 作業記録登録フォーム -->
      <section class="bg-white rounded-2xl shadow-md p-4 sm:p-6 border-2 border-sky-200">
        <h2 class="text-lg font-bold text-sky-900 mb-4 border-b pb-2 flex items-center gap-2">
          <span>📋</span> 作業記録の入力
        </h2>

        <form onsubmit="addWorkLog(event)" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div class="sm:col-span-3">
              <label class="block text-xs font-bold text-gray-700 mb-1">作業日付 *</label>
              <input type="date" id="logDate" required class="w-full p-2.5 border rounded-xl font-bold bg-gray-50">
            </div>
            <div class="sm:col-span-4">
              <label class="block text-xs font-bold text-gray-700 mb-1">対象圃場名 (プルダウン選択 / 無選択OK)</label>
              <select id="logFieldSelect" onchange="document.getElementById('logField').value = this.value === '__custom__' ? '' : this.value" class="w-full p-2.5 border rounded-xl font-bold bg-white text-sm mb-1">
                <option value="">🌐 指定なし (全体作業)</option>
                ${fields.map(f => `<option value="${f.name}">🌾 ${f.name} (${f.areaValue} ${f.unit === 'tan' ? '反' : f.unit === 'ha' ? 'ha' : '㎡'})</option>`).join('')}
                <option value="__custom__">✏️ 直接入力 / 補足追記</option>
              </select>
              <input type="text" id="logField" placeholder="確認・直接入力（空欄のままで指定なし保存）" class="w-full p-2 text-xs font-bold border rounded-lg bg-gray-50">
            </div>
            <div class="sm:col-span-5">
              <label class="block text-xs font-bold text-gray-700 mb-1">作業内容 *</label>
              <input type="text" id="logWorkType" required placeholder="例: 施肥, 防除, 耕起, 収穫" class="w-full p-2.5 border rounded-xl font-bold bg-white">
            </div>
          </div>

          <!-- 気象5項目 -->
          <div class="p-3 bg-sky-50/80 rounded-xl border border-sky-200">
            <span class="block text-xs font-bold text-sky-900 mb-2">⛅ 気象データ (自動入力または手動入力):</span>
            <div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <div class="col-span-2 sm:col-span-1">
                <label class="block text-2xs font-bold text-gray-600">天気</label>
                <input type="text" id="logWeather" placeholder="晴れ ☀️" class="w-full p-2 text-xs font-bold border rounded bg-white">
              </div>
              <div>
                <label class="block text-2xs font-bold text-amber-700">作業時気温(℃)</label>
                <input type="text" id="logTemp" placeholder="24.5" class="w-full p-2 text-xs font-bold border rounded bg-amber-50/50 text-right">
              </div>
              <div>
                <label class="block text-2xs font-bold text-red-700">最高気温(℃)</label>
                <input type="text" id="logMaxTemp" placeholder="28.0" class="w-full p-2 text-xs font-bold border rounded bg-red-50/50 text-right">
              </div>
              <div>
                <label class="block text-2xs font-bold text-sky-700">最低気温(℃)</label>
                <input type="text" id="logMinTemp" placeholder="18.5" class="w-full p-2 text-xs font-bold border rounded bg-sky-50/50 text-right">
              </div>
              <div>
                <label class="block text-2xs font-bold text-blue-700">湿度 (%)</label>
                <input type="text" id="logHumidity" placeholder="60" class="w-full p-2 text-xs font-bold border rounded bg-blue-50/50 text-right">
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-gray-700 mb-1">使用資材・量</label>
              <input type="text" id="logMaterials" placeholder="例: 化成14-14-14 40kg" class="w-full p-2.5 border rounded-xl font-bold">
            </div>
            <div>
              <label class="block text-xs font-bold text-gray-700 mb-1">メモ</label>
              <input type="text" id="logNotes" placeholder="生育状況や特記事項" class="w-full p-2.5 border rounded-xl font-bold">
            </div>
          </div>

          <!-- 写真添付/カメラ撮影 -->
          <div class="p-3 bg-sky-50/50 rounded-xl border border-sky-200 space-y-2">
            <div class="flex items-center justify-between">
              <label class="text-xs font-bold text-sky-900 flex items-center gap-1">
                📸 現場写真・病害虫画像の添付 (カメラ撮影対応)
              </label>
              <span id="imgStatus" class="text-2xs font-bold text-emerald-700"></span>
            </div>

            <div class="flex flex-wrap gap-2">
              <label class="cursor-pointer bg-sky-100 hover:bg-sky-200 text-sky-900 border border-sky-300 px-3 py-2 rounded-xl text-xs font-bold">
                📷 アルバムから選択
                <input type="file" id="logPhotoInput" accept="image/*" multiple onchange="handleImageFileSelect(event)" class="hidden">
              </label>
              <label class="cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 rounded-xl text-xs font-bold">
                📸 カメラ起動撮影
                <input type="file" id="logCameraInput" accept="image/*" capture="environment" onchange="handleImageFileSelect(event)" class="hidden">
              </label>
            </div>

            <!-- プレビュー枠 -->
            <div id="imagePreviewContainer" class="flex flex-wrap gap-2 pt-2 border-t border-sky-200/50 hidden"></div>
          </div>

          <button type="submit" class="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3 rounded-xl shadow-md active:scale-95 transition text-base">
            作業記録を保存
          </button>
        </form>
      </section>

      <!-- 作業記録一覧 -->
      <section class="bg-white rounded-2xl shadow-md p-4 sm:p-6 border-2 border-sky-200">
        <div class="flex justify-between items-center mb-4">
          <h3 class="font-bold text-gray-800 text-base">作業記録履歴 (<span id="logCount">0</span>件)</h3>
          <button onclick="exportAllCSV()" class="text-xs bg-amber-500 text-slate-950 font-bold px-3 py-1.5 rounded-lg">CSV出力</button>
        </div>
        <div id="logListContainer" class="space-y-3"></div>
      </section>

    </div>


    <!-- ==================== タブ 2: 施肥設計 ==================== -->
    <div id="tabFertSection" class="space-y-6 hidden">

      <!-- 1. 複数肥料の登録 -->
      <section class="bg-white rounded-2xl shadow-md p-4 sm:p-6 border-2 border-emerald-200">
        <div class="flex items-center justify-between mb-4 border-b pb-3">
          <h2 class="text-lg font-bold text-emerald-900">複数肥料の登録 ＆ 反当り(10a)併用計算</h2>
          <button onclick="addNewFertilizer()" class="bg-emerald-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg">+ 肥料追加</button>
        </div>

        <div id="fertListContainer" class="space-y-4 mb-6"></div>

        <!-- 10a合算 -->
        <div class="bg-slate-900 text-white rounded-xl p-4 shadow-inner">
          <span class="text-xs font-bold text-amber-400 block mb-2">⚡ 【全肥料合算】反当り(10a) 総投入成分量</span>
          <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
            <div class="bg-slate-800 p-2 rounded border border-emerald-500/40">
              <span class="text-2xs text-emerald-300 block font-bold">N 窒素</span>
              <span id="totN" class="text-xl font-black text-emerald-300">0.0</span> <span class="text-2xs">kg</span>
            </div>
            <div class="bg-slate-800 p-2 rounded border border-red-500/40">
              <span class="text-2xs text-red-300 block font-bold">P リン酸</span>
              <span id="totP" class="text-xl font-black text-red-300">0.0</span> <span class="text-2xs">kg</span>
            </div>
            <div class="bg-slate-800 p-2 rounded border border-amber-500/40">
              <span class="text-2xs text-amber-300 block font-bold">K カリ</span>
              <span id="totK" class="text-xl font-black text-amber-300">0.0</span> <span class="text-2xs">kg</span>
            </div>
            <div class="bg-slate-800 p-2 rounded border border-indigo-500/40">
              <span class="text-2xs text-indigo-300 block font-bold">Mg 苦土</span>
              <span id="totMg" class="text-xl font-black text-indigo-200">0.0</span> <span class="text-2xs">kg</span>
            </div>
            <div class="bg-slate-800 p-2 rounded border border-purple-500/40 col-span-2 sm:col-span-1">
              <span class="text-2xs text-purple-300 block font-bold">Ca 石灰</span>
              <span id="totCa" class="text-xl font-black text-purple-200">0.0</span> <span class="text-2xs">kg</span>
            </div>
          </div>
        </div>
      </section>

      <!-- 2. 圃場登録 ＆ 必要量計算 -->
      <section class="bg-white rounded-2xl shadow-md p-4 sm:p-6 border-2 border-emerald-200">
        <h2 class="text-lg font-bold text-emerald-900 mb-4 border-b pb-2">圃場登録 ＆ 必要量・20kg袋数計算</h2>

        <form onsubmit="addField(event)" class="bg-emerald-50 p-4 rounded-xl border border-emerald-200 mb-6">
          <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div class="sm:col-span-5">
              <label class="block text-xs font-bold text-gray-700 mb-1">圃場名 *</label>
              <input type="text" id="fieldName" required class="w-full p-2 border rounded font-bold bg-white" placeholder="東田1号区">
            </div>
            <div class="sm:col-span-4 flex gap-1">
              <div class="w-2/3">
                <label class="block text-xs font-bold text-gray-700 mb-1">面積</label>
                <input type="number" id="fieldArea" step="0.01" required class="w-full p-2 border rounded font-bold bg-white text-right" placeholder="3.0">
              </div>
              <div class="w-1/3">
                <label class="block text-xs font-bold text-gray-700 mb-1">単位</label>
                <select id="fieldUnit" class="w-full p-2 border rounded font-bold bg-white text-xs">
                  <option value="tan">反 (10a)</option>
                  <option value="ha">ha</option>
                  <option value="sqm">㎡</option>
                  <option value="a">a</option>
                </select>
              </div>
            </div>
            <div class="sm:col-span-3">
              <button type="submit" class="w-full bg-emerald-600 text-white font-bold py-2.5 rounded shadow">➕ 圃場追加</button>
            </div>
          </div>
        </form>

        <div id="fieldListContainer" class="space-y-3"></div>
      </section>

    </div>

  </main>

  <!-- 拡大画像ライトボックスモーダル -->
  <div id="imageLightboxModal" class="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50 hidden" onclick="closeLightbox()">
    <div class="relative max-w-3xl max-h-[90vh] bg-black rounded-2xl overflow-hidden shadow-2xl" onclick="event.stopPropagation()">
      <button onclick="closeLightbox()" class="absolute top-2 right-2 bg-black/70 text-white rounded-full p-2 font-bold hover:bg-black">✕</button>
      <img id="lightboxImg" src="" alt="拡大画像" class="max-w-full max-h-[85vh] object-contain mx-auto">
    </div>
  </div>

  <!-- 施肥計算用 フッターサマリー -->
  <footer id="fertFooter" class="fixed bottom-0 left-0 right-0 bg-slate-900 text-white border-t-4 border-amber-500 shadow-2xl p-3 z-40 hidden">
    <div class="max-w-4xl mx-auto flex items-center justify-between gap-2 text-center">
      <div>
        <span class="text-2xs text-slate-400 block font-bold">総面積</span>
        <span id="sumArea" class="text-lg font-black text-amber-400">0.0</span> <span class="text-2xs">反</span>
      </div>
      <div>
        <span class="text-2xs text-slate-400 block font-bold">全肥料 総必要量</span>
        <span id="sumKg" class="text-lg font-black text-emerald-400">0.0</span> <span class="text-2xs">kg</span>
      </div>
      <div>
        <span class="text-2xs text-slate-400 block font-bold">全肥料 総袋数</span>
        <span id="sumBags" class="text-xl font-black text-white bg-amber-600 px-2 rounded">0</span> <span class="text-2xs">袋</span>
      </div>
      <button onclick="exportFertCSV()" class="bg-amber-500 text-slate-950 font-black px-3 py-1.5 rounded text-xs">施肥CSV</button>
    </div>
  </footer>


  <script>
    // State
    let fertilizers = ${initialFertilizersJson};
    let fields = ${initialFieldsJson};
    let logs = ${initialLogsJson};
    let currentTempImages = [];

    window.addEventListener('DOMContentLoaded', () => {
      // 本日の日付セット
      document.getElementById('logDate').value = new Date().toISOString().split('T')[0];
      loadStorage();
      renderFertilizers();
      renderFields();
      renderLogs();
    });

    function switchTab(tab) {
      const btnLog = document.getElementById('tabBtnLog');
      const btnFert = document.getElementById('tabBtnFert');
      const secLog = document.getElementById('tabLogSection');
      const secFert = document.getElementById('tabFertSection');
      const footer = document.getElementById('fertFooter');

      if (tab === 'log') {
        secLog.classList.remove('hidden');
        secFert.classList.add('hidden');
        footer.classList.add('hidden');
        btnLog.className = 'flex-1 py-3 px-4 font-black text-sm sm:text-base border-b-4 border-amber-400 bg-emerald-800 text-white';
        btnFert.className = 'flex-1 py-3 px-4 font-black text-sm sm:text-base border-b-4 border-transparent text-emerald-200 hover:bg-emerald-800/50';
      } else {
        secLog.classList.add('hidden');
        secFert.classList.remove('hidden');
        footer.classList.remove('hidden');
        btnFert.className = 'flex-1 py-3 px-4 font-black text-sm sm:text-base border-b-4 border-amber-400 bg-emerald-800 text-white';
        btnLog.className = 'flex-1 py-3 px-4 font-black text-sm sm:text-base border-b-4 border-transparent text-emerald-200 hover:bg-emerald-800/50';
      }
    }

    function loadStorage() {
      try {
        const sFerts = localStorage.getItem('agri_ferts_v3');
        if (sFerts) fertilizers = JSON.parse(sFerts);
        const sFields = localStorage.getItem('agri_fields_v2');
        if (sFields) fields = JSON.parse(sFields);
        const sLogs = localStorage.getItem('agri_logs_v1');
        if (sLogs) logs = JSON.parse(sLogs);
      } catch (e) { console.error(e); }
    }

    function saveStorage() {
      try {
        localStorage.setItem('agri_ferts_v3', JSON.stringify(fertilizers));
        localStorage.setItem('agri_fields_v2', JSON.stringify(fields));
        localStorage.setItem('agri_logs_v1', JSON.stringify(logs));
      } catch (e) { console.error(e); }
    }

    // 画像ファイル選択・自動リサイズ圧縮処理
    async function handleImageFileSelect(event) {
      const files = event.target.files;
      if (!files || files.length === 0) return;

      const statusEl = document.getElementById('imgStatus');
      statusEl.innerText = '📸 画像を圧縮中...';

      for (let i = 0; i < files.length; i++) {
        try {
          const compressed = await compressImageFile(files[i]);
          currentTempImages.push(compressed);
        } catch (e) {
          console.error(e);
        }
      }

      statusEl.innerText = '';
      renderImagePreview();
      event.target.value = '';
    }

    function compressImageFile(file, maxWidth = 800, maxHeight = 800, quality = 0.75) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            let width = img.width;
            let height = img.height;
            if (width > maxWidth || height > maxHeight) {
              if (width / height > maxWidth / maxHeight) {
                height = Math.round((height * maxWidth) / width);
                width = maxWidth;
              } else {
                width = Math.round((width * maxHeight) / height);
                height = maxHeight;
              }
            }
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', quality));
          };
          img.src = e.target.result;
        };
        reader.readAsDataURL(file);
      });
    }

    function renderImagePreview() {
      const container = document.getElementById('imagePreviewContainer');
      if (currentTempImages.length === 0) {
        container.classList.add('hidden');
        container.innerHTML = '';
        return;
      }

      container.classList.remove('hidden');
      container.innerHTML = currentTempImages.map((img, idx) => \`
        <div class="relative w-16 h-16 rounded-lg overflow-hidden border-2 border-emerald-400">
          <img src="\${img}" class="w-full h-full object-cover">
          <button type="button" onclick="removeTempImage(\${idx})" class="absolute top-0 right-0 bg-red-600 text-white w-4 h-4 rounded-full text-2xs flex items-center justify-center font-bold">✕</button>
        </div>
      \`).join('');
    }

    function removeTempImage(index) {
      currentTempImages.splice(index, 1);
      renderImagePreview();
    }

    function openLightbox(imgUrl) {
      document.getElementById('lightboxImg').src = imgUrl;
      document.getElementById('imageLightboxModal').classList.remove('hidden');
    }

    function closeLightbox() {
      document.getElementById('imageLightboxModal').classList.add('hidden');
    }

    // Open-Meteo 天気自動取得
    function fetchWeather() {
      const btn = document.getElementById('btnFetchWeather');
      const msg = document.getElementById('weatherMsg');
      btn.disabled = true;
      btn.innerText = '⌛ 位置情報取得中...';
      msg.classList.add('hidden');

      if (!navigator.geolocation) {
        alert('お使いの端末は位置情報取得に対応していません。');
        btn.disabled = false;
        btn.innerText = '📍 現在地の天気を自動取得';
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const lat = pos.coords.latitude;
            const lon = pos.coords.longitude;
            const url = \`https://api.open-meteo.com/v1/forecast?latitude=\${lat}&longitude=\${lon}&current=temperature_2m,relative_humidity_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto\`;
            const res = await fetch(url);
            const data = await res.json();
            const curr = data.current;
            const daily = data.daily;

            if (curr) {
              const code = curr.weather_code || 0;
              const weatherText = getWeatherText(code);
              const temp = Math.round((curr.temperature_2m || 0) * 10) / 10;
              const humidity = Math.round(curr.relative_humidity_2m || 0);

              const maxTemp = daily && daily.temperature_2m_max ? Math.round(daily.temperature_2m_max[0] * 10) / 10 : '';
              const minTemp = daily && daily.temperature_2m_min ? Math.round(daily.temperature_2m_min[0] * 10) / 10 : '';

              document.getElementById('logWeather').value = weatherText;
              document.getElementById('logTemp').value = temp;
              document.getElementById('logMaxTemp').value = maxTemp;
              document.getElementById('logMinTemp').value = minTemp;
              document.getElementById('logHumidity').value = humidity;

              const maxMinMsg = (maxTemp !== '' && minTemp !== '') ? \` / 最高\${maxTemp}℃ / 最低\${minTemp}℃\` : '';
              msg.innerText = \`✅ 天気を取得しました (\${weatherText} / 現在\${temp}℃\${maxMinMsg} / 湿度\${humidity}%)\`;
              msg.className = 'mt-2 text-xs font-bold text-emerald-700 bg-emerald-100 p-2 rounded block';
            }
          } catch (err) {
            msg.innerText = '❌ 天気データの取得に失敗しました。';
            msg.className = 'mt-2 text-xs font-bold text-red-700 bg-red-100 p-2 rounded block';
          } finally {
            btn.disabled = false;
            btn.innerText = '📍 現在地の天気を自動取得';
          }
        },
        (err) => {
          alert('位置情報の取得が拒否されたか失敗しました。');
          btn.disabled = false;
          btn.innerText = '📍 現在地の天気を自動取得';
        }
      );
    }

    function getWeatherText(code) {
      if (code === 0) return '快晴 ☀️';
      if (code <= 2) return '晴れ ☀️';
      if (code === 3) return '曇り ☁️';
      if (code >= 51 && code <= 67) return '雨 🌧️';
      if (code >= 71 && code <= 77) return '雪 ❄️';
      if (code >= 80 && code <= 82) return 'にわか雨 🌧️';
      if (code >= 95) return '雷雨 ⚡';
      return '晴れ ☀️';
    }

    // 作業記録追加
    function addWorkLog(e) {
      e.preventDefault();
      const date = document.getElementById('logDate').value;
      const fieldName = document.getElementById('logField').value.trim();
      const workType = document.getElementById('logWorkType').value.trim();
      const weather = document.getElementById('logWeather').value.trim();
      const temperature = document.getElementById('logTemp').value.trim();
      const maxTemp = document.getElementById('logMaxTemp').value.trim();
      const minTemp = document.getElementById('logMinTemp').value.trim();
      const humidity = document.getElementById('logHumidity').value.trim();
      const materials = document.getElementById('logMaterials').value.trim();
      const notes = document.getElementById('logNotes').value.trim();

      if (!date || !workType) return;

      logs.unshift({
        id: 'log_' + Date.now(),
        date, fieldName, workType, weather, temperature, maxTemp, minTemp, humidity, materials, notes,
        images: [...currentTempImages]
      });

      document.getElementById('logMaterials').value = '';
      document.getElementById('logNotes').value = '';
      document.getElementById('logMaxTemp').value = '';
      document.getElementById('logMinTemp').value = '';
      currentTempImages = [];
      renderImagePreview();

      saveStorage();
      renderLogs();
    }

    function deleteLog(id) {
      if (confirm('記録を削除しますか？')) {
        logs = logs.filter(l => l.id !== id);
        saveStorage();
        renderLogs();
      }
    }

    function renderLogs() {
      document.getElementById('logCount').innerText = logs.length;
      const container = document.getElementById('logListContainer');

      if (logs.length === 0) {
        container.innerHTML = '<p class="text-center text-gray-500 py-6 text-sm">作業記録がまだありません。</p>';
        return;
      }

      container.innerHTML = logs.map(l => \`
        <div class="bg-gray-50 p-3 rounded-xl border border-gray-200 text-xs space-y-1">
          <div class="flex justify-between items-center font-bold">
            <div>
              <span class="bg-sky-100 text-sky-900 px-2 py-0.5 rounded mr-1.5">\${l.date}</span>
              <span class="text-sm text-gray-900 mr-2">\${l.fieldName || '🌐 指定なし (全体作業)'}</span>
              <span class="bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded-full text-2xs">\${l.workType}</span>
            </div>
            <button onclick="deleteLog('\${l.id}')" class="text-red-500 hover:underline">削除</button>
          </div>
          \${(l.weather || l.temperature || l.maxTemp || l.minTemp || l.humidity) ? \`
            <div class="flex flex-wrap gap-2 text-2xs text-sky-900 font-bold pt-1">
              <span>⛅ \${l.weather || ''}</span>
              \${l.temperature ? \`<span>作業時: \${l.temperature}℃</span>\` : ''}
              \${l.maxTemp ? \`<span class="text-red-600">最高: \${l.maxTemp}℃</span>\` : ''}
              \${l.minTemp ? \`<span class="text-sky-700">最低: \${l.minTemp}℃</span>\` : ''}
              \${l.humidity ? \`<span>💧 \${l.humidity}%</span>\` : ''}
            </div>
          \` : ''}
          \${l.materials ? \`<div class="text-gray-800">資材: \${l.materials}</div>\` : ''}
          \${l.notes ? \`<div class="text-gray-600 bg-white p-1.5 rounded border">メモ: \${l.notes}</div>\` : ''}
          \${(l.images && l.images.length > 0) ? \`
            <div class="pt-2 border-t flex flex-wrap gap-1.5">
              \${l.images.map(img => \`
                <img src="\${img}" onclick="openLightbox('\${img}')" class="w-12 h-12 object-cover rounded border border-gray-300 cursor-pointer hover:opacity-80">
              \`).join('')}
            </div>
          \` : ''}
        </div>
      \`).join('');
    }

    // CSV出力（全作業記録）
    function exportAllCSV() {
      if (logs.length === 0) { alert('作業記録がありません'); return; }
      let csv = "\\uFEFF日付,圃場名,作業内容,使用資材,天気,作業時気温(℃),最高気温(℃),最低気温(℃),湿度(%),メモ\\n";
      logs.forEach(l => {
        csv += \`"\${l.date}","\${l.fieldName}","\${l.workType}","\${l.materials||''}","\${l.weather||''}","\${l.temperature||''}","\${l.maxTemp||''}","\${l.minTemp||''}","\${l.humidity||''}","\${l.notes||''}"\\n\`;
      });
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = '農作業記録_天気データ付き.csv';
      link.click();
    }

    // 肥料関連
    function renderFertilizers() {
      const container = document.getElementById('fertListContainer');
      container.innerHTML = fertilizers.map((fert, idx) => \`
        <div class="p-3 bg-slate-50 border border-emerald-200 rounded-xl space-y-2">
          <div class="flex justify-between items-center gap-2">
            <span class="font-bold text-xs bg-emerald-600 text-white px-2 py-0.5 rounded-full">肥料 #\${idx + 1}</span>
            <input type="text" value="\${fert.name}" onchange="updateFert('\${fert.id}', 'name', this.value)" class="font-black text-sm p-1 border rounded bg-white flex-1">
            \${fertilizers.length > 1 ? \`<button onclick="removeFert('\${fert.id}')" class="text-red-600 font-bold text-xs">削除</button>\` : ''}
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
            <div>
              <label class="block font-bold text-gray-600">10a施肥量(kg)</label>
              <input type="number" step="0.1" value="\${fert.amountPer10a}" onchange="updateFert('\${fert.id}', 'amountPer10a', parseFloat(this.value)||0)" class="w-full font-black p-1 border rounded bg-emerald-50 text-right">
            </div>
            <div><label class="block font-bold text-emerald-700">N (%)</label><input type="number" step="0.1" value="\${fert.n}" onchange="updateFert('\${fert.id}', 'n', parseFloat(this.value)||0)" class="w-full font-bold p-1 border rounded bg-white text-center"></div>
            <div><label class="block font-bold text-red-700">P (%)</label><input type="number" step="0.1" value="\${fert.p}" onchange="updateFert('\${fert.id}', 'p', parseFloat(this.value)||0)" class="w-full font-bold p-1 border rounded bg-white text-center"></div>
            <div><label class="block font-bold text-amber-700">K (%)</label><input type="number" step="0.1" value="\${fert.k}" onchange="updateFert('\${fert.id}', 'k', parseFloat(this.value)||0)" class="w-full font-bold p-1 border rounded bg-white text-center"></div>
            <div><label class="block font-bold text-indigo-700">Mg (%)</label><input type="number" step="0.1" value="\${fert.mg}" onchange="updateFert('\${fert.id}', 'mg', parseFloat(this.value)||0)" class="w-full font-bold p-1 border rounded bg-white text-center"></div>
            <div><label class="block font-bold text-purple-700">Ca (%)</label><input type="number" step="0.1" value="\${fert.ca}" onchange="updateFert('\${fert.id}', 'ca', parseFloat(this.value)||0)" class="w-full font-bold p-1 border rounded bg-white text-center"></div>
          </div>
        </div>
      \`).join('');
      calcFertTotals();
    }

    function updateFert(id, key, val) {
      fertilizers = fertilizers.map(f => f.id === id ? { ...f, [key]: val } : f);
      saveStorage();
      calcFertTotals();
      renderFields();
    }

    function addNewFertilizer() {
      fertilizers.push({ id: 'fert_' + Date.now(), name: '新規肥料 ' + (fertilizers.length + 1), n: 10, p: 10, k: 10, mg: 0, ca: 0, amountPer10a: 20 });
      saveStorage();
      renderFertilizers();
      renderFields();
    }

    function removeFert(id) {
      if (fertilizers.length <= 1) return;
      fertilizers = fertilizers.filter(f => f.id !== id);
      saveStorage();
      renderFertilizers();
      renderFields();
    }

    function calcFertTotals() {
      let n = 0, p = 0, k = 0, mg = 0, ca = 0;
      fertilizers.forEach(f => {
        n += (f.amountPer10a * f.n) / 100;
        p += (f.amountPer10a * f.p) / 100;
        k += (f.amountPer10a * f.k) / 100;
        mg += (f.amountPer10a * f.mg) / 100;
        ca += (f.amountPer10a * f.ca) / 100;
      });
      document.getElementById('totN').innerText = n.toFixed(1);
      document.getElementById('totP').innerText = p.toFixed(1);
      document.getElementById('totK').innerText = k.toFixed(1);
      document.getElementById('totMg').innerText = mg.toFixed(1);
      document.getElementById('totCa').innerText = ca.toFixed(1);
    }

    function convertToTan(val, unit) {
      val = parseFloat(val) || 0;
      if (unit === 'tan') return val;
      if (unit === 'ha') return val * 10;
      if (unit === 'sqm') return val / 1000;
      if (unit === 'a') return val / 10;
      return val;
    }

    function addField(e) {
      e.preventDefault();
      const name = document.getElementById('fieldName').value.trim();
      const areaValue = parseFloat(document.getElementById('fieldArea').value) || 0;
      const unit = document.getElementById('fieldUnit').value;
      if (!name || areaValue <= 0) return;
      fields.push({ id: Date.now().toString(), name, areaValue, unit });
      document.getElementById('fieldName').value = '';
      document.getElementById('fieldArea').value = '';
      saveStorage();
      renderFields();
    }

    function deleteField(id) {
      fields = fields.filter(f => f.id !== id);
      saveStorage();
      renderFields();
    }

    function renderFields() {
      const container = document.getElementById('fieldListContainer');
      if (fields.length === 0) {
        container.innerHTML = '<p class="text-center text-gray-500 py-6 text-sm">圃場が登録されていません。</p>';
        document.getElementById('sumArea').innerText = '0.0';
        document.getElementById('sumKg').innerText = '0.0';
        document.getElementById('sumBags').innerText = '0';
        return;
      }

      let totalTan = 0, totalKgAll = 0, totalBagsAll = 0;

      container.innerHTML = fields.map(f => {
        const tan = convertToTan(f.areaValue, f.unit);
        totalTan += tan;

        const html = fertilizers.map(fert => {
          const fKg = tan * fert.amountPer10a;
          const fBags = Math.ceil(fKg / 20);
          totalKgAll += fKg;
          totalBagsAll += fBags;
          return \`<div class="bg-white p-2 rounded border flex justify-between text-xs"><span class="font-bold">\${fert.name}</span><span class="font-black text-emerald-800">\${fKg.toFixed(1)}kg (\${fBags}袋)</span></div>\`;
        }).join('');

        return \`
          <div class="bg-gray-50 border border-gray-200 rounded-xl p-3 space-y-2">
            <div class="flex justify-between items-center font-bold">
              <span>\${f.name} (\${tan.toFixed(2)}反)</span>
              <button onclick="deleteField('\${f.id}')" class="text-red-500 text-xs">削除</button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">\${html}</div>
          </div>
        \`;
      }).join('');

      document.getElementById('sumArea').innerText = totalTan.toFixed(2);
      document.getElementById('sumKg').innerText = totalKgAll.toFixed(1);
      document.getElementById('sumBags').innerText = totalBagsAll;
    }

    function exportFertCSV() {
      if (fields.length === 0) { alert('圃場データがありません'); return; }
      let csv = "\\uFEFF圃場名,入力面積,面積(反),使用肥料,総必要量(kg),総袋数\\n";
      fields.forEach(f => {
        const tan = convertToTan(f.areaValue, f.unit);
        let fKgSum = 0;
        fertilizers.forEach(fert => { fKgSum += tan * fert.amountPer10a; });
        csv += \`"\${f.name}",\${f.areaValue},\${tan.toFixed(2)},"複数肥料",\${fKgSum.toFixed(1)},\${Math.ceil(fKgSum/20)}\\n\`;
      });
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = '施肥設計計算結果.csv';
      link.click();
    }
  </script>
</body>
</html>`;
}
