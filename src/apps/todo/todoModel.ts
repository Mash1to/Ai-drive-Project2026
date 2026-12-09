import { pool } from '../../../db';

type TodoRow = {
  id: number;
  title: string;
  is_completed: boolean;
  created_at: Date;
};

export type Todo = {
  id: number;
  title: string;
  isCompleted: boolean;
  createdAt: string;
};

export async function getTodos(): Promise<Todo[]> {
  const result = await pool.query<TodoRow>(
    `SELECT id, title, is_completed, created_at
     FROM todo_tasks
     ORDER BY id ASC`
  );

  return result.rows.map((row) => ({
    id: row.id,
    title: row.title,
    isCompleted: row.is_completed,
    createdAt: row.created_at.toISOString(),
  }));
}

// REQ-02：TODO新規登録
export async function createTodo(title: string): Promise<Todo> {
  const result = await pool.query<TodoRow>(
    `INSERT INTO todo_tasks (title)
     VALUES ($1)
     RETURNING id, title, is_completed, created_at`,
    [title]
  );

  const row = result.rows[0];

  return {
    id: row.id,
    title: row.title,
    isCompleted: row.is_completed,
    createdAt: row.created_at.toISOString()
  };
}

// REQ-03：TODO完了状態の更新
export async function updateTodoCompletion(
  id: number,
  isCompleted: boolean
): Promise<Todo | null> {
  const result = await pool.query<TodoRow>(
    `UPDATE todo_tasks
     SET is_completed = $1
     WHERE id = $2
     RETURNING id, title, is_completed, created_at`,
    [isCompleted, id]
  );

  const row = result.rows[0];

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    title: row.title,
    isCompleted: row.is_completed,
    createdAt: row.created_at.toISOString()
  };
}

// REQ-04：TODO削除
export async function deleteTodo(id: number): Promise<boolean> {
  const result = await pool.query(
    `DELETE FROM todo_tasks
     WHERE id = $1
     RETURNING id`,
    [id]
  );

  return result.rows.length > 0;
}