'use client';
import { create } from 'zustand';

type Settings = {
  fontScale: 1 | 1.15 | 1.3;
  reduceMotion: boolean;
  setFontScale: (v: Settings['fontScale']) => void;
  setReduceMotion: (v: boolean) => void;
  hydrate: () => void;
};

const KEY = 'yellvoice.settings.v1';

function persist(s: Pick<Settings, 'fontScale' | 'reduceMotion'>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* 保存できなくても動作は続ける */
  }
}

export const useSettings = create<Settings>((set, get) => ({
  fontScale: 1,
  reduceMotion: false,
  setFontScale: (fontScale) => {
    set({ fontScale });
    persist({ fontScale, reduceMotion: get().reduceMotion });
  },
  setReduceMotion: (reduceMotion) => {
    set({ reduceMotion });
    persist({ fontScale: get().fontScale, reduceMotion });
  },
  hydrate: () => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? '{}');
      const fontScale = [1, 1.15, 1.3].includes(v.fontScale) ? v.fontScale : 1;
      set({ fontScale, reduceMotion: v.reduceMotion === true });
    } catch {
      /* noop */
    }
  },
}));
