import { FormEvent, useEffect, useMemo, useState } from 'react';
import type { VerbCard, VerbStatus } from '../types/card';
import { isVerbAnswerMatch, speakEnglish, splitHighlightedText } from '../utils/helpers';

type TrainingMode = 'flashcard' | 'typing' | 'image_guess';
type DeckFilter = 'priority' | 'all' | 'irregular' | 'regular' | 'with_image';

interface TrainingArenaProps {
  verbs: VerbCard[];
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

export function TrainingArena({ verbs, onReview, onEditVerb }: TrainingArenaProps) {
  const [mode, setMode] = useState<TrainingMode>('image_guess');
  const [deckFilter, setDeckFilter] = useState<DeckFilter>('priority');
  const [queueIds, setQueueIds] = useState<number[]>([]);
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

  function startNewSession(pool: VerbCard[]) {
    // En prioridad, poner primero "Por reforzar", luego "En repaso" barajados
    if (deckFilter === 'priority') {
      const reinforce = shuffle(pool.filter((v) => v.status === 'Por reforzar'));
      const review = shuffle(pool.filter((v) => v.status === 'En repaso'));
      const rest = shuffle(pool.filter((v) => v.status === 'Dominado'));
      setQueueIds([...reinforce, ...review, ...rest].map((v) => v.id));
    } else {
      setQueueIds(shuffle(pool).map((v) => v.id));
    }
    setCurrentIndex(0);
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
    startNewSession(filteredPool);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deckFilter, verbs.length]);

  const currentVerb = queueIds[currentIndex] ? verbMap.get(queueIds[currentIndex]) ?? null : null;
  const sessionDone = queueIds.length > 0 && currentIndex >= queueIds.length;

  async function handleRate(status: VerbStatus, correct: boolean) {
    if (!currentVerb) return;
    await onReview(currentVerb.id, status, correct);

    setSessionReviewed((n) => n + 1);
    if (correct) {
      setSessionCorrect((n) => n + 1);
      setStreak((s) => s + 1);
    } else {
      setStreak(0);
      // Repetir este verbo 3 tarjetas más adelante en la misma sesión para reforzar memoria
      setQueueIds((prev) => {
        const next = [...prev];
        const insertPos = Math.min(currentIndex + 3, next.length);
        next.splice(insertPos, 0, currentVerb.id);
        return next;
      });
    }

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
            🖼️ Solo Imagen (sin traducción)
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
            🃏 Flashcards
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
            ⌨️ Escribir Presente y Pasado
          </button>
        </div>

        <div className="deck-filters">
          <select
            aria-label="Mazo de estudio"
            value={deckFilter}
            onChange={(e) => setDeckFilter(e.target.value as DeckFilter)}
          >
            <option value="priority">
              🎯 Prioridad (Por reforzar / En repaso: {urgentCount})
            </option>
            <option value="all">📚 Todos los verbos ({verbs.length})</option>
            <option value="irregular">
              ⚡ Solo Irregulares ({verbs.filter((v) => v.verb_type === 'irregular').length})
            </option>
            <option value="regular">
              📏 Solo Regulares ({verbs.filter((v) => v.verb_type === 'regular').length})
            </option>
            <option value="with_image">🖼️ Solo con imagen ({withImageCount})</option>
          </select>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => startNewSession(filteredPool)}
          >
            🔀 Barajar
          </button>
        </div>
      </div>

      <div className="session-bar">
        <span>
          Tarjeta{' '}
          <strong>
            {Math.min(currentIndex + 1, queueIds.length)} / {queueIds.length}
          </strong>
        </span>
        <span>
          Repasadas hoy: <strong>{sessionReviewed}</strong>
        </span>
        <span>
          Aciertos:{' '}
          <strong>
            {sessionReviewed > 0 ? Math.round((sessionCorrect / sessionReviewed) * 100) : 0}%
          </strong>
        </span>
        <span className="streak-pill">🔥 Racha: {streak}</span>
      </div>

      {filteredPool.length === 0 ? (
        <div className="empty-state">
          <h3>No hay verbos en este filtro</h3>
          <p>
            {deckFilter === 'with_image'
              ? 'Aún no has subido imágenes a tus verbos. Puedes subir una desde "+ Subir palabra" o editar cualquier verbo.'
              : 'Agrega tu primer verbo para comenzar a entrenar.'}
          </p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setDeckFilter('all')}
          >
            Ver todos los verbos
          </button>
        </div>
      ) : sessionDone ? (
        <div className="empty-state">
          <div className="celebration">🎉</div>
          <h3>¡Sesión completada!</h3>
          <p>
            Repasaste <strong>{sessionReviewed}</strong> tarjetas con{' '}
            <strong>
              {sessionReviewed > 0 ? Math.round((sessionCorrect / sessionReviewed) * 100) : 0}%
            </strong>{' '}
            de aciertos.
          </p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => startNewSession(filteredPool)}
          >
            Iniciar otra ronda
          </button>
        </div>
      ) : currentVerb ? (
        <article className="study-card">
          <div className="study-card-header">
            <div className="badge-group">
              <span className={`pill pill-${currentVerb.verb_type}`}>
                {currentVerb.verb_type === 'irregular' ? 'Irregular' : 'Regular'}
              </span>
              {currentVerb.ed_sound && <span className="pill pill-neutral">-ed {currentVerb.ed_sound}</span>}
              <span className={`pill status-${currentVerb.status.replace(/\s+/g, '-').toLowerCase()}`}>
                {currentVerb.status}
              </span>
            </div>
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => onEditVerb(currentVerb)}
            >
              📷 {currentVerb.image_url ? 'Editar / Imagen' : 'Subir imagen / texto'}
            </button>
          </div>

          {currentVerb.image_url && (
            <div className={mode === 'image_guess' ? 'study-image-wrap study-image-hero' : 'study-image-wrap'}>
              <img src={currentVerb.image_url} alt={mode === 'image_guess' ? 'Adivina el verbo' : currentVerb.present_form} />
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
                Mira la imagen y escribe los posibles verbos en inglés (presente o pasado)
              </span>
              {showHint && !guessChecked && (
                <span className="pattern-tag">
                  💡 Pista: empieza con &ldquo;{currentVerb.present_form[0]}...&rdquo; · Pasado con &ldquo;{currentVerb.past_form[0]}...&rdquo;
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
                      placeholder="Escribe posibles verbos (ej. buy, shop, bought) y pulsa Enter o +"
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
                      + Agregar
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
                            ✕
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
                      💡 Pista de letra
                    </button>
                    <button
                      type="submit"
                      className="btn-primary"
                      disabled={guessList.length === 0 && !guessInput.trim()}
                    >
                      Verificar posibles verbos
                    </button>
                  </div>
                </>
              ) : (
                <div className="typing-feedback">
                  <div className={`feedback-banner ${guessChecked.anyMatch ? 'ok' : 'bad'}`}>
                    {guessChecked.matchedPresent && guessChecked.matchedPast ? (
                      <span>🎯 ¡Excelente! Acertaste tanto Presente como Pasado</span>
                    ) : guessChecked.anyMatch ? (
                      <span>
                        ✅ ¡Bien! Acertaste el {guessChecked.matchedPresent ? 'Presente' : 'Pasado'}
                      </span>
                    ) : (
                      <span>❌ Ninguno de tus intentos coincidió con este verbo</span>
                    )}
                    <button
                      type="button"
                      className="audio-btn"
                      onClick={() => speakEnglish(`${currentVerb.present_form}. ${currentVerb.past_form}`)}
                    >
                      🔊
                    </button>
                  </div>

                  <div className="guess-results-box">
                    <span className="guess-results-label">Tus intentos:</span>
                    <div className="guess-chips">
                      {guessChecked.results.map((item, idx) => (
                        <span
                          key={`${item.word}-${idx}`}
                          className={`guess-chip ${item.match === 'none' ? 'guess-chip-bad' : 'guess-chip-ok'}`}
                        >
                          {item.match === 'none' ? '✗' : '✓'} {item.word}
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
                          onClick={() => speakEnglish(currentVerb.present_form)}
                        >
                          🔊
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
                          onClick={() => speakEnglish(currentVerb.past_form)}
                        >
                          🔊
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
                          🔊 Escuchar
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

                  {currentVerb.note && <p className="study-note">💡 {currentVerb.note}</p>}

                  <div className="rating-bar">
                    <button
                      type="button"
                      className="rate-btn rate-again"
                      onClick={() => void handleRate('Por reforzar', false)}
                    >
                      😅 Repetir pronto
                      <small>Por reforzar</small>
                    </button>
                    <button
                      type="button"
                      className="rate-btn rate-hard"
                      onClick={() => void handleRate('En repaso', guessChecked.anyMatch)}
                    >
                      🤔 En repaso
                      <small>Seguir practicando</small>
                    </button>
                    <button
                      type="button"
                      className="rate-btn rate-easy"
                      onClick={() => void handleRate('Dominado', true)}
                    >
                      ✅ ¡Lo dominé!
                      <small>Siguiente imagen</small>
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
                        🔊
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
                        🔊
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
                        🔊 Escuchar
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

                {currentVerb.note && <p className="study-note">💡 {currentVerb.note}</p>}

                <div className="rating-bar">
                  <button
                    type="button"
                    className="rate-btn rate-again"
                    onClick={() => void handleRate('Por reforzar', false)}
                  >
                    😅 Olvidé
                    <small>Repetir pronto</small>
                  </button>
                  <button
                    type="button"
                    className="rate-btn rate-hard"
                    onClick={() => void handleRate('En repaso', true)}
                  >
                    🤔 Me costó
                    <small>En repaso</small>
                  </button>
                  <button
                    type="button"
                    className="rate-btn rate-easy"
                    onClick={() => void handleRate('Dominado', true)}
                  >
                    ✅ ¡Lo sé!
                    <small>Dominado</small>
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
                    placeholder={showHint ? `Empieza con "${currentVerb.present_form[0]}..."` : 'Escribe en presente'}
                    value={presentInput}
                    onChange={(e) => setPresentInput(e.target.value)}
                    className={
                      checked ? (checked.presentOk ? 'input-ok' : 'input-bad') : ''
                    }
                  />
                  {checked && !checked.presentOk && (
                    <span className="correction">Correcto: <strong>{currentVerb.present_form}</strong></span>
                  )}
                </label>

                <label className="field">
                  <span>Pasado Simple</span>
                  <input
                    type="text"
                    disabled={Boolean(checked)}
                    placeholder={showHint ? `Empieza con "${currentVerb.past_form[0]}..."` : 'Escribe en pasado'}
                    value={pastInput}
                    onChange={(e) => setPastInput(e.target.value)}
                    className={
                      checked ? (checked.pastOk ? 'input-ok' : 'input-bad') : ''
                    }
                  />
                  {checked && !checked.pastOk && (
                    <span className="correction">Correcto: <strong>{currentVerb.past_form}</strong></span>
                  )}
                </label>
              </div>

              {!checked ? (
                <div className="typing-actions">
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setShowHint(true)}
                  >
                    💡 Pista
                  </button>
                  <button type="submit" className="btn-primary">
                    Comprobar
                  </button>
                </div>
              ) : (
                <div className="typing-feedback">
                  <div className={`feedback-banner ${checked.presentOk && checked.pastOk ? 'ok' : 'bad'}`}>
                    {checked.presentOk && checked.pastOk ? (
                      <span>🎯 ¡Exacto! {currentVerb.present_form} → {currentVerb.past_form}</span>
                    ) : (
                      <span>
                        ✍️ Repasa: <strong>{currentVerb.present_form}</strong> →{' '}
                        <strong>{currentVerb.past_form}</strong>
                      </span>
                    )}
                    <button
                      type="button"
                      className="audio-btn"
                      onClick={() => speakEnglish(`${currentVerb.present_form}. ${currentVerb.past_form}`)}
                    >
                      🔊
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

                  {currentVerb.note && <p className="study-note">💡 {currentVerb.note}</p>}

                  <div className="typing-next">
                    {checked.presentOk && checked.pastOk ? (
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => void handleRate('Dominado', true)}
                      >
                        Siguiente verbo →
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="btn-danger-soft"
                          onClick={() => void handleRate('Por reforzar', false)}
                        >
                          Repetir pronto →
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => void handleRate('En repaso', false)}
                        >
                          Dejar en repaso →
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
