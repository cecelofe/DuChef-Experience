import { Platform } from 'react-native';

/**
 * Save a generated text file. On web it triggers a real download; on native it
 * opens the system share sheet. No file is uploaded anywhere.
 */
export async function saveTextFile(
  filename: string,
  content: string,
  mimeType: string
): Promise<'downloaded' | 'shared' | 'unavailable'> {
  if (Platform.OS === 'web') {
    try {
      const globalAny = globalThis as unknown as {
        document?: Document;
        Blob?: typeof Blob;
        URL?: typeof URL;
      };
      if (!globalAny.document || !globalAny.Blob || !globalAny.URL) return 'unavailable';
      const blob = new globalAny.Blob([content], { type: mimeType });
      const url = globalAny.URL.createObjectURL(blob);
      const anchor = globalAny.document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      globalAny.document.body.appendChild(anchor);
      anchor.click();
      globalAny.document.body.removeChild(anchor);
      globalAny.URL.revokeObjectURL(url);
      return 'downloaded';
    } catch {
      return 'unavailable';
    }
  }
  try {
    const { Share } = await import('react-native');
    await Share.share({ message: content, title: filename });
    return 'shared';
  } catch {
    return 'unavailable';
  }
}

/** Local file picker for validated imports. Web only; no upload occurs. */
export async function pickTextFile(accept = 'application/json'): Promise<{
  name: string;
  text: string;
} | null> {
  if (Platform.OS !== 'web') return null;
  const globalAny = globalThis as unknown as {
    document?: Document;
    FileReader?: typeof FileReader;
  };
  if (!globalAny.document || !globalAny.FileReader) return null;
  return new Promise((resolve) => {
    const input = globalAny.document!.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.style.display = 'none';
    const cleanup = () => input.remove();
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        cleanup();
        resolve(null);
        return;
      }
      const reader = new globalAny.FileReader!();
      reader.onload = () => {
        cleanup();
        resolve({ name: file.name, text: String(reader.result ?? '') });
      };
      reader.onerror = () => {
        cleanup();
        resolve(null);
      };
      reader.readAsText(file);
    };
    globalAny.document!.body.appendChild(input);
    input.click();
  });
}
