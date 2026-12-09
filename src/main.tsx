import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './shared/design-tokens/tokens.css';
import { App } from './app/App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('No se encontro el nodo #root para montar TheOffice.');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
