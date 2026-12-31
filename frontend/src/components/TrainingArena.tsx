import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowPathIcon,
  ArrowRightIcon,
  ArrowsRightLeftIcon,
  CheckCircleIcon,
  EyeIcon,
  FireIcon,
  LightBulbIcon,
  PencilSquareIcon,
  PhotoIcon,
  PlusIcon,
  RectangleStackIcon,
  SpeakerWaveIcon,
  TrophyIcon,
  XCircleIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { CheckCircleIcon as CheckCircleSolid, XCircleIcon as XCircleSolid } from '@heroicons/react/20/solid';
import type { VerbCard, VerbStatus } from '../types/card';
import { isVerbAnswerMatch, maskVerbInText, speakEnglish, splitHighlightedText } from '../utils/helpers';

type TrainingMode = 'flashcard' | 'typing' | 'image_guess';
type DeckFilter = 'priority' | 'all' | 'irregular' | 'regular' | 'with_image';

interface TrainingArenaProps {
  verbs: VerbCard[];
  sessionVersion: number;
  onReview: (id: number, status: VerbStatus, correct: boolean) => Promise<void>;
  onEditVerb: (verb: VerbCard) => void;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const FREQ_STORAGE_KEY = 'cardlenguaje_mastered_freq_v4';
const DEFAULT_MASTERED_FREQ = 0;

function readSavedFrequency(): number {
  try {
    const raw = localStorage.getItem(FREQ_STORAGE_KEY);
    if (raw === null) return DEFAULT_MASTERED_FREQ;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : DEFAULT_MASTERED_FREQ;
  } catch {
    return DEFAULT_MASTERED_FREQ;
  }
}

export function TrainingArena({ verbs, sessionVersion, onReview, onEditVerb }: TrainingArenaProps) {
  const [mode, setMode] = useState<TrainingMode>('image_guess');
  const [deckFilter, setDeckFilter] = useState<DeckFilter>('priority');
  const [masteredEvery, setMasteredEvery] = useState<number>(() => readSavedFrequency());
  const [queueIds, setQueueIds] = useState<number[]>([]);
  const [verifiedMasteredIds, setVerifiedMasteredIds] = useState<Set<number>>(() => new Set());
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Estado para modo escritura
  const [presentInput, setPresentInput] = useState('');
  const [pastInput, setPastInput] = useState('');
  const [checked, setChecked] = useState<null | { presentOk: boolean; pastOk: boolean }>(null);
  const [showHint, setShowHint] = useState(false);

  // Estado para modo "Solo Imagen" (múltiples posibles verbos sin traducción)
  const [guessInput, setGuessInput] = useState('');
  const [guessList, setGuessList] = useState<string[]>([]);
  const [guessChecked, setGuessChecked] = useState<null | {
    results: Array<{ word: string; match: 'present' | 'past' | 'both' | 'none' }>;
    matchedPresent: boolean;
    matchedPast: boolean;
    anyMatch: boolean;
  }>(null);

  // Estadísticas de la sesión actual
  const [sessionReviewed, setSessionReviewed] = useState(0);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [streak, setStreak] = useState(0);

  const verbMap = useMemo(() => {
    const map = new Map<number, VerbCard>();
    verbs.forEach((v) => map.set(v.id, v));
    return map;
  }, [verbs]);

  const filteredPool = useMemo(() => {
    switch (deckFilter) {
      case 'priority': {
        const urgent = verbs.filter((v) => v.status === 'Por reforzar' || v.status === 'En repaso');
        return urgent.length > 0 ? urgent : verbs;
      }
      case 'irregular':
        return verbs.filter((v) => v.verb_type === 'irregular');
      case 'regular':
        return verbs.filter((v) => v.verb_type === 'regular');
      case 'with_image':
        return verbs.filter((v) => Boolean(v.image_url));
      default:
        return verbs;
    }
  }, [verbs, deckFilter]);

  function handleFrequencyChange(value: number) {
    setMasteredEvery(value);
    try {
      localStorage.setItem(FREQ_STORAGE_KEY, String(value));
    } catch {
      // ignore storage errors
    }
  }

  function startNewSession(pool: VerbCard[], freq = masteredEvery) {
    if (deckFilter === 'priority') {
      // 1. Por reforzar (menos repasados primero)
      const reinforce = shuffle(pool.filter((v) => v.status === 'Por reforzar')).sort(
        (a, b) => a.times_reviewed - b.times_reviewed
      );
      // 2. En repaso que NUNCA han salido (máxima prioridad para cubrir todo el vocabulario)
      const unseenReview = shuffle(
        pool.filter((v) => v.status === 'En repaso' && v.times_reviewed === 0)
      );
      // 3. En repaso que ya salieron alguna vez (los menos vistos primero)
      const seenReview = shuffle(
        pool.filter((v) => v.status === 'En repaso' && v.times_reviewed > 0)
      ).sort((a, b) => a.times_reviewed - b.times_reviewed);

      const active = [...reinforce, ...unseenReview, ...seenReview];

      // Intercalar verbos ya dominados con frecuencia muy baja (los más antiguos primero)
      const masteredPool = shuffle(verbs.filter((v) => v.status === 'Dominado')).sort((a, b) =>
        (a.last_reviewed_at || '').localeCompare(b.last_reviewed_at || '')
      );

      if (active.length === 0) {
        // Si todos están dominados y el usuario eligió no repetir, mostrar sesión completada
        setQueueIds(freq > 0 ? masteredPool.map((v) => v.id) : []);
      } else if (freq > 0 && masteredPool.length > 0) {
        const mixed: number[] = [];
        let mIdx = 0;
        for (let i = 0; i < active.length; i++) {
          mixed.push(active[i].id);
          if ((i + 1) % freq === 0 && mIdx < masteredPool.length) {
            mixed.push(masteredPool[mIdx].id);
            mIdx++;
          }
        }
        setQueueIds(mixed);
      } else {
        setQueueIds(active.map((v) => v.id));
      }
    } else {
      // En otros filtros también excluir dominados si freq === 0, priorizando los que nunca han salido
      const eligible = freq === 0 ? pool.filter((v) => v.status !== 'Dominado') : pool;
      const unseen = shuffle(eligible.filter((v) => v.times_reviewed === 0));
      const seenNonMastered = shuffle(
        eligible.filter((v) => v.times_reviewed > 0 && v.status !== 'Dominado')
      );
      const seenMastered = shuffle(
        eligible.filter((v) => v.times_reviewed > 0 && v.status === 'Dominado')
      );
      setQueueIds([...unseen, ...seenNonMastered, ...seenMastered].map((v) => v.id));
    }
    setCurrentIndex(0);
    setVerifiedMasteredIds(new Set());
    setFlipped(false);
    setPresentInput('');
    setPastInput('');
    setChecked(null);
    setShowHint(false);
    setGuessInput('');
    setGuessList([]);
    setGuessChecked(null);
  }

  useEffect(() => {
    startNewSession(filteredPool, masteredEvery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deckFilter, verbs.length, masteredEvery, sessionVersion]);

  const currentVerb = queueIds[currentIndex] ? verbMap.get(queueIds[currentIndex]) ?? null : null;
  const allMasteredInDeck =
    filteredPool.length > 0 &&
    masteredEvery === 0 &&
    queueIds.length === 0;
  const sessionDone = (queueIds.length > 0 && currentIndex >= queueIds.length) || allMasteredInDeck;
  const progressPct = queueIds.length > 0 ? Math.min(100, Math.round((currentIndex / queueIds.length) * 100)) : 0;

  async function handleRate(status: VerbStatus, correct: boolean) {
    if (!currentVerb) return;
    await onReview(currentVerb.id, status, correct);

    setSessionReviewed((n) => n + 1);
    if (correct) {
      setSessionCorrect((n) => n + 1);
      setStreak((s) => s + 1);
    } else {
      setStreak(0);
    }

    const wasAlreadyMastered = currentVerb.status === 'Dominado';
    const alreadyVerifiedInSession = verifiedMasteredIds.has(currentVerb.id);

    // Re-programar el verbo evitando duplicados y bucles infinitos
    setQueueIds((prev) => {
      const head = prev.slice(0, currentIndex + 1);
      // Eliminar cualquier copia futura del mismo verbo para evitar duplicados
      const tail = prev.slice(currentIndex + 1).filter((id) => id !== currentVerb.id);

      if (status === 'Por reforzar') {
        const insertPos = Math.min(3, tail.length);
        tail.splice(insertPos, 0, currentVerb.id);
      } else if (status === 'En repaso') {
        const insertPos = Math.min(6, tail.length);
        tail.splice(insertPos, 0, currentVerb.id);
      } else if (
        status === 'Dominado' &&
        masteredEvery > 0 &&
        !wasAlreadyMastered &&
        !alreadyVerifiedInSession
      ) {
        // Solo 1 verificación diferida tras N verbos cuando recién lo dominas;
        // si ya estaba dominado o ya pasó su verificación, no vuelve a repetirse en esta sesión.
        const insertPos = Math.min(masteredEvery, tail.length);
        tail.splice(insertPos, 0, currentVerb.id);
      }

      return [...head, ...tail];
    });

    setVerifiedMasteredIds((prev) => {
      const next = new Set(prev);
      if (status === 'Dominado') {
        next.add(currentVerb.id);
      } else {
        next.delete(currentVerb.id);
      }
      return next;
    });

    setCurrentIndex((idx) => idx + 1);
    setFlipped(false);
    setPresentInput('');
    setPastInput('');
    setChecked(null);
    setShowHint(false);
    setGuessInput('');
    setGuessList([]);
    setGuessChecked(null);
  }

  function addGuessCandidate(raw: string) {
    const parts = raw
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    setGuessList((prev) => {
      const existing = new Set(prev.map((x) => x.toLowerCase()));
      const merged = [...prev];
      for (const p of parts) {
        if (!existing.has(p.toLowerCase())) {
          existing.add(p.toLowerCase());
          merged.push(p);
        }
      }
      return merged;
    });
    setGuessInput('');
  }

  function removeGuessCandidate(word: string) {
    setGuessList((prev) => prev.filter((item) => item !== word));
  }

  function handleVerifyImageGuesses(e: FormEvent) {
    e.preventDefault();
    if (!currentVerb || guessChecked) return;

    const pendingParts = guessInput
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const existing = new Set(guessList.map((x) => x.toLowerCase()));
    const combined = [...guessList];
    for (const p of pendingParts) {
      if (!existing.has(p.toLowerCase())) {
        existing.add(p.toLowerCase());
        combined.push(p);
      }
    }
    if (combined.length === 0) return;

    setGuessList(combined);
    setGuessInput('');

    let matchedPresent = false;
    let matchedPast = false;

    const results = combined.map((word) => {
      const isPres = isVerbAnswerMatch(word, currentVerb.present_form);
      const isPast = isVerbAnswerMatch(word, currentVerb.past_form);
      if (isPres) matchedPresent = true;
      if (isPast) matchedPast = true;
      const match: 'present' | 'past' | 'both' | 'none' =
        isPres && isPast ? 'both' : isPres ? 'present' : isPast ? 'past' : 'none';
      return { word, match };
    });

    setGuessChecked({
      results,
      matchedPresent,
      matchedPast,
      anyMatch: matchedPresent || matchedPast,
    });
    speakEnglish(`${currentVerb.present_form}. ${currentVerb.past_form}`);
  }

  function handleCheckTyping(e: FormEvent) {
    e.preventDefault();
    if (!currentVerb || checked) return;
    const presentOk = isVerbAnswerMatch(presentInput, currentVerb.present_form);
    const pastOk = isVerbAnswerMatch(pastInput, currentVerb.past_form);
    setChecked({ presentOk, pastOk });
    speakEnglish(`${currentVerb.present_form}. ${currentVerb.past_form}`);
  }

  const urgentCount = verbs.filter((v) => v.status !== 'Dominado').length;
  const withImageCount = verbs.filter((v) => Boolean(v.image_url)).length;

  return (
    <section className="training-shell">
      <div className="training-toolbar">
        <div className="mode-switch" role="tablist" aria-label="Modo de entrenamiento">
          <button
            type="button"
            className={mode === 'image_guess' ? 'active' : ''}
            onClick={() => {
              setMode('image_guess');
              setFlipped(false);
              setChecked(null);
              setGuessChecked(null);
              setShowHint(false);
            }}
          >
            <PhotoIcon className="icon-sm" />
            Solo Imagen
          </button>
          <button
            type="button"
            className={mode === 'flashcard' ? 'active' : ''}
            onClick={() => {
              setMode('flashcard');
              setFlipped(false);
              setChecked(null);
              setGuessChecked(null);
              setShowHint(false);
            }}
          >
            <RectangleStackIcon className="icon-sm" />
            Flashcards
          </button>
          <button
            type="button"
            className={mode === 'typing' ? 'active' : ''}
            onClick={() => {
              setMode('typing');
              setFlipped(false);
              setChecked(null);
              setGuessChecked(null);
              setShowHint(false);
            }}
          >
            <PencilSquareIcon className="icon-sm" />
            Presente y Pasado
          </button>
        </div>

        <div className="deck-filters">
          <select
            aria-label="Mazo de estudio"
            value={deckFilter}
            onChange={(e) => setDeckFilter(e.target.value as DeckFilter)}
          >
            <option value="priority">
              Prioridad: Por reforzar / En repaso ({urgentCount})
            </option>
            <option value="all">Todos los verbos ({verbs.length})</option>
            <option value="irregular">
              Solo Irregulares ({verbs.filter((v) => v.verb_type === 'irregular').length})
            </option>
            <option value="regular">
              Solo Regulares ({verbs.filter((v) => v.verb_type === 'regular').length})
            </option>
            <option value="with_image">Solo con imagen ({withImageCount})</option>
          </select>
          <select
            aria-label="Frecuencia de verbos dominados"
            title="Cada cuántos verbos reaparece un verbo que ya dominas"
            value={masteredEvery}
            onChange={(e) => handleFrequencyChange(Number(e.target.value))}
          >
            <option value={0}>Dominados: no volver a mostrar</option>
            <option value={30}>Dominados: cada 30 verbos</option>
            <option value={50}>Dominados: cada 50 verbos (muy baja)</option>
            <option value={80}>Dominados: cada 80 verbos (mínima)</option>
            <option value={100}>Dominados: cada 100 verbos (casi nunca)</option>
          </select>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => startNewSession(filteredPool, masteredEvery)}
          >
            <ArrowsRightLeftIcon className="icon-sm" />
            Barajar
          </button>
        </div>
      </div>

      <div className="session-panel">
        <div className="session-bar">
          <div className="session-metrics">
            <span>
              Tarjeta{' '}
              <strong>
                {Math.min(currentIndex + 1, queueIds.length)} / {queueIds.length}
              </strong>
            </span>
            <span>
              Repasadas: <strong>{sessionReviewed}</strong>
            </span>
            <span>
              Precisión:{' '}
              <strong>
                {sessionReviewed > 0 ? Math.round((sessionCorrect / sessionReviewed) * 100) : 0}%
              </strong>
            </span>
          </div>
          <span className="streak-pill">
            <FireIcon className="icon-sm" />
            Racha: {streak}
          </span>
        </div>
        <div className="progress-track" aria-hidden="true">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {filteredPool.length === 0 ? (
        <div className="empty-state">
          <h3>No hay verbos en este filtro</h3>
          <p>
            {deckFilter === 'with_image'
              ? 'Aún no has subido imágenes a tus verbos. Puedes subir una desde "Subir palabra" o editar cualquier verbo.'
              : 'Agrega tu primer verbo para comenzar a entrenar.'}
          </p>
          <button type="button" className="btn-primary" onClick={() => setDeckFilter('all')}>
            Ver todos los verbos
          </button>
        </div>
      ) : sessionDone ? (
        <div className="empty-state">
          <div className="celebration-badge" aria-hidden="true">
            <TrophyIcon className="icon-xl" />
          </div>
          <h3>{allMasteredInDeck ? '¡Dominaste todos los verbos de este mazo!' : '¡Sesión completada!'}</h3>
          <p>
            {allMasteredInDeck ? (
              <>
                No quedan verbos pendientes en este filtro. Si quieres volver a repasarlos, usa{' '}
                <strong>Limpiar dominados</strong> arriba o activa una frecuencia de repaso.
              </>
            ) : (
              <>
                Repasaste <strong>{sessionReviewed}</strong> tarjetas con{' '}
                <strong>
                  {sessionReviewed > 0 ? Math.round((sessionCorrect / sessionReviewed) * 100) : 0}%
                </strong>{' '}
                de precisión.
              </>
            )}
          </p>
          {!allMasteredInDeck && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => startNewSession(filteredPool)}
            >
              <ArrowPathIcon className="icon-sm" />
              Iniciar otra ronda
            </button>
          )}
        </div>
      ) : currentVerb ? (
        <article className="study-card">
          <div className="study-card-header">
            <div className="badge-group">
              <span className={`pill pill-${currentVerb.verb_type}`}>
                {currentVerb.verb_type === 'irregular' ? 'Irregular' : 'Regular'}
              </span>
              {currentVerb.ed_sound && (
                <span className="pill pill-neutral">-ed {currentVerb.ed_sound}</span>
              )}
              <span className={`pill status-${currentVerb.status.replace(/\s+/g, '-').toLowerCase()}`}>
                {currentVerb.status}
              </span>
            </div>
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => onEditVerb(currentVerb)}
            >
              <PhotoIcon className="icon-sm" />
              {currentVerb.image_url ? 'Editar / Imagen' : 'Subir imagen'}
            </button>
          </div>

          {currentVerb.image_url && (
            <div className={mode === 'image_guess' ? 'study-image-wrap study-image-hero' : 'study-image-wrap'}>
              <img
                src={currentVerb.image_url}
                alt={mode === 'image_guess' ? 'Adivina el verbo' : currentVerb.present_form}
              />
            </div>
          )}

          {mode === 'image_guess' && currentVerb.example_text && !guessChecked && (
            <div className="context-clue-box">
              <span className="context-clue-label">Contexto del verbo</span>
              <p className="context-clue-text">
                {maskVerbInText(
                  currentVerb.example_text,
                  currentVerb.present_form,
                  currentVerb.past_form
                ).map((part, i) =>
                  part.blank ? (
                    <span key={i} className="context-blank">
                      _____
                    </span>
                  ) : (
                    <span key={i}>{part.text}</span>
                  )
                )}
              </p>
            </div>
          )}

          {mode !== 'image_guess' ? (
            <div className="study-prompt">
              <span className="prompt-label">¿Cómo se dice en inglés (Presente y Pasado)?</span>
              <h2 className="prompt-es">{currentVerb.translation}</h2>
              {currentVerb.pattern && <span className="pattern-tag">Patrón: {currentVerb.pattern}</span>}
            </div>
          ) : (
            <div className="study-prompt study-prompt-compact">
              <span className="prompt-label">
                Observa la imagen y escribe los posibles verbos en inglés (presente o pasado)
              </span>
              {showHint && !guessChecked && (
                <span className="pattern-tag">
                  <LightBulbIcon className="icon-sm" />
                  Empieza con &ldquo;{currentVerb.present_form[0]}...&rdquo; · Pasado con &ldquo;
                  {currentVerb.past_form[0]}...&rdquo;
                </span>
              )}
            </div>
          )}

          {mode === 'image_guess' ? (
            <form className="image-guess-form" onSubmit={handleVerifyImageGuesses}>
              {!guessChecked ? (
                <>
                  <div className="guess-input-row">
                    <input
                      type="text"
                      autoFocus
                      placeholder="Escribe posibles verbos (ej. buy, shop, bought) y pulsa Enter"
                      value={guessInput}
                      onChange={(e) => setGuessInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && guessInput.trim()) {
                          e.preventDefault();
                          addGuessCandidate(guessInput);
                        } else if (e.key === ',') {
                          e.preventDefault();
                          addGuessCandidate(guessInput);
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => addGuessCandidate(guessInput)}
                      disabled={!guessInput.trim()}
                    >
                      <PlusIcon className="icon-sm" />
                      Agregar
                    </button>
                  </div>

                  {guessList.length > 0 && (
                    <div className="guess-chips" aria-label="Tus posibles verbos">
                      {guessList.map((word) => (
                        <span key={word} className="guess-chip">
                          {word}
                          <button
                            type="button"
                            aria-label={`Quitar ${word}`}
                            onClick={() => removeGuessCandidate(word)}
                          >
                            <XMarkIcon className="icon-sm" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="typing-actions">
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => setShowHint(true)}
                    >
                      <LightBulbIcon className="icon-sm" />
                      Pista de letra
                    </button>
                    <button
                      type="submit"
                      className="btn-primary"
                      disabled={guessList.length === 0 && !guessInput.trim()}
                    >
                      <CheckCircleIcon className="icon-sm" />
                      Verificar posibles verbos
                    </button>
                  </div>
                </>
              ) : (
                <div className="typing-feedback">
                  <div className={`feedback-banner ${guessChecked.anyMatch ? 'ok' : 'bad'}`}>
                    <span className="feedback-banner-text">
                      {guessChecked.anyMatch ? (
                        <CheckCircleSolid className="icon" />
                      ) : (
                        <XCircleSolid className="icon" />
                      )}
                      {guessChecked.matchedPresent && guessChecked.matchedPast
                        ? '¡Excelente! Acertaste tanto Presente como Pasado'
                        : guessChecked.anyMatch
                          ? `¡Bien! Acertaste el ${guessChecked.matchedPresent ? 'Presente' : 'Pasado'}`
                          : 'Ninguno de tus intentos coincidió con este verbo'}
                    </span>
                    <button
                      type="button"
                      className="audio-btn"
                      onClick={() => speakEnglish(`${currentVerb.present_form}. ${currentVerb.past_form}`)}
                    >
                      <SpeakerWaveIcon className="icon-sm" />
                      Escuchar
                    </button>
                  </div>

                  <div className="guess-results-box">
                    <span className="guess-results-label">Tus intentos</span>
                    <div className="guess-chips">
                      {guessChecked.results.map((item, idx) => (
                        <span
                          key={`${item.word}-${idx}`}
                          className={`guess-chip ${item.match === 'none' ? 'guess-chip-bad' : 'guess-chip-ok'}`}
                        >
                          {item.match === 'none' ? (
                            <XCircleSolid className="icon-sm" />
                          ) : (
                            <CheckCircleSolid className="icon-sm" />
                          )}
                          {item.word}
                          {item.match === 'both' && <small>Presente / Pasado</small>}
                          {item.match === 'present' && <small>Presente</small>}
                          {item.match === 'past' && <small>Pasado</small>}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="forms-grid">
                    <div className="form-box">
                      <span className="form-box-label">Presente correcto</span>
                      <div className="form-box-word">
                        <strong>{currentVerb.present_form}</strong>
                        <button
                          type="button"
                          className="audio-btn"
                          title="Escuchar presente"
                          onClick={() => speakEnglish(currentVerb.present_form)}
                        >
                          <SpeakerWaveIcon className="icon-sm" />
                        </button>
                      </div>
                    </div>
                    <div className="form-box form-box-past">
                      <span className="form-box-label">Pasado correcto</span>
                      <div className="form-box-word">
                        <strong>{currentVerb.past_form}</strong>
                        <button
                          type="button"
                          className="audio-btn"
                          title="Escuchar pasado"
                          onClick={() => speakEnglish(currentVerb.past_form)}
                        >
                          <SpeakerWaveIcon className="icon-sm" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <p className="revealed-meaning">
                    Significado: <strong>{currentVerb.translation}</strong>
                  </p>

                  {currentVerb.example_text && (
                    <div className="example-box">
                      <div className="example-top">
                        <span>Texto con la palabra</span>
                        <button
                          type="button"
                          className="audio-btn"
                          onClick={() => speakEnglish(currentVerb.example_text, 0.88)}
                        >
                          <SpeakerWaveIcon className="icon-sm" />
                          Escuchar
                        </button>
                      </div>
                      <p>
                        {splitHighlightedText(
                          currentVerb.example_text,
                          currentVerb.present_form,
                          currentVerb.past_form
                        ).map((part, i) =>
                          part.highlight ? (
                            <mark key={i} className="word-mark">
                              {part.text}
                            </mark>
                          ) : (
                            <span key={i}>{part.text}</span>
                          )
                        )}
                      </p>
                    </div>
                  )}

                  {currentVerb.note && (
                    <p className="study-note">
                      <LightBulbIcon className="icon" />
                      <span>{currentVerb.note}</span>
                    </p>
                  )}

                  <div className="rating-bar">
                    <button
                      type="button"
                      className="rate-btn rate-again"
                      onClick={() => void handleRate('Por reforzar', false)}
                    >
                      <span className="rate-btn-title">
                        <ArrowPathIcon className="icon-sm" />
                        Repetir pronto
                      </span>
                      <small>En 3 verbos</small>
                    </button>
                    <button
                      type="button"
                      className="rate-btn rate-hard"
                      onClick={() => void handleRate('En repaso', guessChecked.anyMatch)}
                    >
                      <span className="rate-btn-title">
                        <LightBulbIcon className="icon-sm" />
                        En repaso
                      </span>
                      <small>En 6 verbos</small>
                    </button>
                    <button
                      type="button"
                      className="rate-btn rate-easy"
                      onClick={() => void handleRate('Dominado', true)}
                    >
                      <span className="rate-btn-title">
                        <CheckCircleIcon className="icon-sm" />
                        Lo dominé
                      </span>
                      <small>
                        {masteredEvery > 0 &&
                        currentVerb.status !== 'Dominado' &&
                        !verifiedMasteredIds.has(currentVerb.id)
                          ? `1 repaso en ${masteredEvery} verbos`
                          : 'No se repite más'}
                      </small>
                    </button>
                  </div>
                </div>
              )}
            </form>
          ) : mode === 'flashcard' ? (
            !flipped ? (
              <div className="flashcard-hidden">
                <button
                  type="button"
                  className="btn-primary btn-lg"
                  onClick={() => {
                    setFlipped(true);
                    speakEnglish(`${currentVerb.present_form}. ${currentVerb.past_form}`);
                  }}
                >
                  <EyeIcon className="icon" />
                  Mostrar Presente y Pasado
                </button>
              </div>
            ) : (
              <div className="answer-reveal">
                <div className="forms-grid">
                  <div className="form-box">
                    <span className="form-box-label">Presente (Base)</span>
                    <div className="form-box-word">
                      <strong>{currentVerb.present_form}</strong>
                      <button
                        type="button"
                        className="audio-btn"
                        title="Escuchar presente"
                        onClick={() => speakEnglish(currentVerb.present_form)}
                      >
                        <SpeakerWaveIcon className="icon-sm" />
                      </button>
                    </div>
                  </div>
                  <div className="form-box form-box-past">
                    <span className="form-box-label">Pasado Simple</span>
                    <div className="form-box-word">
                      <strong>{currentVerb.past_form}</strong>
                      <button
                        type="button"
                        className="audio-btn"
                        title="Escuchar pasado"
                        onClick={() => speakEnglish(currentVerb.past_form)}
                      >
                        <SpeakerWaveIcon className="icon-sm" />
                      </button>
                    </div>
                  </div>
                </div>

                {currentVerb.example_text && (
                  <div className="example-box">
                    <div className="example-top">
                      <span>Texto con la palabra</span>
                      <button
                        type="button"
                        className="audio-btn"
                        title="Escuchar oración"
                        onClick={() => speakEnglish(currentVerb.example_text, 0.88)}
                      >
                        <SpeakerWaveIcon className="icon-sm" />
                        Escuchar
                      </button>
                    </div>
                    <p>
                      {splitHighlightedText(
                        currentVerb.example_text,
                        currentVerb.present_form,
                        currentVerb.past_form
                      ).map((part, i) =>
                        part.highlight ? (
                          <mark key={i} className="word-mark">
                            {part.text}
                          </mark>
                        ) : (
                          <span key={i}>{part.text}</span>
                        )
                      )}
                    </p>
                  </div>
                )}

                {currentVerb.note && (
                  <p className="study-note">
                    <LightBulbIcon className="icon" />
                    <span>{currentVerb.note}</span>
                  </p>
                )}

                <div className="rating-bar">
                  <button
                    type="button"
                    className="rate-btn rate-again"
                    onClick={() => void handleRate('Por reforzar', false)}
                  >
                    <span className="rate-btn-title">
                      <XCircleIcon className="icon-sm" />
                      Olvidé
                    </span>
                    <small>En 3 verbos</small>
                  </button>
                  <button
                    type="button"
                    className="rate-btn rate-hard"
                    onClick={() => void handleRate('En repaso', true)}
                  >
                    <span className="rate-btn-title">
                      <ArrowPathIcon className="icon-sm" />
                      Me costó
                    </span>
                    <small>En 6 verbos</small>
                  </button>
                  <button
                    type="button"
                    className="rate-btn rate-easy"
                    onClick={() => void handleRate('Dominado', true)}
                  >
                    <span className="rate-btn-title">
                      <CheckCircleIcon className="icon-sm" />
                      Lo sé
                    </span>
                    <small>
                      {masteredEvery > 0 &&
                      currentVerb.status !== 'Dominado' &&
                      !verifiedMasteredIds.has(currentVerb.id)
                        ? `1 repaso en ${masteredEvery} verbos`
                        : 'No se repite más'}
                    </small>
                  </button>
                </div>
              </div>
            )
          ) : (
            <form className="typing-form" onSubmit={handleCheckTyping}>
              <div className="typing-inputs">
                <label className="field">
                  <span>Presente (Infinitivo)</span>
                  <input
                    type="text"
                    autoFocus
                    disabled={Boolean(checked)}
                    placeholder={
                      showHint ? `Empieza con "${currentVerb.present_form[0]}..."` : 'Escribe en presente'
                    }
                    value={presentInput}
                    onChange={(e) => setPresentInput(e.target.value)}
                    className={checked ? (checked.presentOk ? 'input-ok' : 'input-bad') : ''}
                  />
                  {checked && !checked.presentOk && (
                    <span className="correction">
                      Correcto: <strong>{currentVerb.present_form}</strong>
                    </span>
                  )}
                </label>

                <label className="field">
                  <span>Pasado Simple</span>
                  <input
                    type="text"
                    disabled={Boolean(checked)}
                    placeholder={
                      showHint ? `Empieza con "${currentVerb.past_form[0]}..."` : 'Escribe en pasado'
                    }
                    value={pastInput}
                    onChange={(e) => setPastInput(e.target.value)}
                    className={checked ? (checked.pastOk ? 'input-ok' : 'input-bad') : ''}
                  />
                  {checked && !checked.pastOk && (
                    <span className="correction">
                      Correcto: <strong>{currentVerb.past_form}</strong>
                    </span>
                  )}
                </label>
              </div>

              {!checked ? (
                <div className="typing-actions">
                  <button type="button" className="btn-ghost" onClick={() => setShowHint(true)}>
                    <LightBulbIcon className="icon-sm" />
                    Pista
                  </button>
                  <button type="submit" className="btn-primary">
                    <CheckCircleIcon className="icon-sm" />
                    Comprobar
                  </button>
                </div>
              ) : (
                <div className="typing-feedback">
                  <div className={`feedback-banner ${checked.presentOk && checked.pastOk ? 'ok' : 'bad'}`}>
                    <span className="feedback-banner-text">
                      {checked.presentOk && checked.pastOk ? (
                        <>
                          <CheckCircleSolid className="icon" />
                          ¡Exacto! {currentVerb.present_form} → {currentVerb.past_form}
                        </>
                      ) : (
                        <>
                          <XCircleSolid className="icon" />
                          Repasa: <strong>{currentVerb.present_form}</strong> →{' '}
                          <strong>{currentVerb.past_form}</strong>
                        </>
                      )}
                    </span>
                    <button
                      type="button"
                      className="audio-btn"
                      onClick={() => speakEnglish(`${currentVerb.present_form}. ${currentVerb.past_form}`)}
                    >
                      <SpeakerWaveIcon className="icon-sm" />
                    </button>
                  </div>

                  {currentVerb.example_text && (
                    <div className="example-box">
                      <p>
                        {splitHighlightedText(
                          currentVerb.example_text,
                          currentVerb.present_form,
                          currentVerb.past_form
                        ).map((part, i) =>
                          part.highlight ? (
                            <mark key={i} className="word-mark">
                              {part.text}
                            </mark>
                          ) : (
                            <span key={i}>{part.text}</span>
                          )
                        )}
                      </p>
                    </div>
                  )}

                  {currentVerb.note && (
                    <p className="study-note">
                      <LightBulbIcon className="icon" />
                      <span>{currentVerb.note}</span>
                    </p>
                  )}

                  <div className="typing-next">
                    {checked.presentOk && checked.pastOk ? (
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => void handleRate('Dominado', true)}
                      >
                        Siguiente verbo
                        <ArrowRightIcon className="icon-sm" />
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="btn-danger-soft"
                          onClick={() => void handleRate('Por reforzar', false)}
                        >
                          Repetir pronto
                          <ArrowRightIcon className="icon-sm" />
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => void handleRate('En repaso', false)}
                        >
                          Dejar en repaso
                          <ArrowRightIcon className="icon-sm" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </form>
          )}
        </article>
      ) : null}
    </section>
  );
}
