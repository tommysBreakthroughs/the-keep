import { extractPalette } from './colors';

export const MAX_FILE_BYTES = 14 * 1024 * 1024;
export const MAX_IMAGE_EDGE = 1800;

export type PreparedImage = {
  dataUrl: string;
  palette: string[];
  width: number;
  height: number;
  image: HTMLImageElement;
};

export function fileToDataUrl(file: File | Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('The file could not be read.'));
    reader.readAsDataURL(file);
  });
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('That image format could not be opened here. Try a JPG, PNG, or WebP.'));
    image.src = src;
  });
}

export async function fileToDataUrlAndImage(file: File): Promise<HTMLImageElement> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('That image is over 14 MB. A smaller JPG, PNG, or WebP is easier to keep.');
  }
  const dataUrl = await fileToDataUrl(file);
  return loadImage(dataUrl);
}

export async function prepareImage(file: File, maxEdge = MAX_IMAGE_EDGE): Promise<PreparedImage> {
  const source = await fileToDataUrlAndImage(file);
  const scale = Math.min(1, maxEdge / Math.max(source.naturalWidth, source.naturalHeight));
  const width = Math.max(1, Math.round(source.naturalWidth * scale));
  const height = Math.max(1, Math.round(source.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('This browser could not prepare the image.');
  context.fillStyle = '#f4efe6';
  context.fillRect(0, 0, width, height);
  context.drawImage(source, 0, 0, width, height);

  const sample = document.createElement('canvas');
  const sampleEdge = 96;
  const sampleScale = Math.min(1, sampleEdge / Math.max(width, height));
  sample.width = Math.max(1, Math.round(width * sampleScale));
  sample.height = Math.max(1, Math.round(height * sampleScale));
  const sampleContext = sample.getContext('2d', { willReadFrequently: true });
  if (!sampleContext) throw new Error('This browser could not prepare the image.');
  sampleContext.fillStyle = '#f4efe6';
  sampleContext.fillRect(0, 0, sample.width, sample.height);
  sampleContext.drawImage(source, 0, 0, sample.width, sample.height);
  const pixels = sampleContext.getImageData(0, 0, sample.width, sample.height).data;
  const palette = extractPalette(pixels, 4);

  return {
    dataUrl: canvas.toDataURL('image/jpeg', 0.86),
    palette,
    width,
    height,
    image: source
  };
}

export async function inlineImageSource(src: string): Promise<string> {
  if (src.startsWith('data:')) return src;
  const response = await fetch(src);
  if (!response.ok) throw new Error('The sample image could not be included in the download.');
  return fileToDataUrl(await response.blob());
}

/** Re-encodes a picture only when that makes it smaller. */
export async function shrinkDataUrl(dataUrl: string, maxEdge: number, quality: number): Promise<string> {
  const source = await loadImage(dataUrl);
  const scale = Math.min(1, maxEdge / Math.max(source.naturalWidth, source.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(source.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(source.naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) return dataUrl;
  context.fillStyle = '#f4efe6';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  const smaller = canvas.toDataURL('image/jpeg', quality);
  return smaller.length < dataUrl.length ? smaller : dataUrl;
}
