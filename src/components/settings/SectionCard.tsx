import { ReactNode } from 'react';

interface Props {
  title: string;
  description?: string;
  children: ReactNode;
}

export default function SectionCard({ title, description, children }: Props) {
  return (
    <section className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-4 space-y-3">
      <header>
        <h3 className="text-xs uppercase tracking-wider text-white/55">
          {title}
        </h3>
        {description && (
          <p className="text-[11px] text-white/40 mt-0.5 leading-snug">
            {description}
          </p>
        )}
      </header>
      {children}
    </section>
  );
}
