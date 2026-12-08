import { useCallback, useState } from 'react';
import { FILE_TYPES, MAX_FILE_BASE64_CHARS, matchesSignature } from '../../shared/schemas';

type FileType = (typeof FILE_TYPES)[number];
export type UploadError = 'type' | 'size' | 'content';

interface UploadedFile {
  name: string;
  mimeType: FileType;
  dataBase64: string;
}

const isFileType = (type: string): type is FileType => (FILE_TYPES as readonly string[]).includes(type);

/** Reads a Blob as base64 without the data-URL prefix. */
function readAsBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(typeof reader.result === 'string' ? (reader.result.split(',')[1] ?? '') : '');
    };
    reader.onerror = () => {
      reject(new Error('Could not read the file.'));
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Holds one uploaded bill. Type, size and file signature are checked in the browser before anything is
 * sent; the server repeats the same checks.
 */
export function useFileUpload() {
  const [file, setFile] = useState<UploadedFile | null>(null);
  const [error, setError] = useState<UploadError | null>(null);

  const pick = useCallback(async (picked: File | undefined) => {
    setFile(null);
    setError(null);
    if (!picked) return;
    if (!isFileType(picked.type)) {
      setError('type');
      return;
    }
    const dataBase64 = await readAsBase64(picked);
    if (dataBase64.length > MAX_FILE_BASE64_CHARS) {
      setError('size');
      return;
    }
    const candidate = { name: picked.name, mimeType: picked.type, dataBase64 };
    if (!matchesSignature(candidate)) {
      setError('content');
      return;
    }
    setFile(candidate);
  }, []);

  return { file, error, pick };
}
