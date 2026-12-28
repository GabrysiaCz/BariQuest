import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '@fontsource-variable/fraunces';
import '@fontsource-variable/manrope';
import 'leaflet/dist/leaflet.css';
import './utils/leafletSetup';
import './index.css';

import App from './App';
import { registerServiceWorker } from './pwa';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

registerServiceWorker();
