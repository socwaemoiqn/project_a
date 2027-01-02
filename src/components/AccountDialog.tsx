/**
 * @file Hộp thoại tài khoản: đăng ký, đăng nhập, đăng xuất, tình trạng đồng bộ, và màn chọn bản lưu khi máy với tài khoản khác nhau.
 * Mở từ `MenuScreens`, chỉ khi bản build có khoá Supabase. Gửi `cmd:account-*` và `cmd:cloud-*`; việc gọi mạng và ghi ô lưu do `CloudSync` của engine lo.
 */
import { useEffect, useState, type FormEvent } from 'react';
import type { Lang, Strings } from '../data/locale';
import { IS_ACCOUNT_REQUIRED } from '../data/settings';
import { MIN_PASSWORD, USERNAME_PATTERN } from '../engine/core/cloudApi';
import type { CloudAccount, CloudChoice, EventBus } from '../engine/core/EventBus';
import type { SaveData } from '../engine/core/SaveStore';
import { describeCultivation } from '../engine/systems/Cultivation';
import { Dialog } from './Dialog';

interface AccountDialogProps {
  bus: EventBus;
  strings: Strings;
  lang: Lang;
  account: CloudAccount;
  onClose: () => void;
}

/** Cảnh giới của một bản lưu, viết như ở bảng Nhân vật. */
function realmOf(strings: Strings, save: SaveData): string {
  if (save.foundation) return strings.foundation.realm;
  const { layer, phase } = describeCultivation(save.cultivation);
  return `${strings.realm} · ${strings.realmStep.replace('{layer}', String(layer)).replace('{phase}', strings.cultivationPhases[phase])}`;
}

export function AccountDialog(props: AccountDialogProps) {
  const { account, strings, onClose } = props;
  if (account.conflicts.length > 0) return <ConflictDialog {...props} />;
  return account.username === null
    ? <SignInDialog {...props} />
    : (
      <Dialog title={strings.account.title} closeLabel={strings.close} onClose={onClose}>
        <SignedIn {...props} />
      </Dialog>
    );
}

function SignInDialog({ bus, strings, account, onClose }: AccountDialogProps) {
  const text = strings.account;
  const [isNew, setNew] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const isBusy = account.status === 'syncing';
  const isMismatch = isNew && repeat !== '' && repeat !== password;
  const isShort = password !== '' && password.length < MIN_PASSWORD;
  // Lỗi chỉ thuộc về lần gửi vừa rồi: sửa ô, đổi thẻ hay mở lại hộp thoại là bỏ.
  const dismiss = () => { if (account.error) bus.emit('cmd:account-dismiss', {}); };
  // Riêng báo hết phiên thì giữ tới khi người chơi làm gì đó, vì họ chưa được đọc.
  useEffect(() => { if (account.error !== 'session') dismiss(); }, []);
  const isReady = !isBusy && USERNAME_PATTERN.test(username) && password.length >= MIN_PASSWORD && (!isNew || repeat === password);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (isReady) bus.emit('cmd:account-sign-in', { username, password, isNew });
  };
  const failure = account.error === 'offline' ? text.offline : account.error && text.errors[account.error];
  return (
    <Dialog
      title={text.title} closeLabel={strings.close} onClose={onClose}
      action={<button type="submit" form="account-form" className="primary" disabled={!isReady}>{isBusy ? text.syncing : isNew ? text.register : text.signIn}</button>}
    >
      <p className="account-note">{IS_ACCOUNT_REQUIRED ? text.required : text.guest}</p>
      <div className="lang account-mode">
        <button type="button" aria-pressed={!isNew} onClick={() => { setNew(false); dismiss(); }}>{text.signIn}</button>
        <button type="button" aria-pressed={isNew} onClick={() => { setNew(true); dismiss(); }}>{text.register}</button>
      </div>
      <form id="account-form" className="account-form" onSubmit={submit}>
        <label>
          {text.username}
          <input
            value={username} maxLength={20} autoComplete="username" spellCheck={false} autoFocus
            onChange={(event) => { setUsername(event.target.value.toLowerCase()); dismiss(); }}
          />
          <small>{text.nameRule}</small>
        </label>
        <label>
          {text.password}
          <input type="password" value={password} autoComplete={isNew ? 'new-password' : 'current-password'} onChange={(event) => { setPassword(event.target.value); dismiss(); }} />
          <small role={isShort ? 'alert' : undefined}>{text.passwordRule}</small>
        </label>
        {isNew && (
          <label>
            {text.repeat}
            <input type="password" value={repeat} autoComplete="new-password" onChange={(event) => setRepeat(event.target.value)} />
            {isMismatch && <small role="alert">{text.mismatch}</small>}
          </label>
        )}
      </form>
      {failure && <p className="account-error" role="alert">{failure}</p>}
      <p className="account-note">{text.forgot}</p>
    </Dialog>
  );
}

function SignedIn({ bus, strings, lang, account }: AccountDialogProps) {
  const text = strings.account;
  const time = account.syncedAt === null ? null : new Date(account.syncedAt).toLocaleString(lang);
  const status = {
    syncing: text.syncing,
    offline: text.offline,
    outdated: text.outdated,
    error: account.error && account.error !== 'offline' ? text.errors[account.error] : text.errors.unknown,
    idle: time ? text.synced.replace('{time}', time) : text.never,
    synced: time ? text.synced.replace('{time}', time) : text.never,
  }[account.status];
  return (
    <div className="account-signed">
      <p>{text.signedIn}</p>
      <strong>{account.username}</strong>
      <p role="status">{status}</p>
      <div className="slot-actions">
        {account.status === 'outdated'
          ? <button type="button" onClick={() => window.location.reload()}>{text.reload}</button>
          : <button type="button" disabled={account.status === 'syncing'} onClick={() => bus.emit('cmd:cloud-sync', {})}>{text.syncNow}</button>}
        <button type="button" onClick={() => bus.emit('cmd:account-sign-out', {})}>{text.signOut}</button>
      </div>
    </div>
  );
}

/** Hai bản của mỗi ô đặt cạnh nhau. Không chọn sẵn bên nào, để không ai ghi đè vì bấm vội. */
function ConflictDialog({ bus, strings, lang, account, onClose }: AccountDialogProps) {
  const text = strings.account;
  const [picked, setPicked] = useState<Partial<Record<number, CloudChoice['keep']>>>({});
  const choices = account.conflicts.flatMap(({ slot }) => (picked[slot] ? [{ slot, keep: picked[slot] }] : []));
  const isBusy = account.status === 'syncing';
  const facts = (save: SaveData): [string, string][] => [
    [text.played, save.playedAt ? new Date(save.playedAt).toLocaleString(lang) : '—'],
    [text.realm, realmOf(strings, save)],
    [strings.stones, save.stones.toLocaleString(lang)],
    [text.stars, String([save.stars, save.tierStars.hard, save.tierStars.perilous].flatMap((stars) => Object.values(stars ?? {})).reduce((sum, count) => sum + count, 0))],
    [text.challenges, String(save.milestones.filter((id) => id.startsWith('challenge:')).length)],
  ];
  return (
    <Dialog
      title={text.conflictTitle} closeLabel={text.later} onClose={onClose} isWide
      action={(
        <button type="button" className="primary" disabled={isBusy || choices.length === 0} onClick={() => bus.emit('cmd:cloud-resolve', { choices })}>
          {isBusy ? text.syncing : text.resolve}
        </button>
      )}
    >
      <p>{text.conflictText}</p>
      {account.conflicts.map((conflict) => (
        <section key={conflict.slot} className="setting-group account-conflict">
          <h2>{strings.slot} {conflict.slot + 1}</h2>
          <div>
            {(['local', 'cloud'] as const).map((side) => {
              const save = conflict[side];
              return (
                <button key={side} type="button" aria-pressed={picked[conflict.slot] === side} onClick={() => setPicked({ ...picked, [conflict.slot]: side })}>
                  <strong>{side === 'local' ? text.onDevice : text.onCloud}</strong>
                  {save ? facts(save).map(([label, value]) => <span key={label}><small>{label}</small>{value}</span>) : <em>{text.empty}</em>}
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </Dialog>
  );
}
