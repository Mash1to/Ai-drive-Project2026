# AI質問アプリ V1 設計書

## 1. システム概要

既存のExpress・TypeScriptプロジェクトにAI質問機能を追加する。

ブラウザから受け取った質問をExpressサーバーで検証し、Gemini APIから回答を取得する。取得した質問と回答をNeon PostgreSQLへ保存し、保存が完了した場合のみ成功応答を返す。

既存のTOP・TODO・商品管理機能は維持する。

## 2. システム構成（DES-AI-001）

### 2.1 処理構成

```text
ブラウザ
    ↓ HTTP / Fetch API
Express
    ↓
Router
    ↓
Controller
    ├── Service → Gemini API
    └── Model   → Neon PostgreSQL
```

### 2.2 各構成要素の役割

| 構成要素 | 役割 |
|---|---|
| ブラウザ | 質問入力・送信・回答表示・履歴表示 |
| Express | HTTPリクエストの受付 |
| Router | URLと処理の対応付け |
| Controller | 入力検証・処理順序・応答管理 |
| Service | Gemini APIとの通信 |
| Model | DBへの保存・履歴取得 |
| Gemini API | 質問に対する回答生成 |
| Neon | 質問と回答の永続化 |

## 3. ファイル構成（DES-AI-002）

```text
Ai-drive-Project2026/
├── index.ts
├── db.ts
├── package.json
├── tsconfig.json
├── src/
│   └── apps/
│       ├── todo/
│       └── ai/
│           ├── aiRouter.ts
│           ├── aiController.ts
│           ├── aiService.ts
│           ├── aiModel.ts
│           ├── aiError.ts
│           └── aiMiddleware.ts
├── public/
│   ├── todo/
│   └── ai/
│       ├── index.html
│       └── app.js
├── views/
│   └── todo/
├── sql/
│   ├── README.md
│   ├── todo/
│   └── ai/
│       └── 030_create_ai_qa_logs.sql
└── docs/
    ├── todo/
    └── ai/
        ├── request.md
        ├── requirements.md
        ├── spec.md
        ├── tasks.md
        ├── test-results.md
        └── ai-log.md
```

### 3.1 ファイルの責務

| ファイル | 責務 |
|---|---|
| aiRouter.ts | AI専用ルートの登録 |
| aiController.ts | 入力検証・回答取得・DB保存・応答 |
| aiService.ts | Gemini APIとの通信 |
| aiModel.ts | SQLによる履歴取得と保存 |
| aiError.ts | 公開用エラーの定義 |
| aiMiddleware.ts | デモ制御・問い合わせID・エラー処理 |
| index.html | AI質問画面 |
| app.js | Fetch通信・履歴描画・操作状態管理 |
| 030_create_ai_qa_logs.sql | AI用テーブルとインデックスの作成 |
| index.ts | AIルーターの統合 |

### 3.2 既存構成の再利用

既存のdb.tsで定義されたPostgreSQLの接続プールを再利用する。TLS検証設定は変更しない。

tsconfig.jsonでは既にsrc/**/*.tsがコンパイル対象となっているため、原則として変更しない。

既存のindex.tsでサーバーを起動する構成を維持する。教材例のlocal.tsは現在のプロジェクトに存在しないため、新規作成を必須としない。

## 4. 画面設計（DES-AI-003）

### 4.1 画面URL

- /ai
- /ai/index.html

### 4.2 画面構成

```text
------------------------------------
 AI質問アプリ

 質問を入力してください
 ┌──────────────────────────────┐
 │                              │
 │                              │
 └──────────────────────────────┘
                         [送信]

 処理状況・エラーメッセージ

 質問履歴
 --------------------------------
 質問：
 回答：
 日時：
 --------------------------------

 TOPページへ戻る
------------------------------------
```

### 4.3 画面状態

| 状態 | 表示・動作 |
|---|---|
| 初期表示 | 履歴取得を開始する |
| 履歴取得中 | 質問入力と送信を無効化する |
| 履歴0件 | 「履歴がありません」と表示する |
| 履歴取得成功 | 最新20件を新しい順に表示する |
| 質問送信中 | 待機メッセージを表示し、重複送信を防止する |
| 質問送信成功 | 入力欄を空にして保存結果を先頭に追加する |
| 質問送信失敗 | 入力を保持してエラーを表示する |
| 通信終了 | finallyで操作可能な状態に戻す |
| デモ停止 | 利用できない旨を表示する |

質問・回答・エラーメッセージの表示にはtextContentを使用する。

## 5. API設計（DES-AI-004）

### 5.1 API一覧

| メソッド | URL | 用途 | 成功時 |
|---|---|---|---|
| GET | /ai | AI質問画面 | 200 |
| GET | /api/ai/history | 履歴取得 | 200 |
| POST | /api/ai/ask | 質問送信・回答保存 | 201 |

### 5.2 質問送信API

POST /api/ai/ask

Content-Type: application/json

リクエスト例：

```json
{
  "prompt": "日本の首都はどこですか？"
}
```

成功レスポンス例：

```json
{
  "success": true,
  "item": {
    "id": 1,
    "prompt": "日本の首都はどこですか？",
    "response": "日本の首都は東京です。",
    "createdAt": "2026-12-09T05:00:00.000Z"
  }
}
```

HTTPステータスは201とする。

### 5.3 履歴取得API

GET /api/ai/history

成功レスポンス例：

```json
{
  "success": true,
  "items": [
    {
      "id": 1,
      "prompt": "日本の首都はどこですか？",
      "response": "日本の首都は東京です。",
      "createdAt": "2026-12-09T05:00:00.000Z"
    }
  ]
}
```

履歴が0件の場合：

```json
{
  "success": true,
  "items": []
}
```

HTTPステータスはどちらも200とする。

### 5.4 エラーレスポンス

```json
{
  "success": false,
  "code": "BAD_REQUEST",
  "message": "質問の入力内容を確認してください",
  "requestId": "問い合わせID"
}
```

| HTTP | エラーコード | 発生条件 |
|---|---|---|
| 400 | BAD_REQUEST | 入力不正・不正JSON |
| 413 | PAYLOAD_TOO_LARGE | JSON本文が16KiBを超過 |
| 415 | UNSUPPORTED_MEDIA_TYPE | JSON以外の質問リクエスト |
| 500 | DB_ERROR | DB保存・履歴取得失敗 |
| 500 | INTERNAL_ERROR | その他の内部エラー |
| 502 | AI_ERROR | Gemini通信失敗・空回答 |
| 503 | DEMO_DISABLED | AI機能停止中 |
| 503 | AI_UNAVAILABLE | AI利用設定の不足 |
| 504 | AI_TIMEOUT | AI通信の待機時間超過 |

エラーレスポンスには秘密情報や外部APIの生レスポンスを含めない。

## 6. データベース設計（DES-AI-005）

### 6.1 テーブル名

ai_qa_logs

### 6.2 テーブル定義

| カラム名 | データ型 | 制約 |
|---|---|---|
| id | INTEGER | PRIMARY KEY、自動採番 |
| prompt | TEXT | NOT NULL、1〜2,000文字 |
| response_text | TEXT | NOT NULL、空文字禁止 |
| created_at | TIMESTAMPTZ | NOT NULL、DEFAULT NOW() |

### 6.3 テーブル作成SQL

保存先：sql/ai/030_create_ai_qa_logs.sql

```sql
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
```

### 6.4 履歴取得SQL

```sql
SELECT id, prompt, response_text, created_at
FROM ai_qa_logs
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

### 6.5 保存SQL

```sql
INSERT INTO ai_qa_logs (prompt, response_text)
VALUES ($1, $2)
RETURNING id, prompt, response_text, created_at;
```

SQLへの入力値はパラメーターとして渡す。

### 6.6 DBとAPIの項目対応

| DBカラム | API項目 |
|---|---|
| id | id |
| prompt | prompt |
| response_text | response |
| created_at | createdAt |

日時はISO 8601形式で返す。

## 7. 処理フロー（DES-AI-006）

### 7.1 質問送信処理

1. ブラウザが質問を入力する。
2. 前後の空白を除去し、入力内容を確認する。
3. ExpressへJSONを送信する。
4. デモ機能の有効状態を確認する。
5. JSON本文のサイズ・形式を検証する。
6. サーバーで型・文字数を検証する。
7. ServiceからGemini APIを呼び出す。
8. AI回答が空でないことを確認する。
9. Modelを使用して質問・回答をDBに保存する。
10. 保存結果をHTTP 201で返す。
11. ブラウザで保存結果を表示する。
12. 操作状態を復帰する。

AI回答の取得またはDB保存が失敗した場合は成功応答を返さない。

### 7.2 履歴取得処理

1. ブラウザから履歴取得APIを呼び出す。
2. デモ機能の有効状態を確認する。
3. Modelが最新20件を取得する。
4. DBの列名を公開用の項目名へ変換する。
5. HTTP 200で履歴を返す。
6. ブラウザで履歴を表示する。

## 8. ミドルウェア・既存機能との統合（DES-AI-007）

AI専用ルーターを/api/aiに登録する。

登録順は以下を基本とする。

1. Expressアプリの初期化
2. AI専用ルーターの登録
3. 既存のURLエンコード解析
4. 既存の静的ファイル配信
5. EJS設定と既存ルート
6. 既存の404・エラー処理
7. サーバー起動

AI専用ルーター内の処理順は以下とする。

1. 問い合わせIDの付与
2. デモ有効状態の確認
3. JSON形式・本文上限16KiBの検証
4. Controllerの呼び出し
5. AI専用404・エラー処理

AI専用のJSON解析やエラー処理がTODO APIや商品管理機能に影響しない構成とする。

現在のプロジェクトには独自の共通404・グローバルエラーハンドラーが存在しないため、既存のExpress標準動作を維持する。

## 9. セキュリティ設計（DES-AI-008）

### 9.1 環境変数

| 環境変数 | 用途 |
|---|---|
| DATABASE_URL | 既存のNeon接続情報 |
| GEMINI_API_KEY | Gemini APIキー |
| GEMINI_MODEL | 使用するGeminiモデル |
| AI_DEMO_ENABLED | AI機能の有効・無効 |

環境変数はサーバー側でのみ参照し、秘密値をGitHubへ登録しない。

### 9.2 入力検証

- promptが文字列であることを確認する。
- 前後の空白を除去する。
- Unicodeコードポイント単位で1〜2,000文字を検証する。
- JSON本文を16KiB以内に制限する。
- 不正入力の場合はGemini APIを呼び出さない。

### 9.3 XSS・SQLインジェクション対策

- 質問・回答はtextContentで表示する。
- SQLはパラメーター化クエリを使用する。
- 秘密情報をエラーレスポンスに含めない。

### 9.4 ログ管理

問い合わせID、処理段階、公開用エラーコードなど、原因調査に必要な情報のみ記録する。

APIキー・DB接続文字列・質問や回答の全文はログへ出力しない。

## 10. 外部AI通信・待機時間（DES-AI-009）

Gemini APIへの通信は@google/genaiを利用する。

| 項目 | 設定 |
|---|---|
| AI通信の待機時間 | 参考設定30秒 |
| ブラウザの待機時間 | 参考設定45秒 |
| 最大出力トークン | 参考設定1,024 |
| 自動再試行 | なし（初回1回のみ） |
| AIに送信する情報 | 現在の質問のみ |

SDKの実際の設定方法と動作は導入するバージョンで確認する。

ブラウザではAbortControllerを使用して待機時間を制限する。

AI回答取得後にDB保存が失敗した場合は失敗応答とする。

ブラウザ側でタイムアウトした場合、サーバー側の処理や保存が完了している可能性があるため、自動再送せず履歴を確認する。

## 11. 公開環境の運用設計（DES-AI-010）

| 環境 | AI_DEMO_ENABLED |
|---|---|
| Local | true（実行確認時） |
| Preview | false（初期状態） |
| 保護確認済みPreview | true（確認時のみ） |
| Production | false |

AI_DEMO_ENABLEDがfalseまたは未設定の場合、質問APIと履歴APIは503・DEMO_DISABLEDを返す。

TOP・TODO・商品管理・静的画面は停止しない。

Previewのアクセス保護が利用できない場合、AI機能の実行評価はローカル環境で行う。

## 12. 要件・設計・確認方法の対応表

要件IDのREQ-AI-部分は省略して記載する。

| 設計ID | 対応要件 | 確認方法 |
|---|---|---|
| DES-AI-001 | F002、F003、N008 | 通信経路・処理構成の確認 |
| DES-AI-002 | N008、N010、N013 | ファイル構成・既存機能確認 |
| DES-AI-003 | F001、F007〜F012、N003 | 画面操作・異常系テスト |
| DES-AI-004 | F002、F004〜F007、F010、N004、N005、N009 | HTTPステータス・JSON確認 |
| DES-AI-005 | F005〜F007、N002、D001〜D006 | Neon・履歴API確認 |
| DES-AI-006 | F003、F005、F006、F013、D003、D004 | 質問送信・保存・再取得 |
| DES-AI-007 | N004、N005、N009、N010、N013 | デモ停止・不正JSON・回帰テスト |
| DES-AI-008 | F004、N001〜N005 | 入力検証・秘密情報・XSS確認 |
| DES-AI-009 | F003、F009〜F013、N006、N007、D003、D004 | AI通信・タイムアウト・再送確認 |
| DES-AI-010 | N009〜N012 | Preview・Production確認 |

## 13. 未決事項

- Geminiの正式な利用モデル
- SDKの導入バージョン
- SDKの待機時間・再試行設定の確認
- Previewのアクセス保護の利用可否
- 履歴の保存期間・削除日
- 正式なWISH IDとの対応

未確認事項は実装・検証工程または講師への確認によって確定する。