import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/cinzel/600.css';
import '@fontsource/cinzel/700.css';
import '@fontsource-variable/commissioner';
import '@fontsource/b612-mono/400.css';
import './styles/index.css';
import App from './App';
import { PassportProvider } from './state/store';
import { ToastProvider } from './components/Shell';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PassportProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </PassportProvider>
  </StrictMode>,
);
