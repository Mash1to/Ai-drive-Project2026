# TODOアプリ V1 実装手順書

## 1. 目的

要件定義書 `01_requirements.md` と設計書 `02_design.md` に基づき、既存のExpress・TypeScript・EJSサイトにTODO管理機能を追加する。

REQ-01（一覧取得）、REQ-02（新規登録）、REQ-03（完了状態の部分更新）、REQ-04（削除）を実装する。

作業は **SQL → 一覧API → 登録API → 更新API → 削除API → TodoApi → 画面 → Local → Preview → Pull Request → Production** の順に進める。

## 2. 作業開始前の確認

**対象ファイル：** 既存プロジェクト全体

**作業内容：**

- `feature/todo-v1` ブランチで作業する。
- 既存の `/`、`/api/db-check`、`/db-sample` を維持する。
- 既存の `db.ts` と環境変数 `DATABASE_URL` を利用する。
- `.env` や接続文字列はGitに登録しない。

**確認コマンド：**

`git branch --show-current`

`git status`

**期待結果：** ブランチ名が `feature/todo-v1` である。

**失敗時：** 現在のブランチ名と未コミットの変更を確認する。

## 3. SQLの作成とデータベース準備

### 工程01：SQLファイルの作成

**対象ファイル：** `sql/todo/020_create_todo_tasks.sql`

**作業内容：**

`todo_tasks` テーブルを作成するSQLを記述する。

| カラム | データ型 | 制約 |
|---|---|---|
| id | INTEGER | 自動採番、主キー |
| title | TEXT | NOT NULL |
| is_completed | BOOLEAN | NOT NULL、DEFAULT false |
| created_at | TIMESTAMPTZ | NOT NULL、DEFAULT NOW() |

既存の `products` テーブルは変更しない。

**確認コマンド：**

`git status --short`

**期待結果：** 作成したSQLファイルがGitの変更対象に表示される。

**失敗時：** 保存先とファイル名を確認する。

### 工程02：Neon SQL EditorでSQLを実行

**対象：** Neon PostgreSQL

**作業内容：**

1. NeonのSQL Editorを開く。
2. 対象のNeonブランチとデータベースを確認する。
3. 工程01で作成したSQLを実行する。
4. `todo_tasks` テーブルが作成されたことを確認する。
5. `sql/README.md` に実行先、実行日、結果を記録する。

**確認SQL：**

`SELECT * FROM todo_tasks ORDER BY id;`

**期待結果：** エラーなく実行される。新規テーブルなら0件となる。

**失敗時：** 接続先DB、SQL文、Neonのエラーメッセージを確認する。

※SQLをGitに保存しても、Neonで自動実行されるわけではない。

## 4. バックエンドの実装

### 工程03：REQ-01 TODO一覧取得

**対象ファイル：**

- `src/apps/todo/todoModel.ts`
- `src/apps/todo/todoController.ts`
- `src/apps/todo/todoRouter.ts`
- `index.ts`
- `tsconfig.json`

**作業内容：**

- ModelでTODOをid昇順に取得する。
- Controllerで成功JSONとエラーJSONを返す。
- RouterにGETルートを定義する。
- index.tsでRouterを `/api/v1/todos` に登録する。
- tsconfig.jsonに `src/**/*.ts` を追加し、新規TypeScriptファイルもコンパイルする。

**確認コマンド：**

`npm run build`

`curl.exe -i http://localhost:3000/api/v1/todos`

※API確認時は `npm run dev` でサーバーを起動しておく。

**期待結果：** ビルドが成功し、GETが200を返す。0件なら `{"status":"success","data":[]}` となる。

**失敗時：** tsconfig.json、Routerの登録、SQLのSELECT処理を確認する。

### 工程04：REQ-02 TODO新規登録

**対象ファイル：**

- `todoModel.ts`
- `todoController.ts`
- `todoRouter.ts`

**作業内容：**

- POST `/api/v1/todos` を実装する。
- JSONからtitleを取得する。
- 前後の空白を除去する。
- 1〜100文字の検証を行う。
- DBに登録し、採番済みのTODOを返す。
- isCompletedの初期値をfalseにする。

**確認コマンド：**

`npm run build`

PowerShellで以下を実行する。

`Invoke-RestMethod -Method Post -Uri "http://localhost:3000/api/v1/todos" -ContentType "application/json" -Body '{"title":"Todo test"}'`

**期待結果：** 201 Createdで登録されたTODOを返す。

titleの欠落・型違いは400、空白のみ・101文字以上は422となる。

**失敗時：** JSONの受信設定、入力検証、INSERT文を確認する。

### 工程05：REQ-03 完了状態の部分更新

**対象ファイル：**

- `todoModel.ts`
- `todoController.ts`
- `todoRouter.ts`

**作業内容：**

- PATCH `/api/v1/todos/:id` を実装する。
- IDが1以上の整数か検証する。
- isCompletedが真偽値か確認する。
- 指定したTODOの完了状態だけを更新する。

**確認コマンド：**

`npm run build`

`curl.exe -i http://localhost:3000/api/v1/todos`

取得したIDを使い、PATCHリクエストで `{"isCompleted":true}` を送信する。

**期待結果：** 200 OKで更新後のTODOを返す。ID不正は400、未存在IDは404となる。

**失敗時：** パスパラメータ、真偽値の検証、UPDATE文を確認する。

### 工程06：REQ-04 TODO削除

**対象ファイル：**

- `todoModel.ts`
- `todoController.ts`
- `todoRouter.ts`

**作業内容：**

- DELETE `/api/v1/todos/:id` を実装する。
- 指定IDのTODOを削除する。
- 成功時は204を返し、本文は返さない。

**確認コマンド：**

`npm run build`

`curl.exe -i -X DELETE http://localhost:3000/api/v1/todos/対象ID`

※対象IDには、自分がテスト用に登録したTODOのIDを指定する。

**期待結果：** 204 No Contentが返り、一覧から対象のTODOがなくなる。

**失敗時：** IDの検証、DELETE文、レスポンス処理を確認する。

## 5. フロントエンドの実装

### 工程07：TodoApiクラスの作成

**対象ファイル：** `public/todo/todo.js`

**作業内容：**

Fetch APIを使うTodoApiクラスを作成する。

| メソッド | 対応する機能 |
|---|---|
| getTodos() | REQ-01 |
| createTodo(title) | REQ-02 |
| updateCompletion(id, isCompleted) | REQ-03 |
| deleteTodo(id) | REQ-04 |

HTTPステータスに応じて成功・エラーを処理する。DELETEの204ではJSONを読み込まない。

**確認方法：** ブラウザの開発者ツールで、Fetchのリクエスト先と応答を確認する。

**期待結果：** 4メソッドが設計どおりのAPIを呼び出す。

**失敗時：** URL、HTTPメソッド、JSONの送信形式を確認する。

### 工程08：TODO画面の作成

**対象ファイル：**

- `views/todo/index.ejs`
- `public/todo/todo.js`
- `index.ts`

**作業内容：**

- `/todo` でEJS画面を表示する。
- タイトル入力欄と追加ボタンを設置する。
- TODO一覧と完了チェックボックスを設置する。
- 削除ボタンを設置する。
- 処理中・入力エラー・通信エラーを表示する。
- 操作後は一覧を再取得する。

**確認コマンド：**

`npm run build`

`npm run dev`

ブラウザで `http://localhost:3000/todo` を開く。

**期待結果：** TODO画面が表示され、一覧・登録・完了切替・削除を操作できる。

0件の場合は「TODOがありません」と表示される。

**失敗時：** EJSのパス、JavaScriptファイル、Fetch通信、ブラウザのConsoleを確認する。

## 6. ローカル環境のテスト

### 工程09：Localでの検証

**対象ファイル：** `docs/todo/04_test_results.md`

**作業内容：**

以下を確認して結果を記録する。

- REQ-01：一覧取得と0件時の表示
- REQ-02：正常登録と入力エラー
- REQ-03：正常更新、ID不正、未存在ID
- REQ-04：正常削除、ID不正、未存在ID
- `/todo` の画面操作
- 既存の `/` と `/api/db-check` の動作

**確認コマンド：**

`npm run build`

`npm run dev`

**期待結果：** ビルドが成功し、各機能が設計どおり動作する。

**失敗時：** サーバーログ、ブラウザのConsole、Networkタブを確認する。

既存データを削除して0件テストを行わない。実施できない場合は理由を記録する。

## 7. Vercel Previewでのテスト

### 工程10：作業ブランチのプッシュ

**対象：** GitHub、Vercel Preview

**作業内容：**

変更内容を確認し、`feature/todo-v1` にコミットしてGitHubへプッシュする。

**確認コマンド：**

`git status`

`git add docs/todo src/apps/todo views/todo public/todo sql/todo sql/README.md index.ts tsconfig.json`

`git commit -m "feat: implement todo v1"`

`git push -u origin feature/todo-v1`

**期待結果：** GitHubに変更が保存され、Vercel Previewのデプロイが成功する。

**失敗時：** Gitの変更内容、Vercelのビルドログ、環境変数を確認する。

`.env` はコミットしない。

### 工程11：Previewの確認

**対象：** Vercel Preview URL

**作業内容：**

PreviewでTODO画面と4つのAPIを確認する。

**確認方法：** VercelのDeploymentがReadyになっていることを確認し、Preview URLの `/todo` と `/api/v1/todos` にアクセスする。

**期待結果：** Localと同じ機能が動作する。

**失敗時：** VercelのFunction Logs、DATABASE_URL、Neonの接続先を確認する。

PreviewとProductionは同じNeon DBを参照するため、テストには架空のデータだけを使う。

## 8. Pull Requestと本番確認

### 工程12：Pull Requestを作成

**対象：** GitHub

**作業内容：**

- `feature/todo-v1` から `main` へのPull Requestを作成する。
- 変更したファイルを確認する。
- Local・Previewのテスト結果を確認する。
- SQLの実行先と結果を記録する。
- 問題がなければmainへマージする。

**確認方法：** GitHubのPull Request画面でFiles changedとチェック結果を確認する。

**期待結果：** PRがmainへマージされる。

**失敗時：** 差分、競合、Vercelのビルド結果を確認する。

### 工程13：Productionでの最終確認

**対象：** Vercel Production

**作業内容：**

マージ後、Productionで `/todo` と4つのAPIを確認する。

**確認方法：** VercelのProduction DeploymentがReadyになっていることを確認し、本番URLで動作テストを実施する。

**期待結果：** Local・Preview・Productionの3環境でV1が正常動作する。

**失敗時：** ProductionのFunction Logs、環境変数、DB接続を確認する。

各環境のURL・確認日時・結果を `04_test_results.md` に記録する。

## 9. 完了条件

- REQ-01〜REQ-04の4機能が実装されている。
- DBのテーブル名が `todo_tasks` で統一されている。
- APIのURLが `/api/v1/todos` で統一されている。
- TodoApiの4メソッドとAPIの4操作が対応している。
- Local・Preview・Productionでテスト済みである。
- 既存のトップページとDB接続確認APIが動作する。
- SQLと4文書がGitHubに保存されている。
- Pull Requestがmainへマージされている。

## 10. 実装前の確認事項

- `tsconfig.json` のコンパイル対象を新規TypeScriptファイルに対応させる。
- `todoRouter.ts` のimport・export形式を統一する。
- `020_create_todo_tasks.sql` の自動採番方式を確定する。
- 要件定義書・設計書・実装手順書の機能名、URL、DBカラム名が一致していることを確認する。

これらの確認後に実装を開始する。
