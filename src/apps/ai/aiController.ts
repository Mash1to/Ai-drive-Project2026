import { RequestHandler } from 'express';
import { getHistory, saveQa } from './aiModel';
import { generateAnswer } from './aiService';
import { AiError } from './aiError';

// 履歴取得API
export const listHistory: RequestHandler = async (
  _req,
  res,
  next
) => {
  try {
    const items = await getHistory();

    res.status(200).json({
      success: true,
      items
    });
  } catch {
    next(new AiError(
      500,
      'DB_ERROR',
      '質問履歴の取得に失敗しました'
    ));
  }
};

// 質問送信API
export const askQuestion: RequestHandler = async (
  req,
  res,
  next
) => {
  const rawPrompt = req.body?.prompt;

  // データ型の確認
  if (typeof rawPrompt !== 'string') {
    next(new AiError(
      400,
      'BAD_REQUEST',
      '質問は文字列で入力してください'
    ));
    return;
  }

  const prompt = rawPrompt.trim();

  // Unicodeコードポイント単位で文字数を確認
  const length = Array.from(prompt).length;

  if (length < 1 || length > 2000) {
    next(new AiError(
      400,
      'BAD_REQUEST',
      '質問は1〜2000文字で入力してください'
    ));
    return;
  }

  try {
    // AI回答の取得
    const response = await generateAnswer(prompt);

    if (!response.trim()) {
      throw new AiError(
        502,
        'AI_ERROR',
        'AIから回答を取得できませんでした'
      );
    }

    // 質問と回答をDBに保存
    const item = await saveQa(
      prompt,
      response
    ).catch(() => {
      throw new AiError(
        500,
        'DB_ERROR',
        '質問と回答の保存に失敗しました'
      );
    });

    // 保存成功後に応答
    res.status(201).json({
      success: true,
      item
    });
  } catch (error) {
    next(error);
  }
};