export type VerbType = 'irregular' | 'regular';

export type VerbStatus = 'Por reforzar' | 'En repaso' | 'Dominado';

export interface VerbCard {
  id: number;
  present_form: string;
  past_form: string;
  present_perfect_form: string;
  translation: string;
  verb_type: VerbType;
  pattern: string;
  ed_sound: string;
  note: string;
  example_text: string;
  image_url: string;
  status: VerbStatus;
  times_reviewed: number;
  times_correct: number;
  last_reviewed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateVerbInput {
  present_form: string;
  past_form: string;
  present_perfect_form?: string;
  translation: string;
  verb_type: VerbType;
  pattern?: string;
  ed_sound?: string;
  note?: string;
  example_text?: string;
  image_url?: string;
  status?: VerbStatus;
}

export interface UpdateVerbInput {
  present_form?: string;
  past_form?: string;
  present_perfect_form?: string;
  translation?: string;
  verb_type?: VerbType;
  pattern?: string;
  ed_sound?: string;
  note?: string;
  example_text?: string;
  image_url?: string;
  status?: VerbStatus;
}
