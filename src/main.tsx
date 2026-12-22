import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Register lightweight offline service worker for PWA readiness
if (typeof window !== 'undefined' && 'serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // ignore service worker registration errors in restricted iframes
    });
  });
}

createRoot(document.getElementById('root')!).render(<App />);
