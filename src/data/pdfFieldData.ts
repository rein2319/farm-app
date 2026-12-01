import { Field } from '../types';

export interface PdfFieldRecord {
  number: number;
  area: number;
  variety?: string;
  type?: string;
}

// 添付施肥計画PDFから抽出された全57区画の圃場・面積データ
export const PDF_FIELD_DATA: Record<number, PdfFieldRecord> = {
  1: { number: 1, area: 3.13, variety: 'きたゆきもち', type: '有機50%' },
  2: { number: 2, area: 3.22, variety: 'ゆめぴりか', type: '有機100%' },
  3: { number: 3, area: 3.38, variety: 'ななつぼし', type: '組合特裁' },
  4: { number: 4, area: 3.36, variety: 'おぼろづき', type: '組合特裁' },
  5: { number: 5, area: 3.5, variety: 'おぼろづき', type: '有機50%' },
  6: { number: 6, area: 3.4, variety: 'おぼろづき', type: '有機100%' },
  7: { number: 7, area: 2.93, variety: 'きたくりん', type: '有機100%' },
  8: { number: 8, area: 2.91, variety: 'ゆきひかり', type: '有機100%' },
  9: { number: 9, area: 2.7, variety: 'ゆきひかり', type: '有機JAS' },
  10: { number: 10, area: 4.07, variety: 'ゆめぴりか', type: '有機100%' },
  11: { number: 11, area: 1.86, variety: '休耕田', type: '休耕' },
  12: { number: 12, area: 0.26, variety: '菜豆', type: '菜豆' },
  13: { number: 13, area: 1.42, variety: '菜豆', type: '菜豆' },
  14: { number: 14, area: 4.19, variety: 'ゆめぴりか', type: '有機100%' },
  15: { number: 15, area: 4.15, variety: 'ゆめぴりか', type: '有機100%' },
  16: { number: 16, area: 0.24, variety: '菜豆', type: '菜豆' },
  17: { number: 17, area: 3.81, variety: 'きたくりん', type: '有機100%' },
  18: { number: 18, area: 4.36, variety: 'ゆめぴりか', type: '有機JAS' },
  19: { number: 19, area: 4.08, variety: 'おぼろづき', type: '有機100%' },
  20: { number: 20, area: 4.36, variety: 'おぼろづき', type: '有機JAS' },
  21: { number: 21, area: 0.36, variety: '菜豆', type: '菜豆' },
  22: { number: 22, area: 4.43, variety: 'ゆめぴりか', type: '有機JAS' },
  23: { number: 23, area: 2.0, variety: 'おぼろづき', type: '有機JAS' },
  24: { number: 24, area: 4.19, variety: 'ゆめぴりか', type: '有機JAS' },
  25: { number: 25, area: 1.67, variety: 'おぼろづき', type: '有機JAS' },
  26: { number: 26, area: 4.26, variety: 'ゆめぴりか', type: '有機JAS' },
  27: { number: 27, area: 3.81, variety: 'ゆきひかり', type: '有機JAS' },
  28: { number: 28, area: 3.43, variety: 'ゆめぴりか', type: '有機JAS' },
  29: { number: 29, area: 3.39, variety: 'ゆめぴりか', type: '有機100%' },
  30: { number: 30, area: 3.24, variety: 'ゆめぴりか', type: '有機100%' },
  31: { number: 31, area: 3.52, variety: 'ゆめぴりか', type: '有機100%' },
  32: { number: 32, area: 7.45, variety: 'ゆめぴりか', type: '有機100%' },
  33: { number: 33, area: 3.7, variety: '休耕田', type: '休耕' },
  34: { number: 34, area: 6.1, variety: 'ななつぼし', type: '組合特裁' },
  35: { number: 35, area: 0, variety: '-', type: '-' },
  36: { number: 36, area: 9.07, variety: 'ゆめぴりか', type: '組合特裁' },
  37: { number: 37, area: 2.07, variety: '休耕田', type: '休耕' },
  38: { number: 38, area: 3.48, variety: '休耕田', type: '休耕' },
  39: { number: 39, area: 6.07, variety: 'ゆめぴりか', type: '組合特裁' },
  40: { number: 40, area: 4.36, variety: 'ななつぼし', type: '有機50%' },
  41: { number: 41, area: 4.33, variety: 'おぼろづき', type: '有機100%' },
  42: { number: 42, area: 3.7, variety: 'ゆめぴりか', type: '有機100%' },
  43: { number: 43, area: 3.12, variety: 'ななつぼし', type: '有機100%' },
  44: { number: 44, area: 4.73, variety: 'ゆめぴりか', type: '有機100%' },
  45: { number: 45, area: 5.51, variety: 'ゆきさやか', type: '有機100%' },
  46: { number: 46, area: 4.49, variety: 'ななつぼし', type: '組合特裁' },
  47: { number: 47, area: 1.82, variety: '組合特裁', type: '組合特裁' },
  48: { number: 48, area: 1.64, variety: 'ゆめぴりか', type: '有機100%' },
  49: { number: 49, area: 3.04, variety: 'おぼろづき', type: '有機100%' },
  50: { number: 50, area: 3.12, variety: 'ゆめぴりか', type: '有機100%' },
  51: { number: 51, area: 5.28, variety: 'ゆめぴりか', type: '有機100%' },
  52: { number: 52, area: 5.08, variety: 'ななつぼし', type: '組合特裁' },
  53: { number: 53, area: 4.84, variety: 'ななつぼし', type: '組合特裁' },
  54: { number: 54, area: 3.09, variety: 'ゆめぴりか', type: '有機100%' },
  55: { number: 55, area: 1.4, variety: 'おぼろづき', type: '有機100%' },
  56: { number: 56, area: 9.41, variety: 'ゆめぴりか', type: '有機50%' },
  57: { number: 57, area: 7.52, variety: 'ななつぼし', type: '組合特裁' },
};

// 全57圃場リストをデフォルトとして生成
export const ALL_PDF_FIELDS: Field[] = Object.entries(PDF_FIELD_DATA).map(([numStr, rec]) => ({
  id: `field_pdf_${numStr}`,
  name: `${rec.number}号区`,
  areaValue: rec.area,
  unit: 'tan' as const,
}));

// 圃場名やIDから1〜57号区の番号を精密抽出する関数
export function extractPdfFieldNum(name: string, fallbackIdx?: number, id?: string): number {
  // 1. まず名前("1号区", "1号", "第1区", "№1", "1")からの抽出を最優先
  if (name) {
    const explicitMatch = name.match(/(?:No\.|№|第|区画|田んぼ|田)?\s*(\d{1,2})\s*(?:号区|号田|号|区|番)?/i);
    if (explicitMatch) {
      const num = parseInt(explicitMatch[1], 10);
      if (num >= 1 && num <= 57) {
        return num;
      }
    }

    const matches = name.match(/\d+/g);
    if (matches) {
      for (const m of matches) {
        const num = parseInt(m, 10);
        if (num >= 1 && num <= 57) {
          return num;
        }
      }
    }
  }

  // 2. 名前から番号が抽出できない場合、IDに 'pdf_field_X' 等が含まれていれば抽出
  if (id) {
    const idMatch = id.match(/\d+/);
    if (idMatch) {
      const numFromId = parseInt(idMatch[0], 10);
      if (numFromId >= 1 && numFromId <= 57) {
        return numFromId;
      }
    }
  }

  return ((fallbackIdx ?? 0) % 57) + 1;
}

// 圃場配列を数字順（1号区, 2号区, ..., 10号区, ... 57号区）に精密ソートする関数
export function sortFieldsByNumber(fields: Field[]): Field[] {
  if (!fields) return [];
  return [...fields].sort((a, b) => {
    const numA = extractPdfFieldNum(a.name, 9999, a.id);
    const numB = extractPdfFieldNum(b.name, 9999, b.id);
    if (numA !== numB) {
      return numA - numB;
    }
    return a.name.localeCompare(b.name, 'ja', { numeric: true, sensitivity: 'base' });
  });
}

// 取得した圃場データにPDFの正確な面積を補正・適用するヘルパー関数
export function enrichOrUpdateFieldsWithPdfData(existingFields: Field[]): Field[] {
  if (!existingFields || existingFields.length === 0) {
    return ALL_PDF_FIELDS;
  }

  return existingFields.map((f, idx) => {
    const num = extractPdfFieldNum(f.name, idx, f.id);
    const pdfRec = PDF_FIELD_DATA[num];
    if (pdfRec && (f.areaValue === 0 || f.areaValue === undefined || f.areaValue === null)) {
      return {
        ...f,
        areaValue: pdfRec.area,
        unit: 'tan' as const,
      };
    }
    return f;
  });
}

