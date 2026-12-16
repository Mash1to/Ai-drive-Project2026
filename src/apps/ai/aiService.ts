import { GoogleGenAI } from '@google/genai';
import { AiError } from './aiError';

export async function generateAnswer(
  prompt: string
): Promise<string> {

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;

  // 環境変数の確認
  if (!apiKey?.trim() || !model?.trim()) {
    throw new AiError(
      503,
      'AI_UNAVAILABLE',
      'AIの利用設定が不足しています'
    );
  }

  // 30秒のタイムアウト
  const controller = new AbortController();

  const timer = setTimeout(() => {
    controller.abort();
  }, 30000);

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        timeout: 30000,
        retryOptions: {
          attempts: 1
        }
      }
    });

    // Gemini APIへの質問送信
    const result = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        maxOutputTokens: 1024,
        abortSignal: controller.signal
      }
    });

    const answer = result.text?.trim();

    // 空回答の確認
    if (!answer) {
      throw new AiError(
        502,
        'AI_ERROR',
        'AIから回答を取得できませんでした'
      );
    }

    return answer;

  } catch (error) {
    if (error instanceof AiError) {
      throw error;
    }

    if (
      controller.signal.aborted ||
      (error instanceof Error &&
        ['AbortError', 'TimeoutError', 'RequestTimeoutError']
          .includes(error.name))
    ) {
      throw new AiError(
        504,
        'AI_TIMEOUT',
        'AIからの回答がタイムアウトしました'
      );
    }

    throw new AiError(
      502,
      'AI_ERROR',
      'AIとの通信に失敗しました'
    );

  } finally {
    clearTimeout(timer);
  }
}