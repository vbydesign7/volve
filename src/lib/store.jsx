// Single app store: React Context around the reducer in state.js, saved to localStorage.
// All reads and writes go through here, so Phase 2 can swap localStorage for a REST API (Express + MongoDB)
// without touching the screens. See Technical Design → ADR-002.
import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { buildSampleData } from './seed.js';
import { reducer, load, setSampleBuilder, STORAGE_KEY } from './state.js';

setSampleBuilder(buildSampleData);
export * from './state.js';

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked: the app keeps working in memory */
    }
  }, [state]);
  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

