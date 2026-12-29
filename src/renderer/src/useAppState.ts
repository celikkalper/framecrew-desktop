import { useEffect, useLayoutEffect, useState } from 'react';
import type { AppState } from '../../shared/appState';
import { wear } from '../../shared/looks';

export function useAppState(): AppState | null {
  const [state, setState] = useState<AppState | null>(null);
  useEffect(() => {
    void window.desktop.getState().then(setState);
    return window.desktop.onState(setState);
  }, []);
  useLayoutEffect(() => { if (state) { const root = document.documentElement; root.lang = state.lang; root.dataset.time = state.time; wear(root.style, state.look, state.time); } }, [state]);
  return state;
}
