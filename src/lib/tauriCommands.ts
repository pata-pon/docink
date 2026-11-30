import { invoke } from '@tauri-apps/api/core';

export interface DocumentPayload {
  name: string;
  path: string;
  extension: string;
  size: number;
  data_base64: string;
}

export function base64ToBlob(base64: string, mime: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export async function pickDocument(): Promise<DocumentPayload | null> {
  return invoke<DocumentPayload | null>('pick_document');
}

export async function readDocument(path: string): Promise<DocumentPayload> {
  return invoke<DocumentPayload>('read_document', { path });
}

export async function hasLibreOffice(): Promise<boolean> {
  return invoke<boolean>('has_libreoffice');
}

export async function convertDocxToPdf(path: string): Promise<DocumentPayload> {
  return invoke<DocumentPayload>('convert_docx_to_pdf', { inputPath: path });
}

export async function pickSavePath(defaultName: string): Promise<string | null> {
  return invoke<string | null>('pick_save_path', { defaultName });
}

export async function pickJsonFile(): Promise<DocumentPayload | null> {
  return invoke<DocumentPayload | null>('pick_json_file');
}

export async function saveTextFile(path: string, content: string): Promise<void> {
  await invoke('save_text_file', { path, content });
}

export async function saveBinaryFile(path: string, base64: string): Promise<void> {
  await invoke('save_binary_file', { path, dataBase64: base64 });
}