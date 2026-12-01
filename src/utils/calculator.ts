import { AreaUnit, Field, Fertilizer, WorkLog } from '../types';

/**
 * 面積単位を「反 (10a)」に変換する
 * 1反 = 10a = 1,000㎡ = 0.1ha
 */
export function convertToTan(value: number, unit: AreaUnit): number {
  if (isNaN(value) || value <= 0) return 0;
  switch (unit) {
    case 'tan':
      return value;
    case 'ha':
      return value * 10;
    case 'sqm':
      return value / 1000;
    case 'a':
      return value / 10;
    default:
      return value;
  }
}

/**
 * 反 (10a) から指定単位への変換
 */
export function convertFromTan(tanValue: number, unit: AreaUnit): number {
  if (isNaN(tanValue) || tanValue <= 0) return 0;
  switch (unit) {
    case 'tan':
      return tanValue;
    case 'ha':
      return tanValue / 10;
    case 'sqm':
      return tanValue * 1000;
    case 'a':
      return tanValue * 10;
    default:
      return tanValue;
  }
}

/**
 * 反当り(10a)の成分量(kg)を計算
 * 式: 反当り施肥量kg × 各成分% ÷ 100
 */
export function calculateNutrientPer10a(amountKg: number, percentage: number): number {
  if (isNaN(amountKg) || isNaN(percentage)) return 0;
  return (amountKg * percentage) / 100;
}

/**
 * 20kg袋数の計算（端数切り上げ）
 */
export function calculateBags(totalKg: number, bagWeight: number = 20): number {
  if (isNaN(totalKg) || totalKg <= 0) return 0;
  return Math.ceil(totalKg / bagWeight);
}

/**
 * 数値をキレイにフォーマット（小数第2位まで、必要なら四捨五入）
 */
export function formatNum(num: number, decimals: number = 2): string {
  if (isNaN(num)) return '0';
  const factor = Math.pow(10, decimals);
  const rounded = Math.round((num + Number.EPSILON) * factor) / factor;
  return rounded.toLocaleString('ja-JP', {
    maximumFractionDigits: decimals,
    minimumFractionDigits: 0,
  });
}

/**
 * 単位の日本語表記を取得
 */
export function getUnitLabel(unit: AreaUnit): string {
  switch (unit) {
    case 'tan':
      return '反 (10a)';
    case 'ha':
      return 'ha (ヘクタール)';
    case 'sqm':
      return '㎡ (平方メートル)';
    case 'a':
      return 'a (アール)';
  }
}

/**
 * 複数肥料の合計反当り(10a)成分量(kg)を計算
 */
export function calculateTotalNutrientsPer10a(fertilizers: Fertilizer[]) {
  let n = 0, p = 0, k = 0, mg = 0, ca = 0;
  for (const fert of fertilizers) {
    n += calculateNutrientPer10a(fert.amountPer10a, fert.n);
    p += calculateNutrientPer10a(fert.amountPer10a, fert.p);
    k += calculateNutrientPer10a(fert.amountPer10a, fert.k);
    mg += calculateNutrientPer10a(fert.amountPer10a, fert.mg);
    ca += calculateNutrientPer10a(fert.amountPer10a, fert.ca);
  }
  return { n, p, k, mg, ca };
}

/**
 * 圃場リストと複数肥料情報からCSVテキストを作成してダウンロード（UTF-8 BOM付き）
 */
export function exportToCSV(fields: Field[], fertilizers: Fertilizer[] | Fertilizer): void {
  const fertList = Array.isArray(fertilizers) ? fertilizers : [fertilizers];

  const headers = [
    '圃場名',
    '入力面積',
    '入力単位',
    '面積(反)',
    '面積(ha)',
    '面積(㎡)',
    '使用肥料リスト',
    '肥料毎必要量(kg)',
    '肥料毎必要袋数(20kg袋)',
    '総必要量(kg)',
    '総20kg袋数',
    '合計窒素N(kg)',
    '合計リン酸P(kg)',
    '合計カリK(kg)',
    '合計苦土Mg(kg)',
    '合計石灰Ca(kg)',
  ];

  let totalTanSum = 0;
  let totalKgAllSum = 0;
  let totalNSum = 0;
  let totalPSum = 0;
  let totalKSum = 0;
  let totalMgSum = 0;
  let totalCaSum = 0;

  const rows = fields.map((f) => {
    const tan = convertToTan(f.areaValue, f.unit);
    const ha = convertFromTan(tan, 'ha');
    const sqm = convertFromTan(tan, 'sqm');

    let fieldKgSum = 0;
    let fieldN = 0;
    let fieldP = 0;
    let fieldK = 0;
    let fieldMg = 0;
    let fieldCa = 0;

    const fertNames: string[] = [];
    const fertKgs: string[] = [];
    const fertBagsArr: string[] = [];

    fertList.forEach((fert) => {
      const fKg = tan * fert.amountPer10a;
      const fBags = calculateBags(fKg);
      fieldKgSum += fKg;

      fieldN += tan * calculateNutrientPer10a(fert.amountPer10a, fert.n);
      fieldP += tan * calculateNutrientPer10a(fert.amountPer10a, fert.p);
      fieldK += tan * calculateNutrientPer10a(fert.amountPer10a, fert.k);
      fieldMg += tan * calculateNutrientPer10a(fert.amountPer10a, fert.mg);
      fieldCa += tan * calculateNutrientPer10a(fert.amountPer10a, fert.ca);

      fertNames.push(`${fert.name}(10a:${fert.amountPer10a}kg)`);
      fertKgs.push(`${fert.name}:${formatNum(fKg, 1)}kg`);
      fertBagsArr.push(`${fert.name}:${fBags}袋`);
    });

    const totalBagsForField = calculateBags(fieldKgSum);

    totalTanSum += tan;
    totalKgAllSum += fieldKgSum;
    totalNSum += fieldN;
    totalPSum += fieldP;
    totalKSum += fieldK;
    totalMgSum += fieldMg;
    totalCaSum += fieldCa;

    return [
      `"${f.name.replace(/"/g, '""')}"`,
      f.areaValue,
      getUnitLabel(f.unit),
      formatNum(tan, 2),
      formatNum(ha, 3),
      formatNum(sqm, 1),
      `"${fertNames.join(' / ').replace(/"/g, '""')}"`,
      `"${fertKgs.join(' / ').replace(/"/g, '""')}"`,
      `"${fertBagsArr.join(' / ').replace(/"/g, '""')}"`,
      formatNum(fieldKgSum, 1),
      totalBagsForField,
      formatNum(fieldN, 2),
      formatNum(fieldP, 2),
      formatNum(fieldK, 2),
      formatNum(fieldMg, 2),
      formatNum(fieldCa, 2),
    ];
  });

  // 合計行
  const summaryRow = [
    '"【合計】"',
    '-',
    '-',
    formatNum(totalTanSum, 2),
    formatNum(convertFromTan(totalTanSum, 'ha'), 3),
    formatNum(convertFromTan(totalTanSum, 'sqm'), 1),
    '-',
    '-',
    '-',
    formatNum(totalKgAllSum, 1),
    calculateBags(totalKgAllSum),
    formatNum(totalNSum, 2),
    formatNum(totalPSum, 2),
    formatNum(totalKSum, 2),
    formatNum(totalMgSum, 2),
    formatNum(totalCaSum, 2),
  ];

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(',')), summaryRow.join(',')].join('\n');

  // UTF-8 BOM付きでダウンロード (Excelでの文字化け防止)
  const bom = new Uint8Array([0xef, 0xbb, 0xbf]);
  const blob = new Blob([bom, csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const now = new Date();
  const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  link.setAttribute('download', `施肥設計_複数肥料_圃場計算_${dateStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * 作業記録リストからCSVファイルを出力・ダウンロード（UTF-8 BOM付き）
 */
export function exportWorkLogsToCSV(logs: WorkLog[]): void {
  const headers = [
    '日付',
    '圃場名',
    '作業内容',
    '使用資材・量',
    '天気',
    '作業時気温(℃)',
    '最高気温(℃)',
    '最低気温(℃)',
    '湿度(%)',
    'メモ',
  ];

  const rows = logs.map((log) => [
    `"${log.date}"`,
    `"${(log.fieldName || '').replace(/"/g, '""')}"`,
    `"${(log.workType || '').replace(/"/g, '""')}"`,
    `"${(log.materials || '').replace(/"/g, '""')}"`,
    `"${(log.weather || '').replace(/"/g, '""')}"`,
    `"${log.temperature ?? ''}"`,
    `"${log.maxTemp ?? ''}"`,
    `"${log.minTemp ?? ''}"`,
    `"${log.humidity ?? ''}"`,
    `"${(log.notes || '').replace(/"/g, '""')}"`,
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

  // UTF-8 BOM付き
  const bom = new Uint8Array([0xef, 0xbb, 0xbf]);
  const blob = new Blob([bom, csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const now = new Date();
  const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  link.setAttribute('download', `農作業記録_${dateStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
