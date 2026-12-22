import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App.tsx';
import { aplicarTema, temaGuardado } from './app/tema.ts';
import './estilos.css';

aplicarTema(temaGuardado());

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
