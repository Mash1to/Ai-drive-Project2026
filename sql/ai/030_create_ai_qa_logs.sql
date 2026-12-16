CREATE TABLE IF NOT EXISTS ai_qa_logs (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    prompt TEXT NOT NULL,
    response_text TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (char_length(prompt) BETWEEN 1 AND 2000),
    CHECK (char_length(response_text) > 0)
);

CREATE INDEX IF NOT EXISTS idx_ai_qa_logs_created_at
ON ai_qa_logs (created_at DESC, id DESC);