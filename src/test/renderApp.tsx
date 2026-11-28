import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { App } from '../App';
import { sampleTripState } from '../data/sampleState';
import { createAppStore } from '../store';
import type { TripState } from '../types';

export function renderApp(route = '/', trip: TripState = sampleTripState) {
  const store = createAppStore({ trip });
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[route]}>
        <App />
      </MemoryRouter>
    </Provider>,
  );
  return { store };
}
