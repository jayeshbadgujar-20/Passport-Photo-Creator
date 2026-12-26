import { FilesetResolver, ImageSegmenter } from '@mediapipe/tasks-vision';
import { featherMask } from './background';

export const SELF_HOSTED_MODEL_PATH = '/models/selfie_segmenter.tflite';
export const SELF_HOSTED_WASM_DIR = '/models/wasm';

export interface CachedSegmentation {
  mask: Float32Array;
  width: number;
  height: number;
}

export type AiSegmentationStatus =
  | { state: 'idle' }
  | { state: 'loading' }
  | { state: 'ready' }
  | { state: 'unavailable'; reason: string };

let segmenterPromise: Promise<ImageSegmenter> | null = null;

async function getSegmenter(): Promise<ImageSegmenter> {
  if (!segmenterPromise) {
    segmenterPromise = (async () => {
      // Check that the self-hosted model exists before initializing WASM runtime.
      const modelCheck = await fetch(SELF_HOSTED_MODEL_PATH, { method: 'HEAD' });
      if (!modelCheck.ok) {
        throw new Error(
          `Self-hosted AI model not found at ${SELF_HOSTED_MODEL_PATH}. Using classic flood fill instead.`,
        );
      }

      const vision = await FilesetResolver.forVisionTasks(SELF_HOSTED_WASM_DIR);
      return ImageSegmenter.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: SELF_HOSTED_MODEL_PATH,
        },
        outputConfidenceMasks: true,
        outputCategoryMask: false,
        runningMode: 'IMAGE',
      });
    })();

    segmenterPromise.catch(() => {
      segmenterPromise = null;
    });
  }

  return segmenterPromise;
}

/**
 * Runs MediaPipe Image Segmenter once per photo and returns a feathered person mask
 * (0 = background, 1 = person). Falls back cleanly by throwing a descriptive error
 * when the self-hosted model is absent in `public/models/`.
 */
export async function segmentPersonOnce(imageElement: HTMLImageElement): Promise<CachedSegmentation> {
  const segmenter = await getSegmenter();
  const result = segmenter.segment(imageElement);
  const masks = result.confidenceMasks;
  if (!masks || masks.length === 0) {
    throw new Error('AI segmentation did not return a confidence mask.');
  }

  // selfie_segmenter returns [personConfidence] or [background, person].
  const personMaskObj = masks.length >= 2 ? masks[1] : masks[0];
  if (!personMaskObj) {
    throw new Error('Could not read person mask from AI segmenter.');
  }

  const raw = personMaskObj.getAsFloat32Array();
  const width = personMaskObj.width;
  const height = personMaskObj.height;
  const copy = new Float32Array(raw);
  const feathered = featherMask(copy, width, height);

  result.close();
  return { mask: feathered, width, height };
}
