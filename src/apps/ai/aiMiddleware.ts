import {
  RequestHandler,
  ErrorRequestHandler
} from 'express';

import { randomUUID } from 'node:crypto';
import { AiError } from './aiError';

// 問い合わせIDの発行
export const assignRequestId: RequestHandler = (
  _req,
  res,
  next
) => {
  res.locals.requestId = randomUUID();
  next();
};

// AI機能の有効・無効を確認
export const requireAiDemo: RequestHandler = (
  _req,
  _res,
  next
) => {
  if (process.env.AI_DEMO_ENABLED !== 'true') {
    next(new AiError(
      503,
      'DEMO_DISABLED',
      '現在AI質問機能は停止しています'
    ));
    return;
  }

  next();
};

// JSON形式の確認
export const requireJson: RequestHandler = (
  req,
  _res,
  next
) => {
  if (!req.is('application/json')) {
    next(new AiError(
      415,
      'UNSUPPORTED_MEDIA_TYPE',
      'JSON形式で送信してください'
    ));
    return;
  }

  next();
};

// 共通エラー処理
export const aiErrorHandler: ErrorRequestHandler = (
  err,
  _req,
  res,
  next
) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  let error: AiError;

  if (err instanceof AiError) {
    error = err;
  } else if (err?.type === 'entity.parse.failed') {
    error = new AiError(
      400,
      'BAD_REQUEST',
      'JSONの形式が正しくありません'
    );
  } else if (err?.type === 'entity.too.large') {
    error = new AiError(
      413,
      'PAYLOAD_TOO_LARGE',
      'JSON本文の上限は16KiBです'
    );
  } else {
    error = new AiError(
      500,
      'INTERNAL_ERROR',
      'サーバー内部でエラーが発生しました'
    );
  }

  console.error({
    requestId: res.locals.requestId,
    code: error.code,
    status: error.status
  });

  res.status(error.status).json({
    success: false,
    code: error.code,
    message: error.message,
    requestId: res.locals.requestId
  });
};