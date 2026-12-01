export type AreaUnit = 'tan' | 'ha' | 'sqm' | 'a';

export interface Fertilizer {
  id: string;
  name: string;
  n: number;  // 窒素 Nitrogen %
  p: number;  // リン酸 Phosphorus %
  k: number;  // カリ Potassium %
  mg: number; // マグネシウム Magnesium %
  ca: number; // カルシウム Calcium %
  amountPer10a: number; // 反当り(10a)施肥量 (kg)
  pricePerBag?: number; // 単価 (円/袋・税別)。未設定時は2026年価格マスタを名前で参照
  bagKg?: number; // 規格 (kg/袋)。未設定時はマスタ値、それも無ければ20
}

export interface Field {
  id: string;
  name: string;
  areaValue: number;
  unit: AreaUnit;
  note?: string;
  memo?: string;
  lat?: number;
  lng?: number;
  address?: string;
  fertilizers?: Fertilizer[]; // 圃場毎の個別施肥設計（未設定時は共通設計を使用）
}

export interface WorkLog {
  id: string;
  date: string;         // YYYY-MM-DD
  fieldName: string;    // 圃場名
  workType: string;     // 作業内容 (例: 施肥, 防除, 耕起, 播種, 収穫等)
  materials: string;    // 使用資材・量
  weather: string;      // 天気 (晴れ, 曇り, 雨など)
  temperature: string;  // 作業時気温 (℃)
  maxTemp?: string;     // 最高気温 (℃)
  minTemp?: string;     // 最低気温 (℃)
  humidity: string;     // 湿度 (%)
  notes: string;        // メモ
  images?: string[];    // Base64 DataURL 画像の配列（写真・現場撮影データ）
  createdAt?: number;
}

export interface WeatherInfo {
  weather: string;
  temperature: number;
  maxTemp?: number;
  minTemp?: number;
  humidity: number;
  weatherCode?: number;
  latitude?: number;
  longitude?: number;
}

export interface TaskItem {
  id: string;
  title: string;
  dueDate: string;        // YYYY-MM-DD
  priority: 'high' | 'medium' | 'low'; // 高・中・低
  status: 'todo' | 'in_progress' | 'done'; // 未着手, 進行中, 完了
  fieldName?: string;    // 対象圃場名 (任意)
  notes?: string;        // メモ・詳細
  createdAt: number;
}

export interface StaffWorkLog {
  id: string;
  date: string;          // YYYY-MM-DD
  staffName: string;     // 作業者・スタッフ名
  startTime?: string;    // 例: "08:00"
  endTime?: string;      // 例: "17:00"
  breakHours?: number;   // 休憩時間(時間) 例: 1.0
  workHours: number;     // 実労働時間(時間) 例: 8.0
  hourlyWage?: number;   // 時給(円) 例: 1200
  totalPay?: number;     // 給与概算(円)
  fieldName?: string;    // 担当圃場
  workContent: string;   // 作業内容
  notes?: string;        // 備考
  createdAt: number;
}

export type MaterialCategory = '農薬' | '肥料・土壌改良材' | '種苗' | '資材・設備' | 'その他';

export interface AgriMaterial {
  id: string;
  name: string;          // 資材・農薬・種苗名
  category: MaterialCategory; // カテゴリ
  unit?: string;         // 単位 (例: 「L」「kg」「袋」「個」「本」)
  standardDose?: string; // 希釈倍率・標準使用量 (例: 「1000倍」「20kg/10a」)
  manufacturer?: string; // メーカー/販売元
  stock?: string;        // 在庫数/保管場所
  notes?: string;        // 備考・使用上の注意
  createdAt?: number;
}
