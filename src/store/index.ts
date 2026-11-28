import { combineReducers, configureStore } from '@reduxjs/toolkit';
import tripReducer from './tripSlice';

const rootReducer = combineReducers({ trip: tripReducer });

export type RootState = ReturnType<typeof rootReducer>;

export function createAppStore(preloadedState?: RootState) {
  return configureStore({ reducer: rootReducer, preloadedState });
}

export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = AppStore['dispatch'];
