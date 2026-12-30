import { FormEvent, useEffect, useState } from 'react';
import { createCard, deleteCard, listCards } from './services/api';
import type { Card } from './types/card';

export function App() {
  const [cards, setCards] = useState<Card[]>([]);
  const [frontText, setFrontText] = useState('');
  const [backText, setBackText] = useState('');
  const [language, setLanguage] = useState('Inglés');
  const [exampleText, setExampleText] = useState('');
  const [flippedIds, setFlippedIds] = useState<Record<number, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void loadCards();
  }, []);

  async function loadCards() {
    setLoading(true);
    setError(null);
    try {
      const data = await listCards();
      setCards(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de conexión con la API');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!frontText.trim() || !backText.trim() || !language.trim()) return;

    setError(null);
    try {
      const created = await createCard({
        front_text: frontText.trim(),
        back_text: backText.trim(),
        language: language.trim(),
        example_text: exampleText.trim(),
      });
      setCards((prev) => [created, ...prev]);
      setFrontText('');
      setBackText('');
      setExampleText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar');
    }
  }

  async function handleDelete(id: number) {
    setError(null);
    try {
      await deleteCard(id);
      setCards((prev) => prev.filter((card) => card.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar');
    }
  }

  function toggleFlip(id: number) {
    setFlippedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <main className="container">
      <header className="header">
        <h1>CARDLENGUAJE</h1>
        <p>Tarjetas de estudio para idiomas — Go + Gin + PostgreSQL + React + TypeScript</p>
      </header>

      <section className="panel">
        <h2>Nueva tarjeta</h2>
        <form className="form" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Palabra o frase (frente)"
            value={frontText}
            onChange={(e) => setFrontText(e.target.value)}
            required
          />
          <input
            type="text"
            placeholder="Traducción (reverso)"
            value={backText}
            onChange={(e) => setBackText(e.target.value)}
            required
          />
          <input
            type="text"
            placeholder="Idioma (ej. Inglés)"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            required
          />
          <input
            type="text"
            placeholder="Ejemplo de uso (opcional)"
            value={exampleText}
            onChange={(e) => setExampleText(e.target.value)}
          />
          <button type="submit">Agregar tarjeta</button>
        </form>
      </section>

      {error && <p className="error">{error}</p>}

      <section className="grid">
        {loading ? (
          <p className="muted">Cargando tarjetas...</p>
        ) : cards.length === 0 ? (
          <p className="muted">Aún no hay tarjetas. Crea la primera arriba.</p>
        ) : (
          cards.map((card) => {
            const flipped = Boolean(flippedIds[card.id]);
            return (
              <article key={card.id} className="card">
                <div className="card-top">
                  <span className="badge">{card.language}</span>
                  <button
                    type="button"
                    className="delete-btn"
                    onClick={() => void handleDelete(card.id)}
                  >
                    Eliminar
                  </button>
                </div>
                <button
                  type="button"
                  className="card-body"
                  onClick={() => toggleFlip(card.id)}
                >
                  <strong>{flipped ? card.back_text : card.front_text}</strong>
                  {flipped && card.example_text && <small>{card.example_text}</small>}
                  <span className="hint">
                    {flipped ? 'Clic para ver frente' : 'Clic para ver traducción'}
                  </span>
                </button>
              </article>
            );
          })
        )}
      </section>
    </main>
  );
}

export default App;
