import type { Card, CreateCardInput } from '../types/card';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1';

export async function listCards(): Promise<Card[]> {
  const response = await fetch(`${API_URL}/cards`);
  if (!response.ok) {
    throw new Error('No se pudieron cargar las tarjetas');
  }
  const payload = (await response.json()) as { data: Card[] };
  return payload.data;
}

export async function createCard(input: CreateCardInput): Promise<Card> {
  const response = await fetch(`${API_URL}/cards`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    throw new Error('No se pudo crear la tarjeta');
  }
  const payload = (await response.json()) as { data: Card };
  return payload.data;
}

export async function deleteCard(id: number): Promise<void> {
  const response = await fetch(`${API_URL}/cards/${id}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    throw new Error('No se pudo eliminar la tarjeta');
  }
}
