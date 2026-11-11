# TODOアプリ V1 設計書

## 1. 作るものとファイルの役割

既存のExpress・TypeScript・EJSサイトに、TODOの一覧・登録・完了切替・削除機能を追加する。

使用環境はNode.js、Express、TypeScript、EJS、Neon PostgreSQL、Vercelとする。

| ファイル | 役割 |
|---|---|
| index.ts | 既存サーバー設定、TODO画面とAPIの登録 |
| db.ts | 既存のNeon接続処理 |
| src/apps/todo/todoRouter.ts | APIのルーティング |
| src/apps/todo/todoController.ts | 入力検証、HTTPレスポンス |
| src/apps/todo/todoModel.ts | PostgreSQLへのSQL実行 |
| views/todo/index.ejs | TODO管理画面 |
| public/todo/todo.js | 画面操作、TodoApiクラス、Fetch通信 |
| sql/todo/020_create_todo_tasks.sql | TODOテーブル作成SQL |
| docs/todo/ | 要件・設計・実装計画・テスト結果 |

既存ファイルは移動せず、TODO機能に必要なファイルを追加する。

## 2. リクエストはどこを通るか

画面からDBまでの処理の流れは以下とする。

ブラウザ（/todo）
→ Fetch API
→ todoRouter
→ todoController
→ todoModel
→ db.ts
→ Neon PostgreSQL

DBからの結果は逆方向に返し、画面を更新する。

既存のindex.tsでtodoRouterを読み込み、`/api/v1/todos` に登録する。

画面URLの `/todo` とAPI URLの `/api/v1/todos` は分ける。

既存の `/` および `/api/db-check` は変更せず残す。

## 3. DBの設計

テーブル名：`todo_tasks`

| カラム名 | データ型 | 制約 |
|---|---|---|
| id | INTEGER | 主キー・自動採番 |
| title | TEXT | NOT NULL |
| is_completed | BOOLEAN | NOT NULL、DEFAULT false |
| created_at | TIMESTAMPTZ | NOT NULL、DEFAULT NOW() |

タイトルはアプリ側で前後の空白を取り除き、1〜100文字であることを確認してから登録する。

APIに返す際は、DB列名を以下のように変換する。

| DB列名 | APIのキー |
|---|---|
| id | id |
| title | title |
| is_completed | isCompleted |
| created_at | createdAt |

createdAtは日時を表す文字列で返す。

DB接続には既存のdb.tsと環境変数DATABASE_URLを使用する。

## 4. APIの共通ルール

APIの基本URLは `/api/v1/todos` とする。

| 要件ID | HTTPメソッド | URL | 成功ステータス |
|---|---|---|---|
| REQ-01 | GET | /api/v1/todos | 200 |
| REQ-02 | POST | /api/v1/todos | 201 |
| REQ-03 | PATCH | /api/v1/todos/:id | 200 |
| REQ-04 | DELETE | /api/v1/todos/:id | 204 |

GET・POST・PATCHの成功JSONは、`status` と `data` を持つ。

成功例：

`{"status":"success","data":[]}`

エラーJSONは以下に統一する。

`{"status":"error","code":"BAD_REQUEST","message":"リクエストが不正です","details":[]}`

| HTTPステータス | code | 発生条件 |
|---|---|---|
| 400 | BAD_REQUEST | JSON構文エラー、必須項目欠落、型違い、ID不正 |
| 422 | VALIDATION_ERROR | タイトルが0文字または101文字以上 |
| 404 | NOT_FOUND | 対象のTODOが存在しない |
| 500 | INTERNAL_ERROR | 内部処理・SQL実行エラー |
| 503 | DB_UNAVAILABLE | DB接続が利用できない |

IDは1以上の整数とする。サーバー内部の情報や接続文字列はレスポンスに含めない。

## 5. APIの機能設計

### 5.1 REQ-01 TODO一覧を取得する

| 項目 | 設計内容 |
|---|---|
| メソッド | GET |
| URL | /api/v1/todos |
| リクエスト本文 | なし |
| 成功 | 200 OK |
| 成功JSON | `{"status":"success","data":[...]}` |
| 0件時 | `{"status":"success","data":[]}` |
| 失敗 | 500 INTERNAL_ERROR、503 DB_UNAVAILABLE |
| DB処理 | todo_tasksをid昇順にSELECT |
| TodoApiメソッド | getTodos() |
| 確認方法 | 複数件の順序、0件時の空配列、画面表示を確認 |

### 5.2 REQ-02 TODOを登録する

| 項目 | 設計内容 |
|---|---|
| メソッド | POST |
| URL | /api/v1/todos |
| リクエスト本文 | `{"title":"課題を提出する"}` |
| 成功 | 201 Created |
| 成功JSON | `{"status":"success","data":{...}}` |
| 失敗 | 400、422、500、503 |
| DB処理 | titleをINSERTし、登録後のデータを取得 |
| TodoApiメソッド | createTodo(title) |
| 確認方法 | 登録結果、空白除去、文字数・型のエラーを確認 |

titleは文字列で必須とする。前後の空白除去後、1〜100文字のみ登録できる。

登録時のisCompletedはfalseとする。

### 5.3 REQ-03 完了状態を変える

| 項目 | 設計内容 |
|---|---|
| メソッド | PATCH |
| URL | /api/v1/todos/:id |
| リクエスト本文 | `{"isCompleted":true}` |
| 成功 | 200 OK |
| 成功JSON | `{"status":"success","data":{...}}` |
| 失敗 | 400、404、500、503 |
| DB処理 | 指定IDのis_completedのみUPDATE |
| TodoApiメソッド | updateCompletion(id, isCompleted) |
| 確認方法 | 指定TODOだけ変更されるか、ID不正・未存在IDを確認 |

isCompletedはtrueまたはfalseのみ受け付ける。

V1ではtitleを変更しない。

### 5.4 REQ-04 TODOを削除する

| 項目 | 設計内容 |
|---|---|
| メソッド | DELETE |
| URL | /api/v1/todos/:id |
| リクエスト本文 | なし |
| 成功 | 204 No Content |
| 成功本文 | なし |
| 失敗 | 400、404、500、503 |
| DB処理 | 指定IDの行をDELETE |
| TodoApiメソッド | deleteTodo(id) |
| 確認方法 | 削除後の一覧、ID不正・未存在IDを確認 |

削除成功時はJSONを返さない。

## 6. 画面とTodoApiの設計

画面URL：`/todo`

画面ファイル：`views/todo/index.ejs`

画面にはタイトル入力欄、追加ボタン、TODO一覧、完了チェックボックス、削除ボタン、メッセージ表示領域を配置する。

ブラウザ側のJavaScriptは `public/todo/todo.js` に配置する。

TodoApiクラスは次のメソッドを持つ。

| メソッド | 処理 |
|---|---|
| getTodos() | 一覧取得 |
| createTodo(title) | 新規登録 |
| updateCompletion(id, isCompleted) | 完了切替 |
| deleteTodo(id) | 削除 |

画面の操作後は一覧を再取得して表示を更新する。

TODOが0件の場合は「TODOがありません」と表示する。

処理中、入力エラー、通信エラーも画面に表示する。

TODOのタイトルはHTMLとして実行されない方法で表示する。

## 7. エラーはどこで処理するか

- todoController：入力チェック、HTTPステータスとJSON応答を処理する。
- todoModel：SQLを実行し、DBからの結果を受け取る。
- TodoApi：Fetchの通信結果とHTTPエラーを扱う。
- TODO画面：codeとmessageを使用してエラーを表示する。

DELETEの204応答は本文なしとして扱う。

DB接続文字列や内部エラーの詳細は利用者に表示しない。

## 8. 実装への注意事項

既存のindex.ts、db.ts、package.json、tsconfig.jsonを活用する。

index.tsにはTODO用のRouter登録と画面ルートを追加し、既存ルートを維持する。

TypeScriptのコンパイル対象には、新しいsrc/apps/todo配下のファイルも含める。

V1では認証、優先度、絞り込み、タイトル更新を実装しない。

PreviewとProductionは同じNeon DBを使用するため、架空の授業用データだけを使用する。

テストはLocal・Vercel Preview・Productionで実施し、結果をdocs/todo/04_test_results.mdに記録する。

0件テストのために既存のDBデータを削除しない。

## 9. 要確認事項

- 実装時のTypeScript設定とコンパイル対象
- 追加するRouterのimport・export形式
- テーブル作成SQLの自動採番方式

これらは既存プロジェクトと実装手順書を照合して確定する。
