/**
 * ファイルオブジェクト（File）を受け取り、HTML5 Canvasを使用して自動リサイズ＆圧縮を行い、
 * 軽量な DataURL (Base64 JPEG) を返します。
 * 
 * @param file ユーザーが選択/撮影した画像ファイル
 * @param maxWidth 最大横幅/縦幅 (デフォルト 800px)
 * @param quality JPEG品質 (0.0 ～ 1.0, デフォルト 0.75)
 */
export function compressImage(
  file: File,
  maxWidth = 800,
  maxHeight = 800,
  quality = 0.75
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => reject(new Error('画像の読み込みに失敗しました'));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('画像データの解析に失敗しました'));
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // アスペクト比を保持して最大サイズに収める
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
        if (!ctx) {
          reject(new Error('Canvas contextの生成に失敗しました'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        // JPEGフォーマットで軽量化圧縮
        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedDataUrl);
      };

      if (e.target?.result) {
        img.src = e.target.result as string;
      } else {
        reject(new Error('画像データが空です'));
      }
    };

    reader.readAsDataURL(file);
  });
}
