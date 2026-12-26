import { useEffect, useState } from 'react';
import type { AppState } from '../../shared/appState';

export function useAppState(): AppState | null {
  const [state, setState] = useState<AppState | null>(null);
  useEffect(() => {
    void window.desktop.getState().then(setState);
    return window.desktop.onState(setState);
  }, []);
  useEffect(() => { if (state) { document.documentElement.lang = state.lang; document.documentElement.dataset.time = state.time; } }, [state]);
  return state;
}
