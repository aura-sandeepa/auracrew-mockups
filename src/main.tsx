import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/ibm-plex-sans';
import '@fontsource/ibm-plex-mono/400.css';
import { LucideProvider } from 'lucide-react';
import './index.css';
import { App } from './App';
import { Board } from './Board';

const BASE = import.meta.env.BASE_URL;

// The board sits outside the router: each of its frames runs its own MemoryRouter.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* One line weight for every icon. Small ticks and crosses set their own. */}
    <LucideProvider strokeWidth={1.75}>
      {[BASE, BASE.slice(0, -1)].includes(window.location.pathname) ? <Board /> : <BrowserRouter basename={BASE}><App /></BrowserRouter>}
    </LucideProvider>
  </StrictMode>,
);
