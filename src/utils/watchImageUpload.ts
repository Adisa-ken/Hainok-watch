const MAX_IMAGE_WIDTH = 720;
const MAX_IMAGE_HEIGHT = 900;
const MAX_DATA_URI_CHARS = 210000;

export async function compressWatchImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a JPG, PNG, or WebP watch photo.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const imageEl = new Image();
      imageEl.onload = () => resolve(imageEl);
      imageEl.onerror = () => reject(new Error('Could not read the selected image file.'));
      imageEl.src = objectUrl;
    });

    const scale = Math.min(1, MAX_IMAGE_WIDTH / img.naturalWidth, MAX_IMAGE_HEIGHT / img.naturalHeight);
    const targetWidth = Math.max(1, Math.round(img.naturalWidth * scale));
    const targetHeight = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Image processing is not supported in this browser.');
    }

    ctx.fillStyle = '#FAF9F6';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const qualities = [0.82, 0.7, 0.56, 0.42];
    for (const quality of qualities) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= MAX_DATA_URI_CHARS) {
        return dataUrl;
      }
    }

    throw new Error(
      'This image is still too large after compression. Please pick a smaller watch photo.',
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
