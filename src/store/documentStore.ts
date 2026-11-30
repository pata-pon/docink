import { create } from 'zustand';
import type { DocumentInfo } from '../types/annotation';

interface DocumentState {
  current: DocumentInfo | null;
  currentPage: number;
  zoom: number;
  setCurrent: (doc: DocumentInfo | null) => void;
  setPage: (n: number) => void;
  setZoom: (z: number) => void;
}

export const useDocumentStore = create<DocumentState>((set) => ({
  current: null,
  currentPage: 1,
  zoom: 1,
  setCurrent: (doc) => set({ current: doc, currentPage: 1, zoom: 1 }),
  setPage: (n) => set({ currentPage: n }),
  setZoom: (z) => set({ zoom: z }),
}));