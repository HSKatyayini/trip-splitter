import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { createAppStore } from './store';
import { loadTripState, saveTripState } from './store/persistence';
import './index.css';

// Persistence lives here, next to store creation: components and reducers never touch localStorage.
const store = createAppStore({ trip: loadTripState() });
store.subscribe(() => saveTripState(store.getState().trip));

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Root element not found');

createRoot(rootElement).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  </StrictMode>,
);
