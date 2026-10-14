// Preparación común de todos los tests del frontend.
import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();                // desmonta los componentes de cada test
  localStorage.clear();     // cada test arranca sin datos guardados
  document.documentElement.removeAttribute('style');
  document.documentElement.className = '';
});
