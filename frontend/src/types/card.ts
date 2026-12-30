export interface Card {
  id: number;
  front_text: string;
  back_text: string;
  language: string;
  example_text: string;
  created_at: string;
  updated_at: string;
}

export interface CreateCardInput {
  front_text: string;
  back_text: string;
  language: string;
  example_text?: string;
}
