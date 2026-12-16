import { pool } from '../../../db';

type AiQaRow = {
  id: number;
  prompt: string;
  response_text: string;
  created_at: Date;
};

export type AiQaItem = {
  id: number;
  prompt: string;
  response: string;
  createdAt: string;
};

// DBの項目をAPI用の形式へ変換
function toAiQaItem(row: AiQaRow): AiQaItem {
  return {
    id: row.id,
    prompt: row.prompt,
    response: row.response_text,
    createdAt: row.created_at.toISOString()
  };
}

// 最新20件の履歴を取得
export async function getHistory(): Promise<AiQaItem[]> {
  const result = await pool.query<AiQaRow>(`
    SELECT id, prompt, response_text, created_at
    FROM ai_qa_logs
    ORDER BY created_at DESC, id DESC
    LIMIT 20
  `);

  return result.rows.map(toAiQaItem);
}

// 質問と回答をDBに保存
export async function saveQa(
  prompt: string,
  response: string
): Promise<AiQaItem> {
  const result = await pool.query<AiQaRow>(
    `
    INSERT INTO ai_qa_logs (prompt, response_text)
    VALUES ($1, $2)
    RETURNING id, prompt, response_text, created_at
    `,
    [prompt, response]
  );

  return toAiQaItem(result.rows[0]);
}