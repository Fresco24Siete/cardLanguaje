import { useMemo, useState } from 'react';
import {
  ArrowLongRightIcon,
  LightBulbIcon,
  MagnifyingGlassIcon,
  PencilSquareIcon,
  PhotoIcon,
  PlusIcon,
  SpeakerWaveIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import type { VerbCard, VerbStatus, VerbType } from '../types/card';
import { speakEnglish, splitHighlightedText } from '../utils/helpers';

interface VerbLibraryProps {
  verbs: VerbCard[];
  onEdit: (verb: VerbCard) => void;
  onDelete: (id: number) => Promise<void>;
  onAddNew: () => void;
}

export function VerbLibrary({ verbs, onEdit, onDelete, onAddNew }: VerbLibraryProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | VerbType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | VerbStatus>('all');
  const [onlyWithImage, setOnlyWithImage] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return verbs.filter((v) => {
      if (typeFilter !== 'all' && v.verb_type !== typeFilter) return false;
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (onlyWithImage && !v.image_url) return false;
      if (!q) return true;
      return (
        v.present_form.toLowerCase().includes(q) ||
        v.past_form.toLowerCase().includes(q) ||
        v.present_perfect_form.toLowerCase().includes(q) ||
        v.translation.toLowerCase().includes(q) ||
        v.example_text.toLowerCase().includes(q)
      );
    });
  }, [verbs, search, typeFilter, statusFilter, onlyWithImage]);

  return (
    <section className="library-shell">
      <div className="library-toolbar">
        <div className="search-wrap">
          <MagnifyingGlassIcon className="icon search-icon" aria-hidden="true" />
          <input
            type="search"
            className="search-input"
            placeholder="Buscar por presente, pasado, presente perfecto, español o texto..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          aria-label="Filtrar por tipo"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | VerbType)}
        >
          <option value="all">Todos los tipos</option>
          <option value="irregular">Irregulares</option>
          <option value="regular">Regulares</option>
        </select>
        <select
          aria-label="Filtrar por estado"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | VerbStatus)}
        >
          <option value="all">Todos los estados</option>
          <option value="Por reforzar">Por reforzar</option>
          <option value="En repaso">En repaso</option>
          <option value="Dominado">Dominado</option>
        </select>
        <label className="checkbox-pill">
          <input
            type="checkbox"
            checked={onlyWithImage}
            onChange={(e) => setOnlyWithImage(e.target.checked)}
          />
          <PhotoIcon className="icon-sm" />
          <span>Con imagen</span>
        </label>
      </div>

      <div className="library-meta">
        <span>
          Mostrando <strong>{filtered.length}</strong> de {verbs.length} verbos
        </span>
        <button type="button" className="btn-primary btn-sm" onClick={onAddNew}>
          <PlusIcon className="icon-sm" />
          Subir nuevo verbo
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <h3>Sin resultados</h3>
          <p>No se encontraron verbos con los filtros actuales.</p>
        </div>
      ) : (
        <div className="verb-grid">
          {filtered.map((verb) => (
            <article key={verb.id} className="verb-card">
              {verb.image_url && (
                <div className="verb-card-img">
                  <img src={verb.image_url} alt={verb.present_form} loading="lazy" />
                </div>
              )}
              <div className="verb-card-body">
                <div className="verb-card-top">
                  <div className="badge-group">
                    <span className={`pill pill-${verb.verb_type}`}>
                      {verb.verb_type === 'irregular' ? 'Irregular' : 'Regular'}
                    </span>
                    <span className={`pill status-${verb.status.replace(/\s+/g, '-').toLowerCase()}`}>
                      {verb.status}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="audio-btn"
                    title="Escuchar pronunciación"
                    onClick={() =>
                      speakEnglish(
                        `${verb.present_form}. ${verb.past_form}. ${verb.present_perfect_form}`
                      )
                    }
                  >
                    <SpeakerWaveIcon className="icon-sm" />
                  </button>
                </div>

                <div className="verb-trio">
                  <div>
                    <small>Presente</small>
                    <strong>{verb.present_form}</strong>
                  </div>
                  <ArrowLongRightIcon className="icon arrow-icon" aria-hidden="true" />
                  <div>
                    <small>Pasado</small>
                    <strong className="past-accent">{verb.past_form}</strong>
                  </div>
                  <div className="verb-perfect-row">
                    <small>Presente perfecto</small>
                    <strong className="perfect-accent">{verb.present_perfect_form}</strong>
                  </div>
                </div>

                <p className="verb-translation">{verb.translation}</p>

                {verb.example_text && (
                  <p className="verb-example">
                    {splitHighlightedText(
                      verb.example_text,
                      verb.present_form,
                      verb.past_form,
                      verb.present_perfect_form
                    ).map((part, idx) =>
                      part.highlight ? (
                        <mark key={idx} className="word-mark">
                          {part.text}
                        </mark>
                      ) : (
                        <span key={idx}>{part.text}</span>
                      )
                    )}
                  </p>
                )}

                {verb.note && (
                  <small className="verb-note">
                    <LightBulbIcon className="icon-sm" />
                    <span>{verb.note}</span>
                  </small>
                )}

                <div className="verb-card-actions">
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => onEdit(verb)}
                  >
                    {verb.image_url ? (
                      <>
                        <PencilSquareIcon className="icon-sm" />
                        Editar
                      </>
                    ) : (
                      <>
                        <PhotoIcon className="icon-sm" />
                        Subir imagen
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className="btn-danger-ghost btn-sm"
                    onClick={() => void onDelete(verb.id)}
                  >
                    <TrashIcon className="icon-sm" />
                    Eliminar
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
