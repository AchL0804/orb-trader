// 底部 4 Tab Bar，固定在屏幕底部，含 iOS 安全区
import { ReactNode } from 'react';

export type TabKey = 'calculator' | 'journal' | 'stats' | 'settings';

interface TabDef {
  key: TabKey;
  label: string;
  icon: ReactNode;
}

const I = {
  calculator: (
    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M8 7h8M8 11.5h2M13 11.5h3M8 15h2M13 15h3M8 18.5h2M13 18.5h3" />
    </svg>
  ),
  journal: (
    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 4a1 1 0 0 1 1-1h11a2 2 0 0 1 2 2v15a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4z" />
      <path d="M9 7h6M9 11h6M9 15h4" />
    </svg>
  ),
  stats: (
    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </svg>
  ),
  settings: (
    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1A2 2 0 1 1 4.3 17l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1A2 2 0 1 1 7 4.3l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1A2 2 0 1 1 19.7 7l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </svg>
  )
};

const TABS: TabDef[] = [
  { key: 'calculator', label: '计算器', icon: I.calculator },
  { key: 'journal', label: '日记', icon: I.journal },
  { key: 'stats', label: '统计', icon: I.stats },
  { key: 'settings', label: '设置', icon: I.settings }
];

export default function TabBar({
  value,
  onChange
}: {
  value: TabKey;
  onChange: (k: TabKey) => void;
}) {
  return (
    <nav className="fixed bottom-0 inset-x-0 z-30 bg-bg-900/85 backdrop-blur-xl border-t border-white/10 safe-bottom">
      <ul className="grid grid-cols-4">
        {TABS.map((t) => {
          const active = value === t.key;
          return (
            <li key={t.key}>
              <button
                type="button"
                onClick={() => onChange(t.key)}
                className={`w-full pt-2 pb-1.5 flex flex-col items-center gap-0.5 transition-colors ${
                  active ? 'text-accent' : 'text-white/55 active:text-white/80'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                {t.icon}
                <span className="text-[11px] font-medium tracking-wide">{t.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
