/**
 * @file Trang Kỹ năng ở thôn và Phường thị (phím G), kín màn hình, ba tab: Bộ kỹ năng (`LoadoutPanel`), Tiến hóa bằng Mảnh công pháp (`ManualParts`) và Yếu quyết (chưa làm).
 * `VillageHUD` mở, khung ở `GoodsScreen`.
 */
import { useState } from 'react';
import type { Strings } from '../data/locale';
import { MANUALS, type ManualSpellId } from '../data/manuals';
import type { EngineEvents, EventBus } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import { GoodsScreen } from './GoodsScreen';
import { LoadoutPanel } from './LoadoutDialog';
import { ManualAction, ManualDetail, ManualList } from './ManualParts';
import { Tabs } from './Tabs';

interface SkillsScreenProps {
  bus: EventBus;
  strings: Strings;
  kit: EngineEvents['loadout:change'];
  save: SaveData | null;
  onClose: () => void;
}

const TABS = ['kit', 'evolve', 'secret'] as const;
const PANEL_ID = 'skills-screen';

export function SkillsScreen({ bus, strings, kit, save, onClose }: SkillsScreenProps) {
  const text = strings.skillsPage;
  const [tab, setTab] = useState<(typeof TABS)[number]>('kit');
  const [picked, setPicked] = useState<ManualSpellId>(MANUALS.ready[0]);
  const isEvolve = tab === 'evolve';
  return (
    <GoodsScreen
      title={text.title} strings={strings} stones={save?.stones ?? 0} onClose={onClose} hint="G" closeKey="KeyG" isWide={!isEvolve}
      tabs={<Tabs tabs={TABS.map((id) => ({ id, label: text.tabs[id] }))} active={tab} label={text.title} panelId={PANEL_ID} onChange={setTab} />}
      detail={isEvolve && <ManualDetail strings={strings} save={save} picked={picked} />}
      action={isEvolve && <ManualAction bus={bus} strings={strings} save={save} picked={picked} />}
    >
      <div id={PANEL_ID} role="tabpanel" className="skills-panel" data-tab={tab}>
        {tab === 'kit' ? <LoadoutPanel bus={bus} strings={strings} kit={kit} isPractice={false} initialFocus="bag" />
          : isEvolve ? <ManualList strings={strings} save={save} picked={picked} onPick={setPicked} />
            : <p className="goods-note">{text.secretNote}</p>}
      </div>
    </GoodsScreen>
  );
}
