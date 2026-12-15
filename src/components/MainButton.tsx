import { useEffect, useRef } from 'react';
import { inTelegram, tg } from '../telegram';

export interface MainButtonProps {
  text: string;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
}

/**
 * Нативная нижняя кнопка Telegram (MainButton / BottomButton).
 * Вне Telegram рисует фиксированную HTML-кнопку для локальной разработки.
 */
export function MainButton({
  text,
  onClick,
  disabled = false,
  loading = false,
}: MainButtonProps) {
  const cbRef = useRef(onClick);
  cbRef.current = onClick;

  useEffect(() => {
    if (!inTelegram) return;
    const mb = tg.MainButton;
    const handler = () => {
      cbRef.current();
    };
    mb.onClick(handler);
    return () => {
      mb.offClick(handler);
      mb.hideProgress();
      mb.hide();
    };
  }, []);

  useEffect(() => {
    if (!inTelegram) return;
    const mb = tg.MainButton;
    mb.setParams({
      text,
      is_visible: true,
      is_active: !disabled && !loading,
    });
    if (loading) {
      mb.showProgress(true);
    } else {
      mb.hideProgress();
    }
  }, [text, disabled, loading]);

  if (inTelegram) {
    return null;
  }

  return (
    <div className="fallback-main-btn-wrap">
      <button
        type="button"
        className="fallback-main-btn"
        disabled={disabled || loading}
        onClick={() => cbRef.current()}
      >
        {loading ? 'Подождите…' : text}
      </button>
    </div>
  );
}
