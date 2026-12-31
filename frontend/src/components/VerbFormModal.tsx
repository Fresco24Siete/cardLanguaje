import { ChangeEvent, DragEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  ArrowUpTrayIcon,
  CheckIcon,
  PhotoIcon,
  TrashIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import type { CreateVerbInput, VerbCard, VerbStatus, VerbType } from '../types/card';
import { compressImageFile, splitHighlightedText } from '../utils/helpers';

interface VerbFormModalProps {
  open: boolean;
  editingVerb: VerbCard | null;
  onClose: () => void;
  onSave: (input: CreateVerbInput, editingId?: number) => Promise<void>;
}

export function VerbFormModal({ open, editingVerb, onClose, onSave }: VerbFormModalProps) {
  const [presentForm, setPresentForm] = useState('');
  const [pastForm, setPastForm] = useState('');
  const [presentPerfectForm, setPresentPerfectForm] = useState('');
  const [translation, setTranslation] = useState('');
  const [verbType, setVerbType] = useState<VerbType>('irregular');
  const [exampleText, setExampleText] = useState('');
  const [note, setNote] = useState('');
  const [status, setStatus] = useState<VerbStatus>('Por reforzar');
  const [imageUrl, setImageUrl] = useState('');
  const [imageError, setImageError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingVerb) {
      setPresentForm(editingVerb.present_form);
      setPastForm(editingVerb.past_form);
      setPresentPerfectForm(editingVerb.present_perfect_form);
      setTranslation(editingVerb.translation);
      setVerbType(editingVerb.verb_type);
      setExampleText(editingVerb.example_text);
      setNote(editingVerb.note);
      setStatus(editingVerb.status);
      setImageUrl(editingVerb.image_url);
    } else {
      setPresentForm('');
      setPastForm('');
      setPresentPerfectForm('');
      setTranslation('');
      setVerbType('irregular');
      setExampleText('');
      setNote('');
      setStatus('Por reforzar');
      setImageUrl('');
    }
    setImageError(null);
  }, [open, editingVerb]);

  if (!open) return null;

  async function processFile(file: File) {
    setImageError(null);
    if (!file.type.startsWith('image/')) {
      setImageError('Por favor selecciona un archivo de imagen (PNG, JPG, WebP).');
      return;
    }
    try {
      const compressed = await compressImageFile(file);
      setImageUrl(compressed);
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'No se pudo procesar la imagen');
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) void processFile(file);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!presentForm.trim() || !pastForm.trim() || !translation.trim()) return;
    setSaving(true);
    try {
      await onSave(
        {
          present_form: presentForm.trim(),
          past_form: pastForm.trim(),
          present_perfect_form: presentPerfectForm.trim(),
          translation: translation.trim(),
          verb_type: verbType,
          example_text: exampleText.trim(),
          note: note.trim(),
          image_url: imageUrl.trim(),
          status,
        },
        editingVerb?.id
      );
      onClose();
    } finally {
      setSaving(false);
    }
  }

  const highlightedPreview = splitHighlightedText(
    exampleText,
    presentForm,
    pastForm,
    presentPerfectForm
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>{editingVerb ? `Editar verbo: ${editingVerb.present_form}` : 'Subir nuevo verbo'}</h2>
            <p className="muted-sm">
              Sube una imagen, escribe la palabra en presente, pasado y presente perfecto, y añade un texto usándola.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar">
            <XMarkIcon className="icon" />
          </button>
        </div>

        <form className="verb-form" onSubmit={handleSubmit}>
          <div className="form-row-3">
            <label className="field">
              <span>Verbo en Presente *</span>
              <input
                type="text"
                placeholder="Ej. Write"
                value={presentForm}
                onChange={(e) => setPresentForm(e.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Verbo en Pasado *</span>
              <input
                type="text"
                placeholder="Ej. Wrote"
                value={pastForm}
                onChange={(e) => setPastForm(e.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Presente Perfecto</span>
              <input
                type="text"
                placeholder="Ej. Have written"
                value={presentPerfectForm}
                onChange={(e) => setPresentPerfectForm(e.target.value)}
              />
            </label>
          </div>

          <div className="form-row-2">
            <label className="field">
              <span>Significado en Español *</span>
              <input
                type="text"
                placeholder="Ej. Escribir"
                value={translation}
                onChange={(e) => setTranslation(e.target.value)}
                required
              />
            </label>
            <div className="form-row-2">
              <label className="field">
                <span>Tipo</span>
                <select value={verbType} onChange={(e) => setVerbType(e.target.value as VerbType)}>
                  <option value="irregular">Irregular</option>
                  <option value="regular">Regular</option>
                </select>
              </label>
              <label className="field">
                <span>Estado</span>
                <select value={status} onChange={(e) => setStatus(e.target.value as VerbStatus)}>
                  <option value="Por reforzar">Por reforzar</option>
                  <option value="En repaso">En repaso</option>
                  <option value="Dominado">Dominado</option>
                </select>
              </label>
            </div>
          </div>

          <label className="field">
            <span>Texto o frase con la palabra (en inglés)</span>
            <textarea
              rows={3}
              placeholder="Ej. Yesterday I wrote a long letter to my friend in English."
              value={exampleText}
              onChange={(e) => setExampleText(e.target.value)}
            />
            {exampleText.trim() && (presentForm.trim() || pastForm.trim()) && (
              <div className="text-preview">
                <small>Vista previa:</small>{' '}
                {highlightedPreview.map((part, i) =>
                  part.highlight ? (
                    <mark key={i} className="word-mark">
                      {part.text}
                    </mark>
                  ) : (
                    <span key={i}>{part.text}</span>
                  )
                )}
              </div>
            )}
          </label>

          <div className="field">
            <span>Imagen de memoria visual (opcional)</span>
            <div
              className={`dropzone ${dragging ? 'dragging' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              {imageUrl ? (
                <div className="dropzone-preview">
                  <img src={imageUrl} alt="Vista previa" />
                  <div className="dropzone-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <PhotoIcon className="icon-sm" />
                      Cambiar imagen
                    </button>
                    <button
                      type="button"
                      className="btn-danger-ghost btn-sm"
                      onClick={() => setImageUrl('')}
                    >
                      <TrashIcon className="icon-sm" />
                      Quitar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="dropzone-empty">
                  <div className="dropzone-icon-wrap" aria-hidden="true">
                    <ArrowUpTrayIcon className="icon-lg" />
                  </div>
                  <strong>Haz clic o arrastra una imagen aquí</strong>
                  <small>PNG, JPG o WebP — se optimiza automáticamente</small>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={handleFileChange}
              />
            </div>
            <input
              type="url"
              className="url-input"
              placeholder="O pega una URL de imagen (https://...)"
              value={imageUrl.startsWith('data:') ? '' : imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
            />
            {imageError && <span className="field-error">{imageError}</span>}
          </div>

          <label className="field">
            <span>Nota de pronunciación o pista (opcional)</span>
            <input
              type="text"
              placeholder="Ej. w muda (/roʊt/)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              <CheckIcon className="icon-sm" />
              {saving ? 'Guardando...' : editingVerb ? 'Guardar cambios' : 'Agregar al entrenamiento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
