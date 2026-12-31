CREATE TABLE IF NOT EXISTS cards (
    id BIGSERIAL PRIMARY KEY,
    present_form TEXT NOT NULL,
    past_form TEXT NOT NULL,
    present_perfect_form TEXT NOT NULL DEFAULT '',
    translation TEXT NOT NULL,
    verb_type VARCHAR(32) NOT NULL DEFAULT 'irregular',
    pattern TEXT NOT NULL DEFAULT '',
    ed_sound VARCHAR(16) NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    example_text TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    status VARCHAR(32) NOT NULL DEFAULT 'En repaso',
    times_reviewed INTEGER NOT NULL DEFAULT 0,
    times_correct INTEGER NOT NULL DEFAULT 0,
    last_reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cards_verb_type ON cards (verb_type);
CREATE INDEX IF NOT EXISTS idx_cards_status ON cards (status);
