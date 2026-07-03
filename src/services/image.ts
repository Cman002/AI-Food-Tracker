import * as ImageManipulator from 'expo-image-manipulator';
import { File, Directory, Paths } from 'expo-file-system';

const MAX_EDGE = 1024;
const JPEG_QUALITY = 0.7;

export interface ProcessedImage {
  uri: string;
  base64: string;
}

/**
 * Resize to max 1024px on the long edge, compress to JPEG q0.7, and return both
 * the file URI and a base64 string ready for the AI request.
 */
export async function processForAnalysis(
  sourceUri: string,
): Promise<ProcessedImage> {
  const result = await ImageManipulator.manipulateAsync(
    sourceUri,
    [{ resize: { width: MAX_EDGE } }],
    {
      compress: JPEG_QUALITY,
      format: ImageManipulator.SaveFormat.JPEG,
      base64: true,
    },
  );
  return { uri: result.uri, base64: result.base64 ?? '' };
}

/**
 * Persist a compressed copy of a photo into the app's documents dir so it
 * survives the cache being cleared. Returns the permanent URI.
 */
export async function persistPhoto(sourceUri: string): Promise<string> {
  const compressed = await ImageManipulator.manipulateAsync(
    sourceUri,
    [{ resize: { width: MAX_EDGE } }],
    { compress: JPEG_QUALITY, format: ImageManipulator.SaveFormat.JPEG },
  );
  const dir = new Directory(Paths.document, 'meals');
  if (!dir.exists) dir.create({ intermediates: true });
  const src = new File(compressed.uri);
  const dest = new File(dir, `${Date.now()}.jpg`);
  src.copy(dest);
  return dest.uri;
}

export async function persistWeightPhoto(sourceUri: string): Promise<string> {
  const compressed = await ImageManipulator.manipulateAsync(
    sourceUri,
    [{ resize: { width: MAX_EDGE } }],
    { compress: JPEG_QUALITY, format: ImageManipulator.SaveFormat.JPEG },
  );
  const dir = new Directory(Paths.document, 'weights');
  if (!dir.exists) dir.create({ intermediates: true });
  const src = new File(compressed.uri);
  const dest = new File(dir, `${Date.now()}.jpg`);
  src.copy(dest);
  return dest.uri;
}

/** Best-effort delete of a stored photo file. */
export async function deletePhoto(uri: string | null): Promise<void> {
  if (!uri || !uri.startsWith('file')) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // ignore
  }
}
