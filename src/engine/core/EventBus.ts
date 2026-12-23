import type { CameraSettings } from '../../data/cameraConfig';
import type { Indicators } from '../systems/OffscreenTracker';
import type { CharacterState, CharacterSubState, PresetId, TriggerAction } from '../../data/characterConfig';
import type { UpgradeChoice } from '../../data/upgrades';
import type { WeaponId } from '../../data/weapons';

/**
 * Mọi thông điệp đi qua ranh giới engine/UI.
 * `cmd:*` đi từ UI -> engine; còn lại đi từ engine -> UI.
 */
export interface EngineEvents {
  /** Rời rạc: chỉ gửi khi trạng thái hoặc sub-state thay đổi. */
  'state:change': { state: CharacterState; subState: CharacterSubState; previous: CharacterState };
  'hp:change': { hp: number; maxHp: number };
  'combo:change': { count: number };
  'preset:change': { preset: PresetId };
  'mute:change': { muted: boolean };
  'timescale:change': { value: number };
  'dummy:change': { isActive: boolean; isAttackEnabled: boolean };
  /** `wave` đếm từ 1; bằng 0 là chưa có đợt nào. */
  'horde:change': { isEnabled: boolean; wave: number };
  /** Cấp 0 là chưa có vũ khí đó. */
  'progress:change': { level: number; weapons: Readonly<Record<WeaponId, number>> };
  /** Khác null là game đang dừng ở trạng thái LEVEL_UP, chờ `cmd:upgrade`. `turn` tăng sau mỗi lần bốc thẻ. */
  'levelup:change': { level: number; turn: number; choices: readonly UpgradeChoice[] } | null;
  'pause:change': { isPaused: boolean };
  'camera:change': CameraSettings;
  'fog:change': { isEnabled: boolean };
  /** Liên tục: giới hạn khoảng 12 Hz. Ghi vào DOM qua ref, không dùng React state. */
  telemetry: {
    progress: number;
    fps: number;
    drawCalls: number;
    activeLoops: number;
    enemies: number;
    kills: number;
    xp: number;
    xpNeeded: number;
    /** Hồi chiêu: số giây còn lại, và phần còn lại 0..1. */
    skillCooldown: number;
    skillCooldownRatio: number;
    dashCooldown: number;
    dashCooldownRatio: number;
    /** Linh lực của trận hộ thân, 0..1. */
    guard: number;
    isGuardBroken: boolean;
  };

  /** Liên tục, cùng nhịp với `telemetry`: hướng của quái ngoài khung hình. */
  indicators: Indicators;

  'cmd:trigger': { action: TriggerAction };
  'cmd:preset': { preset: PresetId };
  'cmd:mute': { muted: boolean };
  'cmd:timescale': { value: number };
  /** Chỉ cần gửi phần muốn đổi. */
  'cmd:dummy': { isActive?: boolean; isAttackEnabled?: boolean };
  'cmd:horde': { isEnabled: boolean };
  /** Thả ngay một lượng lớn quái để thử tải. */
  'cmd:horde-burst': { count: number };
  /** Chọn thẻ thứ `index`, đếm từ 0. Không có tác dụng khi game không chờ chọn. */
  'cmd:upgrade': { index: number };
  /** Tạm dừng hoặc chạy tiếp. Đang chọn thẻ lên cấp thì lệnh dừng không có tác dụng. */
  'cmd:pause': { isPaused: boolean };
  /** Cộng đủ XP để lên một cấp, dùng để thử. */
  'cmd:level-up': Record<string, never>;
  /** Chỉ cần gửi những thông số muốn đổi. */
  'cmd:camera': Partial<CameraSettings>;
  'cmd:fog': { isEnabled: boolean };
}

export type EventName = keyof EngineEvents;
type Handler<K extends EventName> = (payload: EngineEvents[K]) => void;

/**
 * Pub/sub nhỏ có kiểu. Payload cuối của mỗi sự kiện engine được ghi nhớ, nên component đăng ký
 * với `replay` sau khi engine đã chạy vẫn nhận được giá trị hiện tại.
 */
export class EventBus {
  private readonly handlers = new Map<EventName, Set<Handler<never>>>();
  private readonly last = new Map<EventName, unknown>();

  /** Đăng ký nhận sự kiện. Trả về hàm huỷ đăng ký, nên có thể return thẳng từ `useEffect`. */
  on<K extends EventName>(name: K, handler: Handler<K>, options?: { replay?: boolean }): () => void {
    let set = this.handlers.get(name);
    if (!set) this.handlers.set(name, (set = new Set()));
    set.add(handler as Handler<never>);
    if (options?.replay && this.last.has(name)) handler(this.last.get(name) as EngineEvents[K]);
    return () => {
      set.delete(handler as Handler<never>);
    };
  }

  emit<K extends EventName>(name: K, payload: EngineEvents[K]): void {
    if (!name.startsWith('cmd:')) this.last.set(name, payload);
    this.handlers.get(name)?.forEach((handler) => (handler as Handler<K>)(payload));
  }
}
