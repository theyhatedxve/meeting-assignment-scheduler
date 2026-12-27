import { File } from 'expo-file-system';

const MAX_IMPORT_BYTES = 20 * 1024 * 1024;
const PDF_MAGIC = [37, 80, 68, 70, 45]; // %PDF-

/**
 * Reads a user-picked DocumentPicker file as UTF-8 text via React Native's
 * ContentResolver-backed fetch, avoiding expo-file-system READ permission errors
 * on Android content:// and cache URIs.
 */
export async function readPickedFileText(uri: string): Promise<string> {
  try {
    const response = await fetch(uri);
    return await response.text();
  } catch {
    return new File(uri).text();
  }
}

export async function readPickedFileBytes(uri: string): Promise<Uint8Array> {
  let bytes: Uint8Array;
  try {
    const response = await fetch(uri);
    const buffer = await response.arrayBuffer();
    bytes = new Uint8Array(buffer);
  } catch {
    bytes = await new File(uri).bytes();
  }
  if (bytes.length === 0 || bytes.length > MAX_IMPORT_BYTES) {
    throw new Error('Selected file is empty or exceeds the 20 MB limit.');
  }
  return bytes;
}

/**
 * Reads a user-picked PDF file into bytes, verifies size & %PDF- header,
 * and decodes safely as latin1/utf-8 text for stream parsing.
 */
export async function readValidatedPdfText(uri: string): Promise<string> {
  let bytes: Uint8Array;
  try {
    const response = await fetch(uri);
    const buffer = await response.arrayBuffer();
    bytes = new Uint8Array(buffer);
  } catch {
    bytes = await new File(uri).bytes();
  }

  if (bytes.length < 5 || bytes.length > MAX_IMPORT_BYTES) {
    throw new Error('Selected PDF file is invalid or exceeds the 20 MB limit.');
  }

  const validHeader = PDF_MAGIC.every((b, idx) => bytes[idx] === b);
  if (!validHeader) {
    throw new Error('This file is not a valid PDF workbook.');
  }

  let out = '';
  const chunkSize = 32_768;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    out += String.fromCharCode(...slice);
  }
  return out;
}
