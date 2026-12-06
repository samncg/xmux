import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/global.css';
import App from './App';
import { useStore } from './lib/store';

// Dev-only handle for poking the camera and state from the browser console.
if (import.meta.env.DEV) (window as unknown as { xmux: typeof useStore }).xmux = useStore;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
