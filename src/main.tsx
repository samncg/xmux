import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Fonts are bundled so the Android app works offline. Chinese text falls back to the system's Noto CJK.
import '@fontsource/instrument-sans/400.css';
import '@fontsource/instrument-sans/500.css';
import '@fontsource/instrument-sans/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './styles/global.css';
import { initNative } from './lib/native';
import App from './App';
import { useStore } from './lib/store';

// Dev-only handle for poking the camera and state from the browser console.
if (import.meta.env.DEV || import.meta.env.MODE === 'android-debug') (window as unknown as { xmux: typeof useStore }).xmux = useStore;

initNative();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
