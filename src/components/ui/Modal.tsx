import { ReactNode, useEffect } from 'react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
}

export default function Modal({ open, onClose, title, children }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div
        className="absolute inset-0 bg-black/65 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />
      <div className="relative w-full sm:max-w-sm bg-bg-800/95 backdrop-blur-xl border border-white/10 rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl safe-bottom max-h-[88vh] overflow-y-auto">
        {title && (
          <header className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold">{title}</h2>
            <button
              onClick={onClose}
              className="w-8 h-8 -mr-1 -mt-1 rounded-full text-white/60 active:bg-white/10 flex items-center justify-center"
              aria-label="关闭"
            >
              ×
            </button>
          </header>
        )}
        {children}
      </div>
    </div>
  );
}
