import { WeatherInfo } from '../types';

/**
 * Open-Meteo WMO Weather Interpretation Codes (WW) を日本語表記と絵文字に変換
 */
export function getWeatherDescription(code: number): string {
  switch (code) {
    case 0:
      return '快晴 ☀️';
    case 1:
      return '晴れ ☀️';
    case 2:
      return '一部曇り ⛅';
    case 3:
      return '曇り ☁️';
    case 45:
    case 48:
      return '霧 🌫️';
    case 51:
    case 53:
    case 55:
      return '霧雨 🌧️';
    case 56:
    case 57:
      return '着氷性の霧雨 🌧️';
    case 61:
      return '小雨 🌧️';
    case 63:
      return '雨 🌧️';
    case 65:
      return '大雨 ☔';
    case 66:
    case 67:
      return '凍雨 🌧️';
    case 71:
      return '小雪 ❄️';
    case 73:
      return '雪 ❄️';
    case 75:
      return '大雪 ❄️';
    case 77:
      return '霧雪 ❄️';
    case 80:
    case 81:
    case 82:
      return 'にわか雨 🌧️';
    case 85:
    case 86:
      return 'にわか雪 ❄️';
    case 95:
      return '雷雨 ⚡';
    case 96:
    case 99:
      return '雹を伴う雷雨 ⚡';
    default:
      return '晴れ ☀️';
  }
}

/**
 * 主要地域の代表座標（GPSエラー時のフォールバック選択用）
 */
export const PRESET_LOCATIONS = [
  { name: '北海道 (札幌)', lat: 43.0621, lon: 141.3544 },
  { name: '青森県 (青森)', lat: 40.8244, lon: 140.74, },
  { name: '岩手県 (盛岡)', lat: 39.7036, lon: 141.1527 },
  { name: '宮城県 (仙台)', lat: 38.2682, lon: 140.8694 },
  { name: '秋田県 (秋田)', lat: 39.7186, lon: 140.1024 },
  { name: '山形県 (山形)', lat: 38.2404, lon: 140.3633 },
  { name: '福島県 (福島)', lat: 37.7608, lon: 140.4748 },
  { name: '茨城県 (水戸)', lat: 36.3418, lon: 140.4468 },
  { name: '栃木県 (宇都宮)', lat: 36.5657, lon: 139.8836 },
  { name: '群馬県 (前橋)', lat: 36.3895, lon: 139.0634 },
  { name: '埼玉県 (さいたま)', lat: 35.8617, lon: 139.6455 },
  { name: '千葉県 (千葉)', lat: 35.6073, lon: 140.1065 },
  { name: '東京都 (東京)', lat: 35.6895, lon: 139.6917 },
  { name: '神奈川県 (横浜)', lat: 35.4478, lon: 139.6425 },
  { name: '新潟県 (新潟)', lat: 37.9022, lon: 139.0236 },
  { name: '富山県 (富山)', lat: 36.6959, lon: 137.2113 },
  { name: '石川県 (金沢)', lat: 36.5947, lon: 136.6256 },
  { name: '福井県 (福井)', lat: 36.0641, lon: 136.2196 },
  { name: '山梨県 (甲府)', lat: 35.6642, lon: 138.5684 },
  { name: '長野県 (長野)', lat: 36.6513, lon: 138.181 },
  { name: '岐阜県 (岐阜)', lat: 35.4233, lon: 136.7607 },
  { name: '静岡県 (静岡)', lat: 34.9756, lon: 138.3828 },
  { name: '愛知県 (名古屋)', lat: 35.1815, lon: 136.9064 },
  { name: '三重県 (津)', lat: 34.7303, lon: 136.5086 },
  { name: '滋賀県 (大津)', lat: 35.0045, lon: 135.8686 },
  { name: '京都府 (京都)', lat: 35.0116, lon: 135.7681 },
  { name: '大阪府 (大阪)', lat: 34.6937, lon: 135.5023 },
  { name: '兵庫県 (神戸)', lat: 34.6913, lon: 135.183 },
  { name: '奈良県 (奈良)', lat: 34.6851, lon: 135.8048 },
  { name: '和歌山県 (和歌山)', lat: 34.226, lon: 135.1675 },
  { name: '鳥取県 (鳥取)', lat: 35.5011, lon: 134.2351 },
  { name: '島根県 (松江)', lat: 35.4723, lon: 133.0505 },
  { name: '岡山県 (岡山)', lat: 34.6618, lon: 133.9344 },
  { name: '広島県 (広島)', lat: 34.3853, lon: 132.4553 },
  { name: '山口県 (山口)', lat: 34.1782, lon: 131.4737 },
  { name: '徳島県 (徳島)', lat: 34.0703, lon: 134.5548 },
  { name: '香川県 (高松)', lat: 34.3401, lon: 134.0433 },
  { name: '愛媛県 (松山)', lat: 33.8416, lon: 132.7654 },
  { name: '高知県 (高知)', lat: 33.5597, lon: 133.5311 },
  { name: '福岡県 (福岡)', lat: 33.6064, lon: 130.4181 },
  { name: '佐賀県 (佐賀)', lat: 33.2635, lon: 130.3009 },
  { name: '長崎県 (長崎)', lat: 32.7503, lon: 129.8777 },
  { name: '熊本県 (熊本)', lat: 32.7898, lon: 130.7417 },
  { name: '大分県 (大分)', lat: 33.2382, lon: 131.6126 },
  { name: '宮崎県 (宮崎)', lat: 31.9077, lon: 131.4202 },
  { name: '鹿児島県 (鹿児島)', lat: 31.5966, lon: 130.5571 },
  { name: '沖縄県 (那覇)', lat: 26.2124, lon: 127.6809 },
];

/**
 * 指定した緯度・経度から Open-Meteo API で気象データを取得
 */
export async function fetchWeatherByCoords(lat: number, lon: number): Promise<WeatherInfo> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`天気データの取得に失敗しました (HTTP ${response.status})`);
  }

  const data = await response.json();
  const current = data.current;
  const daily = data.daily;

  if (!current) {
    throw new Error('気象データが見つかりませんでした');
  }

  const weatherCode = current.weather_code ?? 0;
  const temp = Math.round((current.temperature_2m ?? 0) * 10) / 10;
  const humidity = Math.round(current.relative_humidity_2m ?? 0);

  const maxTemp = daily?.temperature_2m_max?.[0] !== undefined ? Math.round(daily.temperature_2m_max[0] * 10) / 10 : undefined;
  const minTemp = daily?.temperature_2m_min?.[0] !== undefined ? Math.round(daily.temperature_2m_min[0] * 10) / 10 : undefined;

  return {
    weather: getWeatherDescription(weatherCode),
    temperature: temp,
    maxTemp,
    minTemp,
    humidity: humidity,
    weatherCode: weatherCode,
    latitude: lat,
    longitude: lon,
  };
}

/**
 * ブラウザの Geolocation API で現在地を取得（フォールバック処理付き）
 */
export async function fetchCurrentWeather(): Promise<WeatherInfo> {
  if (!navigator.geolocation) {
    throw new Error('お使いの端末・ブラウザは位置情報(Geolocation)に対応していません。');
  }

  // 位置情報の取得関数（高精度試行 → 低精度フォールバック）
  const getPosition = (highAccuracy: boolean): Promise<GeolocationPosition> => {
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        resolve,
        reject,
        {
          enableHighAccuracy: highAccuracy,
          timeout: highAccuracy ? 7000 : 12000,
          maximumAge: 600000, // 10分間キャッシュ
        }
      );
    });
  };

  let position: GeolocationPosition;
  try {
    // まず通常精度で速やかに取得を試みる（iPhoneや屋内でのタイムアウト防止）
    position = await getPosition(false);
  } catch (err1: any) {
    try {
      // 再試行
      position = await getPosition(true);
    } catch (err2: any) {
      let errorMsg = '位置情報の取得に失敗しました。';
      const code = err2.code || err1.code;

      if (code === 1 /* PERMISSION_DENIED */) {
        errorMsg =
          'PERMISSION_DENIED: 位置情報の利用が拒否されています。\n\n【解決方法】\niPhoneの設定 > プライバシーとセキュリティ > 位置情報サービス をオンにし、Safariやブラウザの位置情報許可を「アクセスを許可」に変更してください。';
      } else if (code === 2 /* POSITION_UNAVAILABLE */) {
        errorMsg = 'POSITION_UNAVAILABLE: 現在地の測位ができませんでした。通信環境の良い屋外でお試しいただくか、手動で地域を選択してください。';
      } else if (code === 3 /* TIMEOUT */) {
        errorMsg = 'TIMEOUT: 位置情報の取得がタイムアウトしました。通信状況を確認するか、手動で地域を選択してください。';
      }
      throw new Error(errorMsg);
    }
  }

  return fetchWeatherByCoords(position.coords.latitude, position.coords.longitude);
}
