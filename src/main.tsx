import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';
import { inTelegram, tg } from './telegram';

async function bootstrap() {
  if (import.meta.env.DEV && !inTelegram) {
    const { setupMock } = await import('./dev/mock');
    setupMock();
  }

  if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('eruda')) {
    const { default: eruda } = await import('eruda');
    eruda.init();
  }

  try {
    tg.ready();
    tg.expand();
  } catch {
    // Вне Telegram вызов безопасен, но оборачиваем на всякий случай
  }

  const rootEl = document.getElementById('root');
  if (!rootEl) return;

  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void bootstrap();
