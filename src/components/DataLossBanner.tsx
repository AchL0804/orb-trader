// 启动时检测 localStorage 是否为空 → 提示用户从 JSON 恢复
// 一次会话内可关闭（sessionStorage 标记）；导入成功后自动消失
import { useEffect, useRef, useState } from 'react';
import { applyImportBundle } from '../lib/exportImport';
import { isStorageEmpty } from '../lib/storage';

const DISMISSED_KEY = 'orb-data-loss-dismissed';

export default function DataLossBanner() {
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const empty = isStorageEmpty();
    let dismissed = false;
    try {
      dismissed = sessionStorage.getItem(DISMISSED_KEY) === '1';
    } catch {
      /* sessionStorage 在某些隐私模式下不可用 */
    }
    if (empty && !dismissed) setShow(true);
  }, []);

  if (!show) return null;

  const onPickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const text = await f.text();
      const json = JSON.parse(text);
      const r = applyImportBundle(json);
      if (r.ok) {
        setMsg({
          tone: 'ok',
          text: `已恢复 ${r.imported?.trades ?? 0} 笔交易`
        });
        window.setTimeout(() => setShow(false), 2000);
      } else {
        setMsg({ tone: 'bad', text: r.message });
      }
    } catch {
      setMsg({ tone: 'bad', text: 'JSON 解析失败' });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const dismiss = () => {
    try {
      sessionStorage.setItem(DISMISSED_KEY, '1');
    } catch {
      /* noop */
    }
    setShow(false);
  };

  return (
    <div className="bg-warn/10 border-b border-warn/30 px-4 py-2.5 flex items-start gap-2">
      <svg
        viewBox="0 0 16 16"
        className="w-4 h-4 text-warn flex-none mt-0.5"
        fill="currentColor"
      >
        <path d="M8 1.5l7 12.5H1L8 1.5z" />
      </svg>
      <div className="flex-1 text-xs text-warn/95 leading-snug">
        未检测到本地数据。如果之前导出过备份，
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="underline font-semibold ml-0.5 active:opacity-70"
        >
          导入 JSON 恢复
        </button>
        ；否则可以
        <button
          type="button"
          onClick={dismiss}
          className="underline ml-0.5 text-warn/65 active:opacity-70"
        >
          直接开始记录
        </button>
        。
        {msg && (
          <span
            className={`block mt-1 ${
              msg.tone === 'ok' ? 'text-ok' : 'text-bad'
            }`}
          >
            {msg.text}
          </span>
        )}
      </div>
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        onChange={onPickFile}
        className="hidden"
      />
      <button
        type="button"
        onClick={dismiss}
        aria-label="关闭"
        className="text-warn/55 active:text-warn -mt-0.5 -mr-1 px-1 text-lg leading-none"
      >
        ×
      </button>
    </div>
  );
}
