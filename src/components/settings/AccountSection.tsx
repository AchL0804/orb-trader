// 账户与基础风险参数
import NumberInput from '../ui/NumberInput';
import SectionCard from './SectionCard';
import { useSettings } from '../../hooks/useSettings';

export default function AccountSection() {
  const [settings, setSettings] = useSettings();
  return (
    <SectionCard title="账户与基础参数">
      <NumberInput
        label="账户资金"
        prefix="$"
        value={settings.accountUsd}
        onChange={(v) =>
          setSettings((p) => ({
            ...p,
            accountUsd: typeof v === 'number' && v > 0 ? v : p.accountUsd
          }))
        }
      />
      <div className="grid grid-cols-2 gap-3">
        <NumberInput
          label="默认风险"
          hint="0.1 – 5"
          suffix="%"
          step={0.5}
          min={0.1}
          max={5}
          value={settings.riskPercent}
          onChange={(v) =>
            setSettings((p) => ({
              ...p,
              riskPercent: typeof v === 'number' ? v : p.riskPercent
            }))
          }
        />
        <NumberInput
          label="默认盈亏比"
          hint="1 – 5"
          suffix=":1"
          step={0.5}
          min={1}
          max={5}
          value={settings.rewardRatio}
          onChange={(v) =>
            setSettings((p) => ({
              ...p,
              rewardRatio: typeof v === 'number' ? v : p.rewardRatio
            }))
          }
        />
      </div>
      <NumberInput
        label="USD → HKD 汇率"
        hint="默认 7.85"
        step={0.01}
        min={7}
        max={8.5}
        value={settings.hkdRate}
        onChange={(v) =>
          setSettings((p) => ({
            ...p,
            hkdRate: typeof v === 'number' && v > 0 ? v : p.hkdRate
          }))
        }
      />
    </SectionCard>
  );
}
