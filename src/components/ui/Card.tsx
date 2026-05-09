import { ReactNode } from 'react';

interface CardProps {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  padded?: boolean;
}

export default function Card({
  title,
  action,
  children,
  className = '',
  padded = true
}: CardProps) {
  return (
    <section
      className={`bg-white/[0.04] border border-white/[0.08] rounded-2xl shadow-[0_1px_0_0_rgba(255,255,255,0.04)_inset] ${
        padded ? 'p-4' : ''
      } ${className}`}
    >
      {(title || action) && (
        <header className={`flex items-center justify-between ${padded ? 'mb-3' : 'p-4 pb-2'}`}>
          {title && <h2 className="text-sm font-semibold text-white/85">{title}</h2>}
          {action && <div className="text-xs text-white/60">{action}</div>}
        </header>
      )}
      {children}
    </section>
  );
}
