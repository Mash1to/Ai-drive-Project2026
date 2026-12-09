import express, { Router, ErrorRequestHandler } from 'express';
import {
  listTodos,
  addTodo,
  patchTodo,
  removeTodo
} from './todoController';

const todoRouter = Router();

// JSON形式のリクエストを受け取る
todoRouter.use(express.json());

// REQ-01：TODO一覧取得
todoRouter.get('/', listTodos);

// REQ-02：TODO新規登録
todoRouter.post('/', addTodo);

// REQ-03：TODO完了状態の更新
todoRouter.patch('/:id', patchTodo);

// REQ-04：TODO削除
todoRouter.delete('/:id', removeTodo);

// 不正なJSONのエラー処理
const jsonErrorHandler: ErrorRequestHandler = (
  err,
  _req,
  res,
  next
) => {
  if (err.type === 'entity.parse.failed') {
    res.status(400).json({
      status: 'error',
      code: 'BAD_REQUEST',
      message: 'JSONの形式が正しくありません',
      details: []
    });
    return;
  }

  next(err);
};

todoRouter.use(jsonErrorHandler);

export default todoRouter;