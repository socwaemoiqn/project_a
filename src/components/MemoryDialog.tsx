/**
 * @file Sổ ký ức ở Phường thị, kín màn hình: xem lại phim và lời thoại ô lưu này đã qua. Bên trái là danh sách theo hai tab, bên phải là tranh phim kèm nút xem lại, hoặc cả đoạn thoại.
 * `VillageHUD` mở khi bấm F cạnh lão thuyết thư, khung ở `GoodsScreen`, phim chiếu bằng `FilmPlayer` qua `onFilm`. Lời thoại ở src/data/story.ts, phim ở src/data/films.ts.
 */
import { useState } from 'react';
import { FILM_FLAGS, FILM_IDS, FILMS, filmImage, type FilmId } from '../data/films';
import type { Lang, Strings } from '../data/locale';
import type { StageId } from '../data/stages';
import { DIALOGUES, SPEAKERS, STAGE_STORY, type DialogueId } from '../data/story';
import type { SaveData } from '../engine/core/SaveStore';
import { GoodsScreen } from './GoodsScreen';
import { Tabs } from './Tabs';

const TABS = ['films', 'talks'] as const;
type MemoryTab = (typeof TABS)[number];

/** Tên một đoạn thoại: tên ải kèm trước hay sau trận, không thuộc ải nào thì tên người nói với Vương Lâm. */
function titleOf(id: DialogueId, strings: Strings, lang: Lang): string {
  for (const [stage, story] of Object.entries(STAGE_STORY)) {
    const when = story?.intro === id ? strings.memory.before : story?.won === id ? strings.memory.after : null;
    if (when) return `${strings.stages[stage as StageId]} · ${when}`;
  }
  const other = DIALOGUES[id].lines.find(({ who }) => who !== 'wang_lin')?.who ?? 'wang_lin';
  return SPEAKERS[other].name[lang];
}

interface MemoryDialogProps {
  strings: Strings;
  lang: Lang;
  save: SaveData | null;
  onFilm: (id: FilmId) => void;
  onClose: () => void;
}

export function MemoryDialog({ strings, lang, save, onFilm, onClose }: MemoryDialogProps) {
  const text = strings.memory;
  const [tab, setTab] = useState<MemoryTab>('films');
  const [pickedFilm, setPickedFilm] = useState<FilmId>();
  const [pickedTalk, setPickedTalk] = useState<DialogueId>();
  const story = save?.story ?? [];
  const films = FILM_IDS.filter((id) => story.includes(FILM_FLAGS[id]));
  const talks = (Object.keys(DIALOGUES) as DialogueId[]).filter((id) => {
    const { flag } = DIALOGUES[id];
    return flag !== undefined && story.includes(flag);
  });
  const film = pickedFilm && films.includes(pickedFilm) ? pickedFilm : films[0];
  const talk = pickedTalk && talks.includes(pickedTalk) ? pickedTalk : talks[0];
  const isFilms = tab === 'films';
  const isEmpty = isFilms ? !film : !talk;

  const detail = isEmpty ? <p className="craft-small">{text.empty[tab]}</p> : isFilms ? (
    <>
      <img className="memory-still" src={filmImage(FILMS[film].scenes[0])} alt="" />
      <h2>{strings.films[film]}</h2>
    </>
  ) : (
    <>
      <h2>{titleOf(talk, strings, lang)}</h2>
      <ol className="memory-lines">
        {DIALOGUES[talk].lines.map((line, index) => <li key={index}><b>{SPEAKERS[line.who].name[lang]}</b>{line[lang]}</li>)}
      </ol>
    </>
  );

  return (
    <GoodsScreen
      title={text.title} strings={strings} stones={save?.stones ?? 0} onClose={onClose} hint="Esc" detail={detail}
      action={isFilms && film && <button type="button" className="stage-enter gear-main" onClick={() => onFilm(film)}>{text.replay}</button>}
    >
      <div className="bag-bar">
        <Tabs tabs={TABS.map((id) => ({ id, label: text.tabs[id] }))} active={tab} label={text.title} panelId="memory-list" onChange={setTab} />
      </div>
      <div id="memory-list" role="tabpanel" className="memory-list">
        {isEmpty && <p className="craft-small">{text.empty[tab]}</p>}
        {isFilms
          ? films.map((id) => (
            <button key={id} type="button" className="memory-film" data-item aria-pressed={id === film} onClick={() => setPickedFilm(id)}>
              <img src={filmImage(FILMS[id].scenes[0])} alt="" />{strings.films[id]}
            </button>
          ))
          : talks.map((id) => (
            <button key={id} type="button" className="memory-talk" data-item aria-pressed={id === talk} onClick={() => setPickedTalk(id)}>
              <b>{titleOf(id, strings, lang)}</b><span>{DIALOGUES[id].lines[0][lang]}</span>
            </button>
          ))}
      </div>
    </GoodsScreen>
  );
}
