import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { inTelegram, tg } from '../telegram';

/**
 * Включает нативную кнопку «Назад» в шапке Telegram на внутренних экранах.
 */
export function useBackButton(fallbackTo = '/'): void {
  const navigate = useNavigate();

  useEffect(() => {
    if (!inTelegram) return;
    const handleBack = () => {
      if (window.history.length > 1) {
        navigate(-1);
      } else {
        navigate(fallbackTo, { replace: true });
      }
    };
    tg.BackButton.show();
    tg.BackButton.onClick(handleBack);
    return () => {
      tg.BackButton.offClick(handleBack);
      tg.BackButton.hide();
    };
  }, [navigate, fallbackTo]);
}
