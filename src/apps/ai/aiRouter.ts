import express, { Router } from 'express';
import { AiError } from './aiError';
import {
  listHistory,
  askQuestion
} from './aiController';

import {
  assignRequestId,
  requireAiDemo,
  requireJson,
  aiErrorHandler
} from './aiMiddleware';

const aiRouter = Router();

// 問い合わせIDの発行
aiRouter.use(assignRequestId);

// デモ有効状態の確認
aiRouter.use(requireAiDemo);

// AI専用JSON解析
aiRouter.use(express.json({
  limit: 16384
}));

// 履歴取得API
aiRouter.get('/history', listHistory);

// 質問送信API
aiRouter.post('/ask', requireJson, askQuestion);

// AI専用404処理
aiRouter.use((_req, _res, next) => {
  next(new AiError(
    404,
    'NOT_FOUND',
    '指定されたAPIが存在しません'
  ));
});

// AI専用エラー処理
aiRouter.use(aiErrorHandler);

export default aiRouter;