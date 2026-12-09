import { Request, Response } from 'express';
import {
  getTodos,
  createTodo,
  updateTodoCompletion,
  deleteTodo
} from './todoModel';

// DB接続障害の判定
function isDatabaseUnavailable(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  const code = 'code' in error ? String(error.code) : '';

  return (
    code.startsWith('08') ||
    [
      'ECONNREFUSED',
      'ECONNRESET',
      'ETIMEDOUT',
      'ENOTFOUND',
      'EAI_AGAIN',
      '57P01',
      '57P03'
    ].includes(code)
  );
}

// REQ-01：TODO一覧取得
export async function listTodos(
  _req: Request,
  res: Response
): Promise<void> {
  try {
    const todos = await getTodos();

    res.status(200).json({
      status: 'success',
      data: todos
    });
  } catch (error) {
    console.error('TODO一覧の取得に失敗しました', error);

    if (isDatabaseUnavailable(error)) {
      res.status(503).json({
        status: 'error',
        code: 'DB_UNAVAILABLE',
        message: 'データベースに接続できません',
        details: []
      });
      return;
    }

    res.status(500).json({
      status: 'error',
      code: 'INTERNAL_ERROR',
      message: 'TODO一覧の取得に失敗しました',
      details: []
    });
  }
}

// REQ-02：TODO新規登録
export async function addTodo(
  req: Request,
  res: Response
): Promise<void> {
  const title = req.body?.title;

  if (typeof title !== 'string') {
    res.status(400).json({
      status: 'error',
      code: 'BAD_REQUEST',
      message: 'titleを文字列で指定してください',
      details: []
    });
    return;
  }

  const trimmedTitle = title.trim();

  if (trimmedTitle.length < 1 || trimmedTitle.length > 100) {
    res.status(422).json({
      status: 'error',
      code: 'VALIDATION_ERROR',
      message: 'titleは1文字以上100文字以下で入力してください',
      details: []
    });
    return;
  }

  try {
    const todo = await createTodo(trimmedTitle);

    res.status(201).json({
      status: 'success',
      data: todo
    });
  } catch (error) {
    console.error('TODOの登録に失敗しました', error);

    if (isDatabaseUnavailable(error)) {
      res.status(503).json({
        status: 'error',
        code: 'DB_UNAVAILABLE',
        message: 'データベースに接続できません',
        details: []
      });
      return;
    }

    res.status(500).json({
      status: 'error',
      code: 'INTERNAL_ERROR',
      message: 'TODOの登録に失敗しました',
      details: []
    });
  }
}

// REQ-03：TODO完了状態の更新
export async function patchTodo(
  req: Request,
  res: Response
): Promise<void> {
  const rawId = String(req.params.id);
  const id = Number(rawId);
  const isCompleted = req.body?.isCompleted;

  if (
    !/^[0-9]+$/.test(rawId) ||
    !Number.isInteger(id) ||
    id <= 0 ||
    id > 2147483647
  ) {
    res.status(400).json({
      status: 'error',
      code: 'BAD_REQUEST',
      message: 'IDは正の整数で指定してください',
      details: []
    });
    return;
  }

  if (typeof isCompleted !== 'boolean') {
    res.status(400).json({
      status: 'error',
      code: 'BAD_REQUEST',
      message: 'isCompletedは真偽値で指定してください',
      details: []
    });
    return;
  }

  try {
    const todo = await updateTodoCompletion(id, isCompleted);

    if (!todo) {
      res.status(404).json({
        status: 'error',
        code: 'NOT_FOUND',
        message: '指定されたTODOが存在しません',
        details: []
      });
      return;
    }

    res.status(200).json({
      status: 'success',
      data: todo
    });
  } catch (error) {
    console.error('TODOの更新に失敗しました', error);

    if (isDatabaseUnavailable(error)) {
      res.status(503).json({
        status: 'error',
        code: 'DB_UNAVAILABLE',
        message: 'データベースに接続できません',
        details: []
      });
      return;
    }

    res.status(500).json({
      status: 'error',
      code: 'INTERNAL_ERROR',
      message: 'TODOの更新に失敗しました',
      details: []
    });
  }
}

// REQ-04：TODO削除
export async function removeTodo(
  req: Request,
  res: Response
): Promise<void> {
  const rawId = String(req.params.id);
  const id = Number(rawId);

  if (
    !/^[0-9]+$/.test(rawId) ||
    !Number.isInteger(id) ||
    id <= 0 ||
    id > 2147483647
  ) {
    res.status(400).json({
      status: 'error',
      code: 'BAD_REQUEST',
      message: 'IDは正の整数で指定してください',
      details: []
    });
    return;
  }

  try {
    const deleted = await deleteTodo(id);

    if (!deleted) {
      res.status(404).json({
        status: 'error',
        code: 'NOT_FOUND',
        message: '指定されたTODOが存在しません',
        details: []
      });
      return;
    }

    res.status(204).end();

  } catch (error) {
    console.error('TODOの削除に失敗しました', error);

    if (isDatabaseUnavailable(error)) {
      res.status(503).json({
        status: 'error',
        code: 'DB_UNAVAILABLE',
        message: 'データベースに接続できません',
        details: []
      });
      return;
    }

    res.status(500).json({
      status: 'error',
      code: 'INTERNAL_ERROR',
      message: 'TODOの削除に失敗しました',
      details: []
    });
  }
}