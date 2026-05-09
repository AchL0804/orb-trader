// 连续亏损 ≥ 阈值 → Modal 弹窗
// 关闭后本会话内不再提醒；streak 数字变化（新增 loss）会重置 dismiss
import { useEffect, useState } from 'react';
import Modal from '../ui/Modal';

interface Props {
  streak: number;
  threshold: number;
}

export default function LossStreakAlert({ streak, threshold }: Props) {
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    setDismissed(false);
  }, [streak]);

  if (streak < threshold || dismissed) return null;

  return (
    <Modal open onClose={() => setDismissed(true)} title="连亏警告">
      <div className="space-y-4">
        <div className="flex items-baseline gap-2">
          <span className="text-bad text-5xl font-bold num">{streak}</span>
          <span className="text-white/65 text-base">连亏</span>
        </div>
        <p className="text-sm text-white/75 leading-relaxed">
          已经连续 {streak} 笔亏损交易。建议：
        </p>
        <ul className="text-sm text-white/65 space-y-1.5 ml-4 list-disc">
          <li>暂停交易 30 分钟以上</li>
          <li>翻看最近 N 笔的入场决策</li>
          <li>检查市场环境是否不利于 ORB 策略</li>
          <li>不要试图"扳回来"</li>
        </ul>
        <button
          onClick={() => setDismissed(true)}
          className="w-full py-3 bg-white/10 active:bg-white/15 rounded-xl text-sm font-medium"
        >
          我已知晓
        </button>
      </div>
    </Modal>
  );
}
