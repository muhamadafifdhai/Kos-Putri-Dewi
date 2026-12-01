/**
 * Ensures image strings (URL or base64 data URL) stay safely below Firestore's 350KB field bound.
 */
export async function compressImageForCloud(
  imageInput: string,
  maxBytes = 280000
): Promise<string> {
  if (!imageInput || !imageInput.startsWith('data:image/')) {
    return imageInput.slice(0, maxBytes);
  }
  if (imageInput.length <= maxBytes) {
    return imageInput;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const maxDim = 960;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(imageInput.slice(0, maxBytes));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);

      let quality = 0.72;
      let output = canvas.toDataURL('image/jpeg', quality);
      while (output.length > maxBytes && quality > 0.3) {
        quality -= 0.12;
        output = canvas.toDataURL('image/jpeg', quality);
      }
      resolve(output.length <= maxBytes ? output : '/images/fasad-depan.png');
    };
    img.onerror = () => resolve('/images/fasad-depan.png');
    img.src = imageInput;
  });
}

export function clampString(val: string | undefined, maxLen: number): string | undefined {
  if (val === undefined) return undefined;
  return val.length > maxLen ? val.slice(0, maxLen) : val;
}
