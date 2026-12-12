import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Recover once when a deployment replaces a lazy-loaded chunk while an old
// document is still open in the browser (Vite emits this on preload failure).
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  const key = 'seba:last-chunk-recovery';
  const previous = Number(sessionStorage.getItem(key) || 0);
  if (Date.now() - previous > 30_000) {
    sessionStorage.setItem(key, String(Date.now()));
    window.location.reload();
  } else {
    console.error('Lazy-loaded module is still unavailable after automatic recovery.');
  }
});

createRoot(document.getElementById('root')!).render(<App />);
