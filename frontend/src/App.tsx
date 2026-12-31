import { useEffect, useMemo, useState } from 'react';
import {
  AcademicCapIcon,
  ArrowPathIcon,
  BookOpenIcon,
  CheckBadgeIcon,
  ClockIcon,
  CloudIcon,
  ComputerDesktopIcon,
  ExclamationTriangleIcon,
  PlusIcon,
  SparklesIcon,
  Squares2X2Icon,
} from '@heroicons/react/24/outline';
import { TrainingArena } from './components/TrainingArena';
import { VerbFormModal } from './components/VerbFormModal';
import { VerbLibrary } from './components/VerbLibrary';
import {
  createVerb,
  deleteVerb,
  loadVerbs,
  resetMasteredToReview,
  restoreMissingBaseVerbs,
  reviewVerb,
  updateVerb,
  type StorageMode,
} from './services/api';
import { buildInitialExcelVerbs } from './data/excelVerbs';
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
  const [sessionVersion, setSessionVersion] = useState(0);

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

  const missingBaseCount = useMemo(() => {
    const existing = new Set(verbs.map((v) => v.present_form.trim().toLowerCase()));
    return buildInitialExcelVerbs().filter(
      (v) => !existing.has(v.present_form.trim().toLowerCase())
    ).length;
  }, [verbs]);

  async function handleRestoreMissingVerbs() {
    if (missingBaseCount === 0) return;
    setError(null);
    try {
      const merged = await restoreMissingBaseVerbs(verbs, storageMode);
      setVerbs(merged);
      setSessionVersion((v) => v + 1);
      setActiveTab('train');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron recuperar los verbos');
    }
  }

  async function handleRestudyAllMastered() {
    if (stats.mastered === 0) return;
    if (
      !window.confirm(
        `¿Quitar el estado "Dominado" de tus ${stats.mastered} verbos para volver a estudiarlos todos? No se eliminará ningún verbo ni imagen.`
      )
    ) {
      return;
    }
    setError(null);
    try {
      const updated = await resetMasteredToReview(verbs, storageMode);
      setVerbs(updated);
      setSessionVersion((v) => v + 1);
      setActiveTab('train');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron reiniciar los verbos');
    }
  }

  function openNewModal() {
    setEditingVerb(null);
    setModalOpen(true);
  }

  function openEditModal(verb: VerbCard) {
    setEditingVerb(verb);
    setModalOpen(true);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <AcademicCapIcon className="icon-lg" />
            </div>
            <div>
              <h1>CARDLENGUAJE</h1>
              <p>Entrenamiento Visual de Verbos · Presente, Pasado y Presente Perfecto</p>
            </div>
          </div>

          <div className="topbar-actions">
            <span
              className={`sync-badge ${storageMode === 'api' ? 'sync-api' : 'sync-local'}`}
              title={
                storageMode === 'api'
                  ? 'Conectado a la API Go + PostgreSQL'
                  : 'Guardado automático en tu navegador'
              }
            >
              {storageMode === 'api' ? (
                <CloudIcon className="icon-sm" />
              ) : (
                <ComputerDesktopIcon className="icon-sm" />
              )}
              {storageMode === 'api' ? 'API conectada' : 'Modo Local'}
            </span>
            <button type="button" className="btn-primary" onClick={openNewModal}>
              <PlusIcon className="icon-sm" />
              Subir palabra
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        <section className="stats-grid" aria-label="Resumen de progreso">
          <div className="stat-card">
            <div className="stat-content">
              <span className="stat-label">Verbos cargados</span>
              <strong className="stat-value">{stats.total}</strong>
              <small>
                {stats.irregular} irregulares · {stats.regular} regulares
              </small>
            </div>
            <div className="stat-icon stat-icon-indigo" aria-hidden="true">
              <Squares2X2Icon className="icon-lg" />
            </div>
          </div>

          <div className="stat-card stat-mastered">
            <div className="stat-content">
              <span className="stat-label">Dominados</span>
              <strong className="stat-value">{stats.mastered}</strong>
              <small>{stats.pct}% del total</small>
            </div>
            <div className="stat-icon stat-icon-green" aria-hidden="true">
              <CheckBadgeIcon className="icon-lg" />
            </div>
          </div>

          <div className="stat-card stat-review">
            <div className="stat-content">
              <span className="stat-label">En repaso</span>
              <strong className="stat-value">{stats.reviewing}</strong>
              <small>Prioridad media</small>
            </div>
            <div className="stat-icon stat-icon-amber" aria-hidden="true">
              <ClockIcon className="icon-lg" />
            </div>
          </div>

          <div className="stat-card stat-reinforce">
            <div className="stat-content">
              <span className="stat-label">Por reforzar</span>
              <strong className="stat-value">{stats.reinforce}</strong>
              <small>Salen primero al entrenar</small>
            </div>
            <div className="stat-icon stat-icon-rose" aria-hidden="true">
              <ExclamationTriangleIcon className="icon-lg" />
            </div>
          </div>
        </section>

        <nav className="main-tabs" aria-label="Vistas principales">
          <div className="tab-group">
            <button
              type="button"
              className={activeTab === 'train' ? 'tab active' : 'tab'}
              onClick={() => setActiveTab('train')}
            >
              <SparklesIcon className="icon" />
              Entrenar ahora
            </button>
            <button
              type="button"
              className={activeTab === 'library' ? 'tab active' : 'tab'}
              onClick={() => setActiveTab('library')}
            >
              <BookOpenIcon className="icon" />
              Mis Verbos ({verbs.length})
            </button>
          </div>

          <div className="tab-actions">
            {missingBaseCount > 0 && (
              <button
                type="button"
                className="btn-primary btn-sm"
                onClick={() => void handleRestoreMissingVerbs()}
                title="Recuperar los verbos que faltan en tu biblioteca para volver a estudiarlos"
              >
                <ArrowPathIcon className="icon-sm" />
                Recuperar verbos (+{missingBaseCount})
              </button>
            )}
            {stats.mastered > 0 && (
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => void handleRestudyAllMastered()}
                title="Reiniciar los verbos dominados para que vuelvan a aparecer al entrenar"
              >
                <ArrowPathIcon className="icon-sm" />
                Reiniciar dominados ({stats.mastered})
              </button>
            )}
          </div>
        </nav>

        {error && <p className="error-banner">{error}</p>}

        {loading ? (
          <div className="empty-state">
            <p>Cargando tus verbos de entrenamiento...</p>
          </div>
        ) : activeTab === 'train' ? (
          <TrainingArena
            verbs={verbs}
            sessionVersion={sessionVersion}
            masteredCount={stats.mastered}
            onReview={handleReview}
            onEditVerb={openEditModal}
            onResetMastered={handleRestudyAllMastered}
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
