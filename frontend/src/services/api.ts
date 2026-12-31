import {
  buildInitialExcelVerbs,
  EXCEL_VERB_IMAGES,
  EXCEL_VERB_PRESENT_PERFECT,
} from '../data/excelVerbs';
import type { CreateVerbInput, UpdateVerbInput, VerbCard, VerbStatus } from '../types/card';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1';
const STORAGE_KEY = 'cardlenguaje_verbs_v2';

export type StorageMode = 'api' | 'local';

function resolveDefaultPresentPerfect(presentForm: string, pastForm: string): string {
  const mapped = EXCEL_VERB_PRESENT_PERFECT[presentForm.trim().toLowerCase()];
  if (mapped) return mapped;
  const fallbackPast = pastForm.trim();
  return fallbackPast ? `Have ${fallbackPast.toLowerCase()}` : '';
}

function enrichCard(card: VerbCard): { card: VerbCard; changed: boolean } {
  let changed = false;
  let next = card;

  const defaultImg = EXCEL_VERB_IMAGES[card.present_form];
  if (!card.image_url && defaultImg) {
    changed = true;
    next = { ...next, image_url: defaultImg };
  } else if (card.present_form === 'Mean' && card.image_url === '/verbs/mean.png' && defaultImg) {
    changed = true;
    next = { ...next, image_url: defaultImg };
  }

  if (!next.present_perfect_form) {
    const resolved = resolveDefaultPresentPerfect(next.present_form, next.past_form);
    if (resolved) {
      changed = true;
      next = { ...next, present_perfect_form: resolved };
    }
  }

  return { card: next, changed };
}

function readLocalVerbs(): VerbCard[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = buildInitialExcelVerbs();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as VerbCard[];
    if (!Array.isArray(parsed)) {
      const seeded = buildInitialExcelVerbs();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    // Rellenar automáticamente imágenes y presente perfecto en verbos guardados
    let changed = false;
    const enriched = parsed.map((card) => {
      const res = enrichCard(card);
      if (res.changed) changed = true;
      return res.card;
    });
    if (changed) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(enriched));
    }
    return enriched;
  } catch {
    return buildInitialExcelVerbs();
  }
}

function writeLocalVerbs(verbs: VerbCard[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(verbs));
}

async function fetchWithTimeout(input: RequestInfo | URL, init?: RequestInit, timeoutMs = 2000): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

export async function loadVerbs(): Promise<{ cards: VerbCard[]; mode: StorageMode }> {
  try {
    const res = await fetchWithTimeout(`${API_URL}/cards`);
    if (res.ok) {
      const payload = (await res.json()) as { data: VerbCard[] };
      if (payload.data.length > 0) {
        return { cards: payload.data.map((card) => enrichCard(card).card), mode: 'api' };
      }
      // Si la BD está vacía, precargamos los 111 verbos del Excel
      const initial = buildInitialExcelVerbs();
      const created: VerbCard[] = [];
      for (const verb of initial) {
        const postRes = await fetch(`${API_URL}/cards`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            present_form: verb.present_form,
            past_form: verb.past_form,
            present_perfect_form: verb.present_perfect_form,
            translation: verb.translation,
            verb_type: verb.verb_type,
            pattern: verb.pattern,
            ed_sound: verb.ed_sound,
            note: verb.note,
            example_text: verb.example_text,
            image_url: verb.image_url,
            status: verb.status,
          }),
        });
        if (postRes.ok) {
          const item = (await postRes.json()) as { data: VerbCard };
          created.push(item.data);
        }
      }
      if (created.length > 0) {
        return { cards: created, mode: 'api' };
      }
    }
  } catch {
    // Fallback automático a modo local con los 111 verbos del Excel
  }

  return { cards: readLocalVerbs(), mode: 'local' };
}

export async function createVerb(input: CreateVerbInput, mode: StorageMode): Promise<VerbCard> {
  if (mode === 'api') {
    const res = await fetch(`${API_URL}/cards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new Error('No se pudo guardar el verbo en el servidor');
    const payload = (await res.json()) as { data: VerbCard };
    return payload.data;
  }

  const current = readLocalVerbs();
  const nextId = current.reduce((max, item) => Math.max(max, item.id), 0) + 1;
  const now = new Date().toISOString();
  const created: VerbCard = {
    id: nextId,
    present_form: input.present_form,
    past_form: input.past_form,
    present_perfect_form:
      input.present_perfect_form?.trim() ||
      resolveDefaultPresentPerfect(input.present_form, input.past_form),
    translation: input.translation,
    verb_type: input.verb_type,
    pattern: input.pattern ?? 'Personalizado',
    ed_sound: input.ed_sound ?? '',
    note: input.note ?? '',
    example_text: input.example_text ?? '',
    image_url: input.image_url ?? '',
    status: input.status ?? 'Por reforzar',
    times_reviewed: 0,
    times_correct: 0,
    last_reviewed_at: null,
    created_at: now,
    updated_at: now,
  };
  writeLocalVerbs([created, ...current]);
  return created;
}

export async function updateVerb(id: number, input: UpdateVerbInput, mode: StorageMode): Promise<VerbCard> {
  if (mode === 'api') {
    const res = await fetch(`${API_URL}/cards/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new Error('No se pudo actualizar el verbo');
    const payload = (await res.json()) as { data: VerbCard };
    return payload.data;
  }

  const current = readLocalVerbs();
  const now = new Date().toISOString();
  let updatedCard: VerbCard | null = null;
  const next = current.map((card) => {
    if (card.id !== id) return card;
    updatedCard = {
      ...card,
      ...input,
      updated_at: now,
    };
    return updatedCard;
  });

  if (!updatedCard) throw new Error('Verbo no encontrado');
  writeLocalVerbs(next);
  return updatedCard;
}

export async function reviewVerb(
  id: number,
  status: VerbStatus,
  correct: boolean,
  mode: StorageMode
): Promise<VerbCard> {
  if (mode === 'api') {
    const res = await fetch(`${API_URL}/cards/${id}/review`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, correct }),
    });
    if (!res.ok) throw new Error('No se pudo registrar el repaso');
    const payload = (await res.json()) as { data: VerbCard };
    return payload.data;
  }

  const current = readLocalVerbs();
  const now = new Date().toISOString();
  let updatedCard: VerbCard | null = null;
  const next = current.map((card) => {
    if (card.id !== id) return card;
    updatedCard = {
      ...card,
      status,
      times_reviewed: card.times_reviewed + 1,
      times_correct: card.times_correct + (correct ? 1 : 0),
      last_reviewed_at: now,
      updated_at: now,
    };
    return updatedCard;
  });

  if (!updatedCard) throw new Error('Verbo no encontrado');
  writeLocalVerbs(next);
  return updatedCard;
}

export async function deleteVerb(id: number, mode: StorageMode): Promise<void> {
  if (mode === 'api') {
    const res = await fetch(`${API_URL}/cards/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('No se pudo eliminar el verbo');
    return;
  }

  const current = readLocalVerbs();
  writeLocalVerbs(current.filter((card) => card.id !== id));
}

export async function restoreMissingBaseVerbs(
  currentVerbs: VerbCard[],
  mode: StorageMode
): Promise<VerbCard[]> {
  const baseVerbs = buildInitialExcelVerbs();
  const existingKeys = new Set(
    currentVerbs.map((v) => v.present_form.trim().toLowerCase())
  );
  const missing = baseVerbs.filter(
    (v) => !existingKeys.has(v.present_form.trim().toLowerCase())
  );

  if (missing.length === 0) return currentVerbs;

  if (mode === 'api') {
    const added: VerbCard[] = [];
    for (const verb of missing) {
      const created = await createVerb(
        {
          present_form: verb.present_form,
          past_form: verb.past_form,
          present_perfect_form: verb.present_perfect_form,
          translation: verb.translation,
          verb_type: verb.verb_type,
          pattern: verb.pattern,
          ed_sound: verb.ed_sound,
          note: verb.note,
          example_text: verb.example_text,
          image_url: verb.image_url,
          status: 'En repaso',
        },
        mode
      );
      added.push(created);
    }
    return [...currentVerbs, ...added];
  }

  let nextId = currentVerbs.reduce((max, item) => Math.max(max, item.id), 0) + 1;
  const now = new Date().toISOString();
  const restored: VerbCard[] = missing.map((v) => ({
    ...v,
    id: nextId++,
    status: 'En repaso',
    created_at: now,
    updated_at: now,
  }));

  const merged = [...currentVerbs, ...restored];
  writeLocalVerbs(merged);
  return merged;
}

export async function resetMasteredToReview(
  verbs: VerbCard[],
  mode: StorageMode
): Promise<VerbCard[]> {
  const now = new Date().toISOString();
  if (mode === 'api') {
    const updatedList: VerbCard[] = [];
    for (const card of verbs) {
      if (card.status === 'Dominado') {
        const updated = await updateVerb(card.id, { status: 'En repaso' }, mode);
        updatedList.push(updated);
      } else {
        updatedList.push(card);
      }
    }
    return updatedList;
  }

  const next: VerbCard[] = verbs.map((card) =>
    card.status === 'Dominado'
      ? { ...card, status: 'En repaso', updated_at: now }
      : card
  );
  writeLocalVerbs(next);
  return next;
}
