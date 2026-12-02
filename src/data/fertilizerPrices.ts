/**
 * 2026年 肥料価格マスタ（税別・2026年12月1日現在の価格表より）
 *
 * - price: 2026年 新値（円/規格・税別）。新値が未定のものは undefined とし、
 *   provisional=true のものは oldPrice（旧値）で計算する。
 * - aliases: 施肥設計で使っている肥料名（価格表の商品名と異なる場合の対応表）。
 * - tentative: 別製品の可能性がある仮当て。
 * - selfMade: 自作資材（単価0円）。
 */
export interface FertilizerPriceEntry {
  productName: string; // 価格表の商品名
  bagKg: number; // 規格（kg または L をそのまま数値化）
  unitLabel: string; // 表示用規格（例: '20kg', '20L', 'フレコン1000L'）
  price?: number; // 2026年 新値（円・税別）
  oldPrice?: number; // 旧値（円・税別）
  provisional?: boolean; // 新値未定のため旧値で計算
  tentative?: boolean; // 仮当て（別製品の可能性あり）
  selfMade?: boolean; // 自作（単価0円）
  aliases: string[]; // 施肥設計側の名前
}

export const FERTILIZER_PRICES_2026: FertilizerPriceEntry[] = [
  { productName: 'ぼかアミノペレット622', bagKg: 20, unitLabel: '20kg', price: 2700, oldPrice: 2562, aliases: ['ボカアミノ'] },
  { productName: 'ぼかハッスル細粒653', bagKg: 20, unitLabel: '20kg', price: 2460, oldPrice: 2336, aliases: ['ボカハッスル'] },
  { productName: 'オールユーキペレット922', bagKg: 20, unitLabel: '20kg', price: 4595, oldPrice: 4385, aliases: ['オール有機ペレット'] },
  { productName: 'グリーンソイル', bagKg: 20, unitLabel: '20kg', price: 4465, oldPrice: 3724, aliases: ['グリーンソイル'] },
  { productName: 'マグホス', bagKg: 20, unitLabel: '20kg', price: 3148, oldPrice: 2990, aliases: ['マグホース'] },
  { productName: '粒状ミネラル宝素', bagKg: 20, unitLabel: '20kg', price: 1980, oldPrice: 1717, aliases: ['ミネラル宝素'] },
  { productName: 'タキポリン3号', bagKg: 20, unitLabel: '20kg', price: 4216, oldPrice: 3580, tentative: true, aliases: ['タキポソン'] },
  { productName: 'リンサングアノ', bagKg: 20, unitLabel: '20kg', oldPrice: 2822, provisional: true, aliases: ['リン酸グアノ'] },
  { productName: '草木灰カリ', bagKg: 20, unitLabel: '20kg', oldPrice: 3203, provisional: true, aliases: ['草木灰加里'] },
  { productName: '775魚粉有機', bagKg: 20, unitLabel: '20kg', price: 3453, oldPrice: 3206, aliases: [] },
  { productName: '醗酵ケイフンペレット', bagKg: 15, unitLabel: '15kg（特価）', price: 600, oldPrice: 600, aliases: [] },
  { productName: 'みのり苦土生石灰', bagKg: 20, unitLabel: '20kg（特価）', price: 1306, oldPrice: 1306, aliases: [] },
  { productName: 'キーゼライト粉状', bagKg: 20, unitLabel: '20kg', price: 3234, oldPrice: 3234, aliases: [] },
  // キーゼライト（粒）: 住商アグリビジネス請求書の単価（2026年・税別）
  { productName: 'キーゼライト粒状', bagKg: 20, unitLabel: '20kg', price: 3180, aliases: ['キーゼライト（粒）', 'キーゼライト粒'] },
  // オーガニックスター銅: 価格表に無く、住商アグリビジネス請求書の単価（2026年・税別、209袋購入）
  { productName: 'オーガニックスター銅', bagKg: 20, unitLabel: '20kg', price: 3820, aliases: ['オーガニックスター銅'] },
  { productName: 'みのりまっとフレコン（無肥料）', bagKg: 500, unitLabel: '500kg（特価）', price: 24750, oldPrice: 23250, aliases: [] },
  { productName: 'みのりまっと（無肥料）', bagKg: 20, unitLabel: '20kg（特価）', price: 990, oldPrice: 930, aliases: [] },
  { productName: 'オオタニさんのM水稲培土', bagKg: 1000, unitLabel: 'フレコン1000L（特価）', price: 36000, oldPrice: 32760, aliases: [] },
  { productName: '一番みどり245', bagKg: 20, unitLabel: '20kg', price: 4380, oldPrice: 3979, aliases: [] },
  { productName: '有機液肥3号', bagKg: 20, unitLabel: '20kg', price: 7740, oldPrice: 7262, aliases: [] },
  { productName: '液体天然フルボ プロ', bagKg: 20, unitLabel: '20L（特価）', price: 40000, oldPrice: 40000, aliases: [] },
  { productName: 'ネイチャーエイド', bagKg: 20, unitLabel: '20kg', price: 7350, oldPrice: 7203, aliases: [] },
  { productName: 'タチナオールネオ', bagKg: 10, unitLabel: '10kg', price: 10200, oldPrice: 9800, aliases: [] },
  { productName: 'ラプラス', bagKg: 1, unitLabel: '1L（特価）', price: 5380, oldPrice: 5180, aliases: [] },
  { productName: 'アミノマリーン', bagKg: 18, unitLabel: '18L', oldPrice: 17280, provisional: true, aliases: [] },
  { productName: 'バリカタ！', bagKg: 10, unitLabel: '10kg', price: 35800, oldPrice: 35084, aliases: [] },
  { productName: 'ニームオイル', bagKg: 5, unitLabel: '5L（特価）', oldPrice: 24600, provisional: true, aliases: [] },
  { productName: '食酢10%ビネガー', bagKg: 20, unitLabel: '20L', oldPrice: 7546, provisional: true, aliases: [] },
  { productName: 'ぼかしくん炭+ぬか', bagKg: 15, unitLabel: '15kg（自作）', price: 0, selfMade: true, aliases: ['ぼかしくん炭+ぬか', 'ぼかしくん炭', 'くん炭'] },
];

/** 名前の正規化（全角→半角、空白・記号の除去） */
function normalizeName(name: string): string {
  return (name || '')
    .normalize('NFKC')
    .replace(/[\s　・,、]/g, '')
    .toLowerCase();
}

/**
 * 肥料名から2026年価格マスタを検索する。
 * 完全一致 → 別名一致 → 部分一致（長い名前優先）の順で探す。
 */
export function findFertilizerPrice(name: string): FertilizerPriceEntry | undefined {
  const key = normalizeName(name);
  if (!key) return undefined;

  const entries = FERTILIZER_PRICES_2026;

  // 商品名の完全一致
  let hit = entries.find((e) => normalizeName(e.productName) === key);
  if (hit) return hit;

  // 別名の完全一致
  hit = entries.find((e) => e.aliases.some((a) => normalizeName(a) === key));
  if (hit) return hit;

  // 部分一致（「ボカアミノ（有機100%）」のような括弧付き表記にも対応）
  const sorted = [...entries].sort(
    (a, b) => normalizeName(b.productName).length - normalizeName(a.productName).length
  );
  hit = sorted.find((e) => {
    const pk = normalizeName(e.productName);
    if (pk.length >= 3 && (key.includes(pk) || pk.includes(key))) return true;
    return e.aliases.some((a) => {
      const ak = normalizeName(a);
      return ak.length >= 3 && (key.includes(ak) || ak.includes(key));
    });
  });
  return hit;
}

/** マスタ上の実効単価（新値優先、新値未定は旧値）を返す */
export function masterUnitPrice(entry: FertilizerPriceEntry): number | undefined {
  if (entry.selfMade) return 0;
  return entry.price ?? entry.oldPrice;
}
