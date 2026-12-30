/**
 * @file Trang Thể Tu của bảng Nhân vật: thân người đứng (ảnh figure.webp), mỗi huyệt là một nút, khai mở tới đâu dây kinh mạch nổi và phát sáng tới đó.
 * Bên trái là bốn cấp thân thể, bên phải là huyệt đang xem và nút lớn. Luật ở engine/systems/BodyTree.ts, số liệu ở data/bodyTree.ts, chữ ở `body` trong locale.ts.
 * Dáng ở `.body-tree` trong global.css. Gửi `cmd:body-open` và `cmd:body-reset`.
 */
import { useState, type CSSProperties } from 'react';
import { BODY_NODE_CRIT, BODY_NODE_IDS, BODY_NODES, BODY_PERKS, BODY_TIER_IDS, BODY_TIERS, type BodyEffect, type BodyNodeId, type BodyPerkId, type BodyTierId } from '../data/bodyTree';
import type { Strings } from '../data/locale';
import type { StatId } from '../data/stats';
import type { EventBus } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import { StatIcon } from './upgradeIcons';
import { MeridianFloorAura, MeridianStatIcon, NodeUnlockedCheckIcon } from './CultivationAssets';
import { bodyModifiers, bodyPerks, bodyPoints, bodySpent, isBodyNodeReady, isVuongBody } from '../engine/systems/BodyTree';

interface BodyTreePanelProps {
  bus: EventBus;
  strings: Strings;
  save: SaveData | null;
}

const mirror = (x: number): number => 600 - x;
/** Huyệt đầu tiên mọc từ đáy chậu. Mọi toạ độ theo khung 600x1170 của figure.webp. */
const ROOT: readonly [number, number] = [300, 600];
const FIGURE = 'assets/ui/body/figure.webp';

/** Lạc mạch toả ra quanh mỗi huyệt, để mạch phủ khắp người. Vẽ nửa trái, huyệt nào cũng soi sang phải. */
const BRANCHES: Partial<Record<BodyNodeId, readonly string[]>> = {
  khi_hai: ['M300 530Q262 520 232 492', 'M300 530Q272 556 258 592'],
  hoan_khieu: ['M246 650Q214 690 218 760', 'M246 650Q272 710 262 800Q240 860 246 900'],
  tuc_tam_ly: ['M227 900Q206 950 208 1010', 'M227 900Q246 970 214 1060L190 1110'],
  dung_tuyen: ['M172 1128L140 1144M172 1128L156 1156M172 1128L188 1158'],
  trung_quan: ['M300 438Q258 430 232 392', 'M300 438Q262 456 240 500'],
  dan_trung: ['M300 316Q250 298 212 330', 'M300 316Q262 350 222 356', 'M300 360Q266 380 234 372'],
  kien_tinh: ['M176 296Q156 340 160 390', 'M176 296Q214 268 262 246'],
  khuc_tri: ['M112 456Q128 420 160 360', 'M112 456Q96 520 80 566'],
  lao_cung: ['M48 640L22 668M48 640L36 690M48 640L56 698M48 640L76 688M48 640L18 636'],
  an_duong: ['M300 128Q270 122 252 138', 'M300 128Q282 160 270 190L272 226'],
  bach_hoi: ['M300 44Q262 60 252 112', 'M300 44Q286 82 300 128'],
};
const PERCENT_PERKS = new Set(['dashCost', 'dashCooldown', 'guardDrain', 'knockback']);

/** Đường mạch từ huyệt cần trước tới huyệt này; huyệt đôi thì hai đường đối xứng. */
function veinsOf(id: BodyNodeId): string[] {
  const node = BODY_NODES[id];
  const from = node.requires ? BODY_NODES[node.requires as BodyNodeId] : null;
  const [px, py] = from ? [from.x, from.y] : ROOT;
  const bend = id.length % 2 ? 7 : -7;
  const path = (a: number, x: number): string => `M${a} ${py}Q${(a + x) / 2 + (py === node.y ? 0 : bend)} ${(py + node.y) / 2 + bend} ${x} ${node.y}`;
  return node.isPair ? [path(px, node.x), path(mirror(px), mirror(node.x))] : [path(px, node.x)];
}

const VEINS = Object.fromEntries(BODY_NODE_IDS.map((id) => [id, { main: veinsOf(id), twigs: BRANCHES[id] ?? [] }])) as Record<BodyNodeId, { main: string[]; twigs: readonly string[] }>;

export function describeBodyEffect(effect: BodyEffect, strings: Strings): string {
  if (effect.kind === 'none') return '';
  const key = effect.kind === 'stat' ? effect.stat : effect.perk;
  const value = effect.kind === 'stat' ? effect.add : effect.value;
  const shown = effect.kind === 'stat' || PERCENT_PERKS.has(key) ? Math.round(value * 100) : value;
  return strings.body.effects[key].replace('{value}', String(shown));
}

/** Huyệt khai mở sau cùng: vẽ to hơn, có khung thoi. */
const MAJOR_NODE = BODY_NODE_IDS[BODY_NODE_IDS.length - 1];
const MAJOR_SCALE = 1.35;
const TIP_WIDTH = 420;

/** Chí mạng chỉ có phần cộng thêm, một chữ số thập phân. */
const describeCrit = (value: number, strings: Strings): string =>
  strings.body.crit.replace('{value}', (value * 100).toLocaleString(strings.numberLocale, { maximumFractionDigits: 1 }));

type EffectKey = StatId | BodyPerkId;
/** Một dòng chỉ số: màu theo `key` (`[data-gear-stat]` và `[data-body-stat]` trong global.css). */
interface EffectLine { key: EffectKey; text: string }

/** Luật riêng của thân thể không phải chỉ số trang bị, nên mượn icon gần nghĩa nhất. */
const PERK_ICON: Record<BodyPerkId, StatId> = { dashCost: 'moveSpeed', dashCooldown: 'cooldown', guardDrain: 'finalReduce', parryRefund: 'spirit', knockback: 'resist' };
const isPerk = (key: EffectKey): key is BodyPerkId => key in PERK_ICON;

/** Chỉ số kèm icon, cùng màu với bên trang bị. */
function EffectStat({ line: { key, text } }: { line: EffectLine }) {
  return (
    <span className="gear-stat" data-gear-stat={isPerk(key) ? undefined : key} data-body-stat={isPerk(key) ? key : undefined}>
      <StatIcon id={isPerk(key) ? PERK_ICON[key] : key} />
      {text}
    </span>
  );
}

/** Gộp tác dụng của mọi huyệt đã mở, mỗi loại một dòng. */
function summarize(opened: readonly BodyNodeId[], strings: Strings): EffectLine[] {
  const lines: EffectLine[] = [];
  const stats = new Map<string, number>();
  for (const { stat, add } of bodyModifiers(opened)) stats.set(stat, (stats.get(stat) ?? 0) + (add ?? 0));
  for (const [stat, add] of stats) {
    lines.push({ key: stat as StatId, text: stat === 'critChance' ? describeCrit(add, strings) : describeBodyEffect({ kind: 'stat', stat: stat as 'maxHp' | 'spirit', add }, strings) });
  }
  const perks = bodyPerks(opened);
  for (const perk of BODY_PERKS) {
    if (perks[perk] > 0) lines.push({ key: perk, text: describeBodyEffect({ kind: 'perk', perk, value: perks[perk] }, strings) });
  }
  return lines;
}

export function BodyTreePanel({ bus, strings, save }: BodyTreePanelProps) {
  const text = strings.body;
  const opened = save?.bodyNodes ?? [];
  const next = BODY_NODE_IDS.find((id) => !opened.includes(id));
  const [picked, setPicked] = useState<BodyNodeId | null>(null);
  const [tier, setTier] = useState<BodyTierId>('vuong');
  const [isConfirming, setConfirming] = useState(false);
  /** Huyệt đang được rê chuột hoặc focus, để hiện chú thích. */
  const [hovered, setHovered] = useState<BodyNodeId | null>(null);
  const shown = picked ?? next ?? BODY_NODE_IDS[BODY_NODE_IDS.length - 1];
  const node = BODY_NODES[shown];
  const earned = save ? bodyPoints(save) : 0;
  const spent = bodySpent(opened);
  const left = earned - spent;
  const isFull = isVuongBody(opened);
  const isOpen = opened.includes(shown);
  const isReady = save !== null && isBodyNodeReady(save, shown);
  const spec = BODY_TIERS[tier];
  const isLockedByPath = (id: BodyNodeId): boolean => {
    const { requires } = BODY_NODES[id];
    return requires !== undefined && !opened.includes(requires as BodyNodeId);
  };
  const canOpen = (id: BodyNodeId): boolean => save !== null && isBodyNodeReady(save, id);
  /** Dòng nói rõ vì sao chưa mở được. */
  const isSealed = (id: BodyNodeId): boolean => BODY_NODES[id].needsFoundation === true && !save?.foundation;
  const isShut = (id: BodyNodeId): boolean => isLockedByPath(id) || isSealed(id);
  const reason = isOpen || isReady ? null : isLockedByPath(shown)
    ? text.needPrevious.replace('{node}', text.nodes[node.requires as BodyNodeId])
    : isSealed(shown) ? text.needFoundation : text.needPoints.replace('{count}', String(node.cost - left));
  const label = isReady ? text.open.replace('{cost}', String(node.cost)) : isShut(shown) ? text.notUnlocked : text.noPoints;
  const totals = summarize(opened, strings);
  const tipState = (id: BodyNodeId): string => (opened.includes(id) ? text.opened
    : canOpen(id) ? text.open.replace('{cost}', String(BODY_NODES[id].cost))
      : `${isShut(id) ? text.notUnlocked : text.noPoints} · ${BODY_NODES[id].cost} ${text.pointUnit}`);

  const show = (id: BodyNodeId): void => {
    setPicked(id);
    setTier('vuong');
  };

  return (
    <>
      <div className="body-tree">
        <p className="body-points">
          <span className="pill">{text.left} <b>{left}</b></span>
          <span className="pill">{text.spent} <b>{spent}</b> / {BODY_TIERS.vuong.at}</span>
          <button
            type="button" className="body-reset" aria-disabled={opened.length === 0}
            onBlur={() => setConfirming(false)}
            onClick={() => {
              if (opened.length === 0) return;
              if (isConfirming) {
                bus.emit('cmd:body-reset', {});
                setPicked(null);
              }
              setConfirming(!isConfirming);
            }}
          >{isConfirming ? text.resetConfirm : text.reset}</button>
        </p>
        <div className="body-columns">
          <nav className="body-tiers">
            {BODY_TIER_IDS.map((id) => {
              const { at, color, isLocked } = BODY_TIERS[id];
              return (
                <button key={id} type="button" className="body-tier" title={isLocked ? text.totalHint : undefined} aria-pressed={id === tier} style={{ '--tier': color } as CSSProperties} onClick={() => setTier(id)}>
                  <b>{text.tiers[id].name}</b>
                  <small>{isLocked ? `🔒 ${text.locked}` : text.tiers[id].grand}</small>
                  {!isLocked && spent >= at && <em className="body-done">✓ {text.complete}</em>}
                  <span className="body-bar"><i style={{ transform: `scaleX(${isLocked ? 0 : Math.min(1, spent / at)})` }} /></span>
                  <small>{isLocked ? text.total.replace('{at}', String(at)) : `${Math.min(spent, at)} / ${at}`}</small>
                </button>
              );
            })}
          </nav>
          <svg className="body-figure" viewBox="-10 -10 620 1190" role="group" aria-label={text.title} data-full={isFull || undefined}>
            <defs>
              <radialGradient id="body-light"><stop offset="0" stopColor="#f0c763" stopOpacity=".4" /><stop offset="1" stopColor="#f0c763" stopOpacity="0" /></radialGradient>
              <filter id="body-blur" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="9" /></filter>
            </defs>
            {isFull && <g className="body-halo"><ellipse cx="300" cy="580" rx="300" ry="590" fill="url(#body-light)" /></g>}
            <MeridianFloorAura className="meridian-floor" x="20" y="1065" width="560" height="172" />
            <image className="body-image" href={FIGURE} width="600" height="1170" />
            {BODY_NODE_IDS.map((id) => (
              <g key={id} className="body-vein" data-on={opened.includes(id) || undefined}>
                {VEINS[id].main.map((d) => (
                  <g key={d}><path className="dormant" d={d} /><path className="glow" d={d} /><path className="core" d={d} pathLength={100} /><path className="flow" d={d} /></g>
                ))}
                {VEINS[id].twigs.map((d) => (
                  <g key={d}>
                    <path className="dormant" d={d} /><path className="twig" d={d} />
                    <g transform="matrix(-1 0 0 1 600 0)"><path className="dormant" d={d} /><path className="twig" d={d} /></g>
                  </g>
                ))}
              </g>
            ))}
            {BODY_NODE_IDS.map((id) => {
              const { x, y, isPair } = BODY_NODES[id];
              const size = id === MAJOR_NODE ? MAJOR_SCALE : 1;
              return (
                <g
                  key={id} className="body-node" role="button" tabIndex={0} aria-pressed={id === shown}
                  aria-label={`${text.nodes[id]} · ${tipState(id)}`} data-on={opened.includes(id) || undefined} data-next={canOpen(id) || undefined}
                  onPointerEnter={() => setHovered(id)} onPointerLeave={() => setHovered(null)}
                  onFocus={() => setHovered(id)} onBlur={() => setHovered(null)}
                  onClick={() => show(id)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); show(id); } }}
                >
                  {(isPair ? [x, mirror(x)] : [x]).map((cx) => (
                    <g key={cx}>
                      <circle className="halo" cx={cx} cy={y} r={27 * size} />
                      {id === MAJOR_NODE && (
                        <>
                          <path className="frame" d={`M${cx} ${y - 36}L${cx + 36} ${y}L${cx} ${y + 36}L${cx - 36} ${y}Z`} />
                          <circle className="outer" cx={cx} cy={y} r={15 * size + 7} />
                        </>
                      )}
                      <circle className="ring" cx={cx} cy={y} r={15 * size} />
                      <circle className="dot" cx={cx} cy={y} r={6.5 * size} />
                      <circle className="hit" cx={cx} cy={y} r={27 * size} />
                    </g>
                  ))}
                </g>
              );
            })}
            {hovered && (() => {
              const { x, y } = BODY_NODES[hovered];
              // Sát đỉnh đầu thì chú thích nằm dưới huyệt.
              const top = y < 130 ? y + 46 : y - 130;
              return (
                <foreignObject x={Math.min(610 - TIP_WIDTH, Math.max(-10, x - TIP_WIDTH / 2))} y={top} width={TIP_WIDTH} height="110" pointerEvents="none">
                  <p className="body-tip"><b>{text.nodes[hovered]}</b><span>{tipState(hovered)}</span></p>
                </foreignObject>
              );
            })()}
          </svg>
        </div>
      </div>
      <aside className="stage-panel body-panel" aria-label={tier === 'vuong' ? text.nodes[shown] : text.tiers[tier].name}>
        <div className="stage-info">
          {tier === 'vuong' ? (
            <>
              <div>
                <p className="body-realm">{text.tiers.vuong.name} · {text.tiers.vuong.realm}</p>
                <h2 style={{ color: spec.color }}>{text.nodes[shown]}</h2>
              </div>
              <p className="body-effect">
                {node.effect.kind !== 'none' && (
                  <EffectStat line={{ key: node.effect.kind === 'stat' ? node.effect.stat : node.effect.perk, text: describeBodyEffect(node.effect, strings) }} />
                )}
                <EffectStat line={{ key: 'critChance', text: describeCrit(BODY_NODE_CRIT, strings) }} />
              </p>
              <p>{text.cost.replace('{cost}', String(node.cost))}</p>
            </>
          ) : (
            <div>
              <p className="body-realm">{text.tiers[tier].realm}</p>
              <h2 style={{ color: spec.color }}>{text.tiers[tier].name}</h2>
              <p>🔒 {text.locked}</p>
            </div>
          )}
          <section className="body-grand" style={{ borderColor: spec.color }}>
            <h3>{text.grandAt.replace('{at}', String(spec.at))}</h3>
            <b style={{ color: spec.color }}>{text.tiers[tier].grand}</b>
            <p>{text.tiers[tier].grandDesc}</p>
          </section>
          <p className="stage-note">{text.sources}</p>
          {tier === 'vuong' && (
            <section className="body-total">
              <h3><MeridianStatIcon />{text.totalTitle}</h3>
              {totals.length === 0 ? <p className="body-total-empty">{text.totalEmpty}</p> : (
                <ul>
                  {totals.map((line) => <li key={line.key}><EffectStat line={line} /></li>)}
                  {isFull && <li className="is-skill">{text.skill.replace('{name}', text.tiers.vuong.grand)}</li>}
                </ul>
              )}
            </section>
          )}
        </div>
        {tier === 'vuong' && (isOpen ? (
          <p className="body-badge"><NodeUnlockedCheckIcon />{text.opened}</p>
        ) : (
          <>
            {reason && <p className="body-reason">{reason}</p>}
            <button type="button" className="stage-enter body-open" aria-disabled={!isReady} onClick={() => { if (isReady) { bus.emit('cmd:body-open', { node: shown }); setPicked(null); } }}>{label}</button>
          </>
        ))}
      </aside>
    </>
  );
}
