import type { VisionLabel } from '../types';

type MobileNetModel = { classify: (image: HTMLImageElement, topk?: number) => Promise<{ className: string; probability: number }[]> };

let modelPromise: Promise<MobileNetModel> | null = null;

async function getModel(): Promise<MobileNetModel> {
  if (!modelPromise) {
    modelPromise = (async () => {
      const tf = await import('@tensorflow/tfjs');
      const mobilenet = await import('@tensorflow-models/mobilenet');
      await tf.ready();
      return mobilenet.load({
        version: 2,
        alpha: 1,
        modelUrl: '/models/mobilenet/model.json'
      });
    })();
  }
  return modelPromise;
}

export async function identifyImage(image: HTMLImageElement): Promise<VisionLabel[]> {
  const model = await getModel();
  const predictions = await model.classify(image, 5);
  return predictions
    .filter((item) => item.probability >= 0.2)
    .map((item) => ({
      label: item.className.split(',')[0].trim(),
      probability: Number(item.probability.toFixed(3))
    }))
    .filter((item, index, all) => item.label && all.findIndex((other) => other.label === item.label) === index)
    .slice(0, 3);
}

export function resetVisionModelForTests(): void {
  modelPromise = null;
}
