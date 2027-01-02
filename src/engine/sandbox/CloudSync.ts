/**
 * @file Tài khoản và đồng bộ ô lưu với Supabase. Đã đăng nhập thì tài khoản là bản chính: game dùng kho ô lưu riêng của tài khoản (`SaveStore.useAccount`), trình duyệt chỉ giữ bản tạm để mất mạng không mất tiến trình.
 * Đăng xuất thì về ô khách; đăng ký mới nhận bản chép của ô khách.
 * Đồng bộ lúc mở game, lúc đăng nhập, vài giây sau khi ô lưu đổi, khi về menu, khi ẩn tab và khi có mạng lại. Bản trên mạng chỉ được ghi xuống máy khi đang ở menu.
 * Đồng bộ xong thì gửi thành tích lên bảng xếp hạng (`Ranking`), và tải bảng khi có `cmd:leaderboard`.
 * Luật từng ô ở `cloudPlan`, gọi mạng ở `cloudApi`. Giao diện là `AccountDialog`, qua `account:change` và các lệnh `cmd:account-*`, `cmd:cloud-*`. `SandboxEngine` tạo.
 */
import { version } from '../../../package.json';
import type { LeaderboardId } from '../../data/leaderboard';
import { SAVE_SLOTS } from '../../data/settings';
import * as api from '../core/cloudApi';
import { planSlot } from '../core/cloudPlan';
import type { CloudAccount, CloudChoice, CloudConflict, EventBus, Leaderboard } from '../core/EventBus';
import type { SaveData, SaveStore } from '../core/SaveStore';
import { standingOf } from '../systems/Ranking';

const SESSION_NOTE = 'cloud-session';
const SYNC_NOTE = 'cloud-sync';
/** Gom các lần ghi liên tiếp thành một lần đẩy. */
const PUSH_DELAY_MS = 3000;

export interface CloudSyncContext {
  bus: EventBus;
  saves: SaveStore;
  /** Đang ở menu, nên đổi ô lưu dưới chân game được. */
  canApply: () => boolean;
  /** Vừa ghi bản trên mạng xuống máy: đọc lại ô đang dùng. */
  onApplied: () => void;
}

/** Những gì máy nhớ về lần đồng bộ gần nhất của một tài khoản. */
interface SyncNote {
  base: (string | null)[];
  deleted: boolean[];
  syncedAt: number | null;
}

interface CloudData {
  app: string;
  slots: (string | null)[];
}

const slotList = <T>(value: T): T[] => Array.from({ length: SAVE_SLOTS }, () => value);
const syncNoteName = (userId: string): string => `${SYNC_NOTE}:${userId}`;
const emptyNote = (): SyncNote => ({ base: slotList(null), deleted: slotList(false), syncedAt: null });

/** So hai số version dạng `1.2.3`. Dương là `a` mới hơn. */
function compareVersions(a: string, b: string): number {
  const [left, right] = [a, b].map((text) => text.split('.').map(Number));
  for (let i = 0; i < 3; i++) if ((left[i] || 0) !== (right[i] || 0)) return (left[i] || 0) - (right[i] || 0);
  return 0;
}

class Outdated extends Error {}

export class CloudSync {
  private status: CloudAccount['status'] = 'idle';
  private error: api.CloudError | null = null;
  private conflicts: CloudConflict[] = [];
  /** Nội dung trên mạng lúc hỏi, để biết nó có đổi trước khi người chơi trả lời không. */
  private asked = new Map<number, string | null>();
  private queue: Promise<void> = Promise.resolve();
  private timer = 0;
  /** Đang tự ghi xuống ô lưu, nên không tính là người chơi đổi. */
  private isApplying = false;
  private isDisposed = false;
  /** Lúc tạo phải đổi kho ô lưu, nên `start` đọc lại ô đang dùng. */
  private isSwitched = false;
  /** Thành tích đã gửi gần nhất, để không gửi lại khi chưa đổi. */
  private published = '';
  private readonly abort = new AbortController();
  private readonly unsubscribe: (() => void)[];

  constructor(private readonly context: CloudSyncContext) {
    const { bus, saves } = context;
    this.unsubscribe = [
      bus.on('cmd:account-sign-in', (request) => void this.run(() => this.signIn(request))),
      bus.on('cmd:account-sign-out', () => void this.run(() => this.signOut())),
      bus.on('cmd:cloud-sync', () => void this.sync()),
      bus.on('cmd:account-dismiss', () => this.dismissError()),
      bus.on('cmd:cloud-resolve', ({ choices }) => void this.run(() => this.reconcile(choices))),
      bus.on('cmd:leaderboard', ({ board }) => void this.showRanking(board)),
      bus.on('flow:change', ({ phase }) => { if (phase === 'MENU') this.schedule(0); }),
    ];
    const owner = api.isCloudConfigured ? this.session?.userId ?? null : null;
    if (saves.account !== owner) this.isSwitched = saves.useAccount(owner);
    if (!api.isCloudConfigured) return;
    saves.onSlotChange = (slot, isDeleted) => this.noteChange(slot, isDeleted);
    const { signal } = this.abort;
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') void this.sync(); }, { signal });
    window.addEventListener('online', () => void this.sync(), { signal });
  }

  start(): void {
    if (this.isSwitched) this.context.onApplied();
    this.report();
    void this.sync();
  }

  dispose(): void {
    this.isDisposed = true;
    this.abort.abort();
    window.clearTimeout(this.timer);
    for (const off of this.unsubscribe) off();
    this.context.saves.onSlotChange = null;
  }

  sync(): Promise<void> {
    return this.run(() => this.reconcile());
  }

  /** Mọi việc gọi mạng xếp hàng, để hai lần đồng bộ không chen nhau. */
  private run(task: () => Promise<void>): Promise<void> {
    this.queue = this.queue.then(async () => {
      if (this.isDisposed || !api.isCloudConfigured) return;
      try {
        await task();
      } catch (error) {
        this.fail(error);
      }
    });
    return this.queue;
  }

  /** Bỏ báo lỗi của lần đăng nhập hay đăng ký trước. Đang đăng nhập thì lỗi là của đồng bộ, giữ nguyên. */
  private dismissError(): void {
    if (this.session || this.error === null) return;
    this.status = 'idle';
    this.error = null;
    this.report();
  }

  private fail(error: unknown): void {
    if (error instanceof Outdated) {
      this.status = 'outdated';
      this.error = null;
    } else {
      const code = error instanceof api.CloudFailure ? error.code : 'unknown';
      if (!(error instanceof api.CloudFailure)) console.warn('Cloud sync failed', error);
      if (code === 'session') {
        // Bản tạm của tài khoản được giữ lại, đăng nhập lại thì đồng bộ tiếp.
        this.context.saves.writeNote(SESSION_NOTE, null);
        this.follow();
      }
      this.status = code === 'offline' ? 'offline' : 'error';
      this.error = code;
    }
    this.report();
  }

  private noteChange(slot: number, isDeleted: boolean): void {
    const owner = this.context.saves.account;
    if (this.isApplying || owner === null) return;
    const note = this.readNote<SyncNote>(syncNoteName(owner)) ?? emptyNote();
    note.deleted[slot] = isDeleted;
    this.writeNote(syncNoteName(owner), note);
    this.schedule(PUSH_DELAY_MS);
  }

  private schedule(delay: number): void {
    if (!api.isCloudConfigured || (!this.session && this.context.saves.account === null)) return;
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void this.sync(), delay);
  }

  private get session(): api.CloudSession | null {
    return this.readNote<api.CloudSession>(SESSION_NOTE);
  }

  private readNote<T>(name: string): T | null {
    try {
      return JSON.parse(this.context.saves.readNote(name) ?? 'null') as T | null;
    } catch {
      return null;
    }
  }

  private writeNote(name: string, value: unknown): void {
    this.context.saves.writeNote(name, JSON.stringify(value));
  }

  private async signIn({ username, password, isNew }: { username: string; password: string; isNew: boolean }): Promise<void> {
    const { saves, onApplied } = this.context;
    this.status = 'syncing';
    this.error = null;
    this.report();
    const session = await (isNew ? api.signUp : api.signIn)(username, password);
    // Tài khoản mới tạo nhận bản chép của các ô khách. Ô khách vẫn nguyên.
    const guest = isNew && saves.account === null ? slotList(null).map((_, slot) => saves.exportSlot(slot)) : null;
    const active = saves.activeSlot;
    this.writeNote(SESSION_NOTE, session);
    this.conflicts = [];
    if (this.follow() && guest) {
      guest.forEach((text, slot) => { if (text !== null) saves.importSlot(slot, text); });
      saves.selectSlot(active);
      onApplied();
    }
    await this.reconcile();
    this.selectPlayedSlot();
  }

  /** Vừa đăng nhập mà ô đang chọn trống thì chuyển sang ô chơi gần nhất, để không tưởng là mất save. */
  private selectPlayedSlot(): void {
    const { saves, canApply, onApplied } = this.context;
    if (saves.account === null || !canApply() || saves.loadSlot(saves.activeSlot)) return;
    const played = saves.loadSlots()
      .flatMap((save, slot) => (save ? [{ slot, at: save.playedAt }] : []))
      .sort((a, b) => b.at - a.at)[0];
    if (!played) return;
    saves.selectSlot(played.slot);
    onApplied();
  }

  /** Đẩy nốt rồi về ô khách. Bản tạm của tài khoản chỉ bị bỏ khi mọi ô đã lên mạng. */
  private async signOut(): Promise<void> {
    const { saves } = this.context;
    const { session } = this;
    let isSynced = false;
    if (session) {
      try {
        await this.reconcile();
        isSynced = this.conflicts.length === 0 && this.isAllPushed(session.userId);
      } catch (error) {
        console.warn('Could not sync before signing out', error);
      }
      await api.signOut(session);
    }
    saves.writeNote(SESSION_NOTE, null);
    this.status = 'idle';
    this.error = null;
    this.conflicts = [];
    if (this.follow() && isSynced && session) {
      saves.clearAccount(session.userId);
      saves.writeNote(syncNoteName(session.userId), null);
    }
    this.report();
  }

  private isAllPushed(userId: string): boolean {
    const { saves } = this.context;
    const note = this.readNote<SyncNote>(syncNoteName(userId));
    return saves.account === userId && note !== null && note.base.every((base, slot) => (
      saves.exportSlot(slot) === (base === null ? null : saves.normalizeSlot(base))
    ));
  }

  /**
   * Cho các ô lưu đi theo phiên đăng nhập: của tài khoản đó, hoặc ô khách.
   * @returns false nếu chưa đổi được vì game đang không ở menu
   */
  private follow(): boolean {
    const { saves, canApply, onApplied } = this.context;
    const owner = this.session?.userId ?? null;
    if (saves.account === owner) return true;
    if (!canApply() || !saves.useAccount(owner)) return false;
    onApplied();
    return true;
  }

  /** Thẻ đăng nhập còn hạn cho hàm `/api/turn`, null khi chưa đăng nhập hoặc đang mất mạng. */
  async accessToken(): Promise<string | null> {
    try {
      return (await this.freshSession())?.accessToken ?? null;
    } catch {
      return null;
    }
  }

  /** Phiên còn hạn, làm mới nếu sắp hết. */
  private async freshSession(): Promise<api.CloudSession | null> {
    const { session } = this;
    if (!session || session.expiresAt - Date.now() > 60_000) return session;
    const next = await api.refreshSession(session);
    this.writeNote(SESSION_NOTE, next);
    return next;
  }

  /** @param choices câu trả lời cho các ô đang lệch */
  private async reconcile(choices: readonly CloudChoice[] = []): Promise<void> {
    const { saves } = this.context;
    // Trainer đang bật thì ô lưu là bản tạm, không được đưa lên.
    if (saves.isDraft) return;
    const session = await this.freshSession();
    // Chưa đổi được kho ô lưu thì không đồng bộ, để save của người này không lên tài khoản kia.
    if (!this.follow() || !session) return this.report();
    this.status = 'syncing';
    this.report();
    // Máy khác ghi xen vào giữa chừng thì đọc lại và tính lại.
    for (let attempt = 0; attempt < 3; attempt++) {
      const row = await api.fetchRow(session);
      // Đăng xuất hoặc đổi tài khoản trong lúc chờ thì bỏ.
      if (this.isDisposed || saves.isDraft || saves.account !== session.userId || this.session?.userId !== session.userId) return;
      if (await this.merge(session, row, choices)) {
        this.status = 'synced';
        this.error = null;
        if (this.conflicts.length === 0) await this.publish(session);
        return this.report();
      }
    }
    throw new api.CloudFailure('unknown', 'The cloud save keeps changing');
  }

  /** Gửi thành tích của tài khoản. Hỏng (ví dụ chưa tạo bảng trên máy chủ) thì đồng bộ ô lưu vẫn tính là xong. */
  private async publish(session: api.CloudSession): Promise<void> {
    const { saves } = this.context;
    if (saves.account !== session.userId) return;
    const standing = standingOf(saves.loadSlots());
    const key = `${session.userId}:${JSON.stringify(standing)}`;
    if (!standing || key === this.published) return;
    try {
      await api.writeStanding(session, standing);
      this.published = key;
    } catch (error) {
      console.warn('Could not publish the standing', error);
    }
  }

  /** Xếp hàng sau lần đồng bộ, để bảng có thành tích mới nhất của mình. */
  private async showRanking(board: LeaderboardId): Promise<void> {
    const { bus } = this.context;
    const report = (status: Leaderboard['status'], rows: Leaderboard['rows'] = [], me: Leaderboard['me'] = null): void => {
      if (!this.isDisposed) bus.emit('leaderboard:change', { board, status, rows, me });
    };
    if (!api.isCloudConfigured || !this.session) return report('signed-out');
    report('loading');
    await this.sync();
    try {
      const session = await this.freshSession();
      if (!session) return report('signed-out');
      const { rows, me } = await api.fetchRanking(session, board);
      report('ready', rows, me);
    } catch (error) {
      console.warn('Could not load the leaderboard', error);
      report(error instanceof api.CloudFailure && error.code === 'offline' ? 'offline' : 'error');
    }
  }

  /** @returns false nếu máy khác vừa ghi trước, cần đọc lại */
  private async merge(session: api.CloudSession, row: api.CloudRow | null, choices: readonly CloudChoice[]): Promise<boolean> {
    const { saves, canApply, onApplied } = this.context;
    const remote = this.readRemote(row);
    const name = syncNoteName(session.userId);
    const note = this.readNote<SyncNote>(name) ?? emptyNote();
    // Chưa có dòng trên mạng thì không có gì để tải về hay xoá theo.
    if (!row) note.base = slotList(null);
    const conflicts: CloudConflict[] = [];
    const asked = new Map<number, string | null>();
    const next = [...remote];
    /** Ô sẽ đẩy lên và nội dung của nó. Chỉ ghi vào `base` khi đẩy xong. */
    const pushes: [number, string | null][] = [];
    let isApplied = false;
    // Từ đây tới lúc gọi `writeRow` không được chờ gì, để ô lưu trên máy không đổi giữa lúc xét và lúc ghi.
    for (let slot = 0; slot < SAVE_SLOTS; slot++) {
      const local = saves.exportSlot(slot);
      const cloud = remote[slot];
      const base = note.base[slot] === null ? null : saves.normalizeSlot(note.base[slot]!);
      let action = planSlot({ local, remote: cloud, base, isDeleted: note.deleted[slot] });
      const choice = choices.find((each) => each.slot === slot);
      // Câu trả lời chỉ còn đúng khi bản trên mạng vẫn là bản người chơi đã xem.
      if (action === 'ask' && choice && this.asked.get(slot) === cloud) action = choice.keep === 'local' ? 'push' : 'pull';
      if (action === 'same') {
        this.settle(note, slot, cloud);
      } else if (action === 'push') {
        if (cloud !== null) saves.keepSyncBackup(slot, cloud);
        next[slot] = local;
        pushes.push([slot, local]);
      } else if (action === 'pull' && canApply()) {
        if (local !== null) saves.keepSyncBackup(slot, local);
        this.isApplying = true;
        const isWritten = cloud === null ? (saves.deleteSlot(slot), true) : saves.importSlot(slot, cloud);
        this.isApplying = false;
        if (isWritten) this.settle(note, slot, cloud);
        isApplied ||= isWritten;
      } else if (action === 'ask') {
        conflicts.push({ slot, local: this.preview(local), cloud: this.preview(cloud) });
        asked.set(slot, cloud);
      }
    }
    this.writeNote(name, note);
    if (isApplied) onApplied();
    if (pushes.length > 0) {
      const data: CloudData = { app: version, slots: next };
      if (!await api.writeRow(session, data, row?.revision ?? null)) return false;
      // Đọc lại, vì người chơi có thể vừa đổi ô lưu trong lúc chờ.
      const latest = this.readNote<SyncNote>(name) ?? note;
      for (const [slot, text] of pushes) {
        const isDeletedSince = text !== null && latest.deleted[slot];
        this.settle(latest, slot, text);
        latest.deleted[slot] = isDeletedSince;
      }
      this.writeNote(name, latest);
    }
    const done = this.readNote<SyncNote>(name) ?? note;
    this.writeNote(name, { ...done, syncedAt: Date.now() });
    this.conflicts = conflicts;
    this.asked = asked;
    return true;
  }

  /** Hai bên đã bằng nhau ở ô này. */
  private settle(note: SyncNote, slot: number, text: string | null): void {
    note.base[slot] = text;
    note.deleted[slot] = false;
  }

  /** Các ô trên mạng, đã đưa về đúng dạng của bản game này. */
  private readRemote(row: api.CloudRow | null): (string | null)[] {
    if (!row) return slotList(null);
    const { app, slots } = (row.data ?? {}) as Partial<CloudData>;
    // Bản game cũ hơn sẽ đánh rơi những trường nó chưa biết, nên không được đụng vào.
    if (typeof app !== 'string' || !Array.isArray(slots) || compareVersions(app, version) > 0) throw new Outdated();
    return slotList(null).map((_, slot) => {
      const text: unknown = slots[slot];
      if (typeof text !== 'string') return null;
      const normalized = this.context.saves.normalizeSlot(text);
      if (normalized === null) throw new Outdated();
      return normalized;
    });
  }

  private preview(text: string | null): SaveData | null {
    return text === null ? null : this.context.saves.previewSlot(text);
  }

  private report(): void {
    if (this.isDisposed) return;
    const { session } = this;
    this.context.bus.emit('account:change', {
      isAvailable: api.isCloudConfigured,
      username: session?.username ?? null,
      status: session || this.status === 'syncing' || this.status === 'error' || this.status === 'offline' ? this.status : 'idle',
      error: this.error,
      syncedAt: session ? this.readNote<SyncNote>(syncNoteName(session.userId))?.syncedAt ?? null : null,
      conflicts: session ? this.conflicts : [],
    });
  }
}
