import { useEffect, useMemo, useState } from 'react';
import { TrainingArena } from './components/TrainingArena';
import { VerbFormModal } from './components/VerbFormModal';
import { VerbLibrary } from './components/VerbLibrary';
import {
  createVerb,
  deleteVerb,
  loadVerbs,
  resetExcelVerbs,
  reviewVerb,
  updateVerb,
  type StorageMode,
} from './services/api';
import type { CreateVerbInput, VerbCard, VerbStatus } from './types/card';

type TabView = 'train' | 'library';

export function App() {
  const [verbs, setVerbs] = useState<VerbCard[]>([]);
  const [storageMode, setStorageMode] = useState<StorageMode>('local');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabView>('train');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVerb, setEditingVerb] = useState<VerbCard | null>(null);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      try {
        const result = await loadVerbs();
        setVerbs(result.cards);
        setStorageMode(result.mode);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al cargar los verbos');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const stats = useMemo(() => {
    const total = verbs.length;
    const mastered = verbs.filter((v) => v.status === 'Dominado').length;
    const reviewing = verbs.filter((v) => v.status === 'En repaso').length;
    const reinforce = verbs.filter((v) => v.status === 'Por reforzar').length;
    const irregular = verbs.filter((v) => v.verb_type === 'irregular').length;
    const regular = verbs.filter((v) => v.verb_type === 'regular').length;
    const pct = total > 0 ? Math.round((mastered / total) * 100) : 0;
    return { total, mastered, reviewing, reinforce, irregular, regular, pct };
  }, [verbs]);

  async function handleSaveVerb(input: CreateVerbInput, editingId?: number) {
    setError(null);
    if (editingId) {
      const updated = await updateVerb(editingId, input, storageMode);
      setVerbs((prev) => prev.map((v) => (v.id === editingId ? updated : v)));
    } else {
      const created = await createVerb(input, storageMode);
      setVerbs((prev) => [created, ...prev]);
    }
  }

  async function handleReview(id: number, status: VerbStatus, correct: boolean) {
    setError(null);
    const updated = await reviewVerb(id, status, correct, storageMode);
    setVerbs((prev) => prev.map((v) => (v.id === id ? updated : v)));
  }

  async function handleDelete(id: number) {
    setError(null);
    await deleteVerb(id, storageMode);
    setVerbs((prev) => prev.filter((v) => v.id !== id));
  }

  function openNewModal() {
    setEditingVerb(null);
    setModalOpen(true);
  }

  function openEditModal(verb: VerbCard) {
    setEditingVerb(verb);
    setModalOpen(true);
  }

  function handleResetExcel() {
    if (
      !window.confirm(
        '¿Restaurar los 111 verbos originales del Excel? Esto reemplazará tus cambios locales.'
      )
    ) {
      return;
    }
    const restored = resetExcelVerbs();
    setVerbs(restored);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <span className="brand-logo">🧠</span>
            <div>
              <h1>CARDLENGUAJE</h1>
              <p>Entrenamiento de Verbos en Inglés · Presente y Pasado</p>
            </div>
          </div>

          <div className="topbar-actions">
            <span
              className={`sync-badge ${storageMode === 'api' ? 'sync-api' : 'sync-local'}`}
              title={
                storageMode === 'api'
                  ? 'Conectado a la API Go + PostgreSQL'
                  : 'Guardado automático en tu navegador (los 111 verbos del Excel cargados)'
              }
            >
              ● {storageMode === 'api' ? 'API conectada' : 'Modo Local'}
            </span>
            <button type="button" className="btn-primary" onClick={openNewModal}>
              + Subir palabra / imagen
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        <section className="stats-grid" aria-label="Resumen de progreso">
          <div className="stat-card">
            <span className="stat-label">Verbos cargados</span>
            <strong className="stat-value">{stats.total}</strong>
            <small>
              {stats.irregular} irregulares · {stats.regular} regulares
            </small>
          </div>
          <div className="stat-card stat-mastered">
            <span className="stat-label">Dominados</span>
            <strong className="stat-value">{stats.mastered}</strong>
            <small>{stats.pct}% del total</small>
          </div>
          <div className="stat-card stat-review">
            <span className="stat-label">En repaso</span>
            <strong className="stat-value">{stats.reviewing}</strong>
            <small>Prioridad media</small>
          </div>
          <div className="stat-card stat-reinforce">
            <span className="stat-label">Por reforzar</span>
            <strong className="stat-value">{stats.reinforce}</strong>
            <small>Salen primero al entrenar</small>
          </div>
        </section>

        <nav className="main-tabs" aria-label="Vistas principales">
          <div className="tab-group">
            <button
              type="button"
              className={activeTab === 'train' ? 'tab active' : 'tab'}
              onClick={() => setActiveTab('train')}
            >
              🏋️ Entrenar ahora
            </button>
            <button
              type="button"
              className={activeTab === 'library' ? 'tab active' : 'tab'}
              onClick={() => setActiveTab('library')}
            >
              📖 Mis Verbos ({verbs.length})
            </button>
          </div>

          {storageMode === 'local' && (
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={handleResetExcel}
              title="Volver a los 111 verbos del archivo Excel"
            >
              ↺ Restaurar Excel
            </button>
          )}
        </nav>

        {error && <p className="error-banner">{error}</p>}

        {loading ? (
          <div className="empty-state">
            <p>Cargando tus verbos de entrenamiento...</p>
          </div>
        ) : activeTab === 'train' ? (
          <TrainingArena
            verbs={verbs}
            onReview={handleReview}
            onEditVerb={openEditModal}
          />
        ) : (
          <VerbLibrary
            verbs={verbs}
            onEdit={openEditModal}
            onDelete={handleDelete}
            onAddNew={openNewModal}
          />
        )}
      </main>

      <VerbFormModal
        open={modalOpen}
        editingVerb={editingVerb}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveVerb}
      />
    </div>
  );
}

export default App;
