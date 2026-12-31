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
  masteredCount: number;
  onReview: (id: number, status: VerbStatus, correct: boolean) => Promise<void>;
  onEditVerb: (verb: VerbCard) => void;
  onResetMastered: () => Promise<void>;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function TrainingArena({
  verbs,
  sessionVersion,
  masteredCount,
  onReview,
  onEditVerb,
  onResetMastered,
}: TrainingArenaProps) {
  const [mode, setMode] = useState<TrainingMode>('image_guess');
  const [deckFilter, setDeckFilter] = useState<DeckFilter>('priority');
  const [queueIds, setQueueIds] = useState<number[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Estado para modo escritura
  const [presentInput, setPresentInput] = useState('');
  const [pastInput, setPastInput] = useState('');
  const [perfectInput, setPerfectInput] = useState('');
  const [checked, setChecked] = useState<null | {
    presentOk: boolean;
    pastOk: boolean;
    perfectOk: boolean;
  }>(null);
  const [showHint, setShowHint] = useState(false);

  // Estado para modo "Solo Imagen" (múltiples posibles verbos sin traducción)
  const [guessInput, setGuessInput] = useState('');
  const [guessList, setGuessList] = useState<string[]>([]);
  const [guessChecked, setGuessChecked] = useState<null | {
    results: Array<{ word: string; matches: Array<'present' | 'past' | 'perfect'> }>;
    matchedPresent: boolean;
    matchedPast: boolean;
    matchedPerfect: boolean;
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

  const pendingPool = useMemo(
    () => filteredPool.filter((v) => v.status !== 'Dominado'),
    [filteredPool]
  );

  function startNewSession(pool: VerbCard[]) {
    // Regla estricta: los verbos dominados NUNCA vuelven a aparecer
    // a menos que el usuario reinicie los dominados.
    const pending = pool.filter((v) => v.status !== 'Dominado');

    if (pending.length > 0) {
      // 1. Primero TODOS los verbos que nunca han salido (palabras nuevas)
      const unseen = shuffle(pending.filter((v) => v.times_reviewed === 0));
      // 2. Luego los que ya salieron alguna vez (Por reforzar primero, y menos repasados primero)
      const seenReinforce = shuffle(
        pending.filter((v) => v.times_reviewed > 0 && v.status === 'Por reforzar')
      ).sort((a, b) => a.times_reviewed - b.times_reviewed);
      const seenReview = shuffle(
        pending.filter((v) => v.times_reviewed > 0 && v.status === 'En repaso')
      ).sort((a, b) => a.times_reviewed - b.times_reviewed);

      setQueueIds([...unseen, ...seenReinforce, ...seenReview].map((v) => v.id));
    } else {
      setQueueIds([]);
    }

    setCurrentIndex(0);
    setFlipped(false);
    setPresentInput('');
    setPastInput('');
    setPerfectInput('');
    setChecked(null);
    setShowHint(false);
    setGuessInput('');
    setGuessList([]);
    setGuessChecked(null);
  }

  useEffect(() => {
    startNewSession(filteredPool);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deckFilter, verbs.length, sessionVersion]);

  // Si un verbo pendiente en la cola pasa a "Dominado" (por ejemplo desde el modal de edición),
  // se elimina de inmediato para que nunca vuelva a mostrarse.
  useEffect(() => {
    setQueueIds((prev) => {
      const next = prev.filter((id, idx) => {
        if (idx < currentIndex) return true;
        const v = verbMap.get(id);
        return Boolean(v && v.status !== 'Dominado');
      });
      return next.length === prev.length ? prev : next;
    });
  }, [verbMap, currentIndex]);

  const currentVerb = queueIds[currentIndex] ? verbMap.get(queueIds[currentIndex]) ?? null : null;
  const sessionDone = queueIds.length > 0 && currentIndex >= queueIds.length;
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

    // Re-programar solo si NO quedó dominado; si quedó dominado, sale de la cola
    // y no volverá a aparecer a menos que se reinicien los dominados.
    setQueueIds((prev) => {
      const head = prev.slice(0, currentIndex + 1);
      const tail = prev.slice(currentIndex + 1).filter((id) => id !== currentVerb.id);

      if (status === 'Por reforzar') {
        const insertPos = Math.min(5, tail.length);
        tail.splice(insertPos, 0, currentVerb.id);
      } else if (status === 'En repaso') {
        const insertPos = Math.min(12, tail.length);
        tail.splice(insertPos, 0, currentVerb.id);
      }

      return [...head, ...tail];
    });

    setCurrentIndex((idx) => idx + 1);
    setFlipped(false);
    setPresentInput('');
    setPastInput('');
    setPerfectInput('');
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
    let matchedPerfect = false;

    const results = combined.map((word) => {
      const isPres = isVerbAnswerMatch(word, currentVerb.present_form);
      const isPast = isVerbAnswerMatch(word, currentVerb.past_form);
      const isPerf = Boolean(
        currentVerb.present_perfect_form &&
          isVerbAnswerMatch(word, currentVerb.present_perfect_form)
      );
      if (isPres) matchedPresent = true;
      if (isPast) matchedPast = true;
      if (isPerf) matchedPerfect = true;

      const matches: Array<'present' | 'past' | 'perfect'> = [];
      if (isPres) matches.push('present');
      if (isPast) matches.push('past');
      if (isPerf) matches.push('perfect');
      return { word, matches };
    });

    setGuessChecked({
      results,
      matchedPresent,
      matchedPast,
      matchedPerfect,
      anyMatch: matchedPresent || matchedPast || matchedPerfect,
    });
    speakEnglish(
      `${currentVerb.present_form}. ${currentVerb.past_form}. ${currentVerb.present_perfect_form}`
    );
  }

  function handleCheckTyping(e: FormEvent) {
    e.preventDefault();
    if (!currentVerb || checked) return;
    const presentOk = isVerbAnswerMatch(presentInput, currentVerb.present_form);
    const pastOk = isVerbAnswerMatch(pastInput, currentVerb.past_form);
    const perfectOk = currentVerb.present_perfect_form
      ? isVerbAnswerMatch(perfectInput, currentVerb.present_perfect_form)
      : true;
    setChecked({ presentOk, pastOk, perfectOk });
    speakEnglish(
      `${currentVerb.present_form}. ${currentVerb.past_form}. ${currentVerb.present_perfect_form}`
    );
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
            Escritura (3 tiempos)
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
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => startNewSession(filteredPool)}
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
      ) : pendingPool.length === 0 ? (
        <div className="empty-state">
          <div className="celebration-badge" aria-hidden="true">
            <TrophyIcon className="icon-xl" />
          </div>
          <h3>¡Todos los verbos de este mazo están dominados!</h3>
          <p>
            Los verbos que ya dominaste no volverán a aparecer aquí a menos que reinicies los
            dominados.
          </p>
          <div className="empty-actions">
            {deckFilter !== 'all' && urgentCount > 0 && (
              <button type="button" className="btn-secondary" onClick={() => setDeckFilter('all')}>
                Ver pendientes ({urgentCount})
              </button>
            )}
            {masteredCount > 0 && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => void onResetMastered()}
              >
                <ArrowPathIcon className="icon-sm" />
                Reiniciar dominados ({masteredCount})
              </button>
            )}
          </div>
        </div>
      ) : sessionDone ? (
        <div className="empty-state">
          <div className="celebration-badge" aria-hidden="true">
            <TrophyIcon className="icon-xl" />
          </div>
          <h3>¡Ronda completada!</h3>
          <p>
            Repasaste <strong>{sessionReviewed}</strong> tarjetas con{' '}
            <strong>
              {sessionReviewed > 0 ? Math.round((sessionCorrect / sessionReviewed) * 100) : 0}%
            </strong>{' '}
            de precisión. Aún tienes <strong>{pendingPool.length}</strong> verbos pendientes por
            dominar.
          </p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => startNewSession(filteredPool)}
          >
            <ArrowPathIcon className="icon-sm" />
            Continuar con pendientes
          </button>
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
                  currentVerb.past_form,
                  currentVerb.present_perfect_form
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
              <span className="prompt-label">
                ¿Cómo se dice en inglés (Presente, Pasado y Presente Perfecto)?
              </span>
              <h2 className="prompt-es">{currentVerb.translation}</h2>
              {currentVerb.pattern && <span className="pattern-tag">Patrón: {currentVerb.pattern}</span>}
            </div>
          ) : (
            <div className="study-prompt study-prompt-compact">
              <span className="prompt-label">
                Observa la imagen y escribe los posibles verbos en inglés (presente, pasado o
                presente perfecto)
              </span>
              {showHint && !guessChecked && (
                <span className="pattern-tag">
                  <LightBulbIcon className="icon-sm" />
                  Presente: &ldquo;{currentVerb.present_form[0]}...&rdquo; · Pasado: &ldquo;
                  {currentVerb.past_form[0]}...&rdquo;
                  {currentVerb.present_perfect_form
                    ? ` · Perf.: "${currentVerb.present_perfect_form.slice(0, 6)}..."`
                    : ''}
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
                      {guessChecked.matchedPresent &&
                      guessChecked.matchedPast &&
                      guessChecked.matchedPerfect
                        ? '¡Excelente! Acertaste los 3 tiempos'
                        : guessChecked.anyMatch
                          ? `¡Bien! Acertaste: ${[
                              guessChecked.matchedPresent ? 'Presente' : null,
                              guessChecked.matchedPast ? 'Pasado' : null,
                              guessChecked.matchedPerfect ? 'Presente perfecto' : null,
                            ]
                              .filter(Boolean)
                              .join(', ')}`
                          : 'Ninguno de tus intentos coincidió con este verbo'}
                    </span>
                    <button
                      type="button"
                      className="audio-btn"
                      onClick={() =>
                        speakEnglish(
                          `${currentVerb.present_form}. ${currentVerb.past_form}. ${currentVerb.present_perfect_form}`
                        )
                      }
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
                          className={`guess-chip ${item.matches.length === 0 ? 'guess-chip-bad' : 'guess-chip-ok'}`}
                        >
                          {item.matches.length === 0 ? (
                            <XCircleSolid className="icon-sm" />
                          ) : (
                            <CheckCircleSolid className="icon-sm" />
                          )}
                          {item.word}
                          {item.matches.length > 0 && (
                            <small>
                              {item.matches
                                .map((m) =>
                                  m === 'present'
                                    ? 'Presente'
                                    : m === 'past'
                                      ? 'Pasado'
                                      : 'Presente perfecto'
                                )
                                .join(' / ')}
                            </small>
                          )}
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
                    <div className="form-box form-box-perfect">
                      <span className="form-box-label">Presente perfecto</span>
                      <div className="form-box-word">
                        <strong>{currentVerb.present_perfect_form}</strong>
                        <button
                          type="button"
                          className="audio-btn"
                          title="Escuchar presente perfecto"
                          onClick={() => speakEnglish(currentVerb.present_perfect_form)}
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
                          currentVerb.past_form,
                          currentVerb.present_perfect_form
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
                      <small>En 5 verbos</small>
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
                      <small>En 12 verbos</small>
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
                      <small>No volverá a salir</small>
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
                    speakEnglish(
                      `${currentVerb.present_form}. ${currentVerb.past_form}. ${currentVerb.present_perfect_form}`
                    );
                  }}
                >
                  <EyeIcon className="icon" />
                  Mostrar Presente, Pasado y Presente Perfecto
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
                  <div className="form-box form-box-perfect">
                    <span className="form-box-label">Presente Perfecto</span>
                    <div className="form-box-word">
                      <strong>{currentVerb.present_perfect_form}</strong>
                      <button
                        type="button"
                        className="audio-btn"
                        title="Escuchar presente perfecto"
                        onClick={() => speakEnglish(currentVerb.present_perfect_form)}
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
                        currentVerb.past_form,
                        currentVerb.present_perfect_form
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
                    <small>En 5 verbos</small>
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
                    <small>En 12 verbos</small>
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
                    <small>No volverá a salir</small>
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

                <label className="field">
                  <span>Presente Perfecto</span>
                  <input
                    type="text"
                    disabled={Boolean(checked)}
                    placeholder={
                      showHint && currentVerb.present_perfect_form
                        ? `Ej. "${currentVerb.present_perfect_form.slice(0, 7)}..."`
                        : 'Ej. have written'
                    }
                    value={perfectInput}
                    onChange={(e) => setPerfectInput(e.target.value)}
                    className={checked ? (checked.perfectOk ? 'input-ok' : 'input-bad') : ''}
                  />
                  {checked && !checked.perfectOk && (
                    <span className="correction">
                      Correcto: <strong>{currentVerb.present_perfect_form}</strong>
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
                  <div
                    className={`feedback-banner ${
                      checked.presentOk && checked.pastOk && checked.perfectOk ? 'ok' : 'bad'
                    }`}
                  >
                    <span className="feedback-banner-text">
                      {checked.presentOk && checked.pastOk && checked.perfectOk ? (
                        <>
                          <CheckCircleSolid className="icon" />
                          ¡Exacto! {currentVerb.present_form} → {currentVerb.past_form} →{' '}
                          {currentVerb.present_perfect_form}
                        </>
                      ) : (
                        <>
                          <XCircleSolid className="icon" />
                          Repasa: <strong>{currentVerb.present_form}</strong> →{' '}
                          <strong>{currentVerb.past_form}</strong> →{' '}
                          <strong>{currentVerb.present_perfect_form}</strong>
                        </>
                      )}
                    </span>
                    <button
                      type="button"
                      className="audio-btn"
                      onClick={() =>
                        speakEnglish(
                          `${currentVerb.present_form}. ${currentVerb.past_form}. ${currentVerb.present_perfect_form}`
                        )
                      }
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
                          currentVerb.past_form,
                          currentVerb.present_perfect_form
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
                    {checked.presentOk && checked.pastOk && checked.perfectOk ? (
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => void handleRate('Dominado', true)}
                      >
                        Marcar dominado y seguir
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
