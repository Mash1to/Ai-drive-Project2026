# TODO機能 要件定義書（V1）

## 1. 目的

既存のExpress・TypeScript・EJSアプリにTODO管理機能を追加する。

ブラウザからTODOの一覧表示・新規登録・完了状態の切替・削除をできるようにする。

データはNeon PostgreSQLに保存し、画面からFetch APIを使用してREST APIにアクセスする。

## 2. 開発範囲

### V1で実装する機能

- TODOの一覧表示
- TODOの新規登録
- TODOの完了状態の切替
- TODOの削除
- REST API
- Neon PostgreSQLへのデータ保存

### V1で実装しない機能

- ユーザー認証
- 優先度設定
- 絞り込み機能
- TODOタイトルの更新

## 3. 機能要件

### REQ-01 TODO一覧取得

- HTTPメソッド：GET
- URL：/api/v1/todos
- 成功ステータス：200 OK

登録済みのTODOをIDの昇順で取得する。

#### 受け入れ条件

- TODOが1件以上ある場合、IDの昇順で表示される。
- TODOが0件の場合、200 OKと空配列を返す。
- 0件の場合、画面に「TODOがありません」と表示する。

### REQ-02 TODO新規登録

- HTTPメソッド：POST
- URL：/api/v1/todos
- 成功ステータス：201 Created

入力されたタイトルをデータベースに保存する。

#### 入力例

```json
{
  "title": "課題を提出する"
}
```

#### 受け入れ条件

- タイトルの前後の空白を削除する。
- タイトルは1文字以上100文字以内とする。
- 完了状態の初期値はfalseとする。
- 登録成功時は登録されたTODOを返す。
- タイトルがない場合や型が違う場合は400を返す。
- 空白のみ、または101文字以上の場合は422を返す。

### REQ-03 TODO完了状態の更新

- HTTPメソッド：PATCH
- URL：/api/v1/todos/:id
- 成功ステータス：200 OK

指定したTODOの完了状態を変更する。

#### 入力例

```json
{
  "isCompleted": true
}
```

#### 受け入れ条件

- IDは1以上の整数とする。
- isCompletedにはtrueまたはfalseを指定する。
- 指定したTODOの完了状態だけを更新する。
- IDや入力データが不正な場合は400を返す。
- 指定したTODOが存在しない場合は404を返す。

### REQ-04 TODO削除

- HTTPメソッド：DELETE
- URL：/api/v1/todos/:id
- 成功ステータス：204 No Content

指定したTODOをデータベースから削除する。

#### 受け入れ条件

- IDは1以上の整数とする。
- 削除成功後、一覧から該当TODOが消える。
- 削除成功時はレスポンス本文を返さない。
- IDが不正な場合は400を返す。
- 指定したTODOが存在しない場合は404を返す。

## 4. 画面要件

画面URL：/todo

### 必要な画面要素

- TODOタイトル入力欄
- TODO追加ボタン
- TODO一覧
- 完了チェックボックス
- 削除ボタン
- メッセージ表示領域

### 画面の動作

- Fetch APIを使用してREST APIと通信する。
- 登録・更新・削除後は一覧を再取得する。
- TODOが0件の場合はメッセージを表示する。
- 処理中・入力エラー・通信エラーを画面に表示する。
- TODOタイトルを安全に表示する。

## 5. データベース要件

テーブル名：todo_tasks

| カラム名 | データ型 | 内容 |
|---|---|---|
| id | INTEGER | 主キー・自動採番 |
| title | TEXT | タイトル・必須 |
| is_completed | BOOLEAN | 完了状態・初期値false |
| created_at | TIMESTAMPTZ | 作成日時・初期値NOW() |

APIでは以下の項目名を使用する。

- id
- title
- isCompleted
- createdAt

## 6. API共通仕様

### 成功時のレスポンス

```json
{
  "status": "success",
  "data": []
}
```

GET・POST・PATCHではstatusとdataを返す。

DELETE成功時は204を返し、本文を付けない。

### エラー時のレスポンス

```json
{
  "status": "error",
  "code": "BAD_REQUEST",
  "message": "リクエストが不正です",
  "details": []
}
```

### エラーコード

| HTTPステータス | エラーコード | 内容 |
|---|---|---|
| 400 | BAD_REQUEST | JSON不正・必須項目不足・型違い・ID不正 |
| 422 | VALIDATION_ERROR | タイトルの文字数違反 |
| 404 | NOT_FOUND | 指定したTODOが存在しない |
| 500 | INTERNAL_ERROR | サーバー内部エラー |
| 503 | DB_UNAVAILABLE | データベース接続不可 |

## 7. 完成条件

以下の動作を確認できること。

- TODOの一覧取得
- TODOの新規登録
- TODOの完了状態の更新
- TODOの削除
- 入力エラーの処理
- 存在しないIDの処理
- TODO画面の表示と操作
- 既存トップページ「/」の動作
- 既存DB接続確認「/api/db-check」の動作

### 確認環境

1. Local
2. Vercel Preview
3. Vercel Production

各環境のテスト結果はdocs/todo/04_test_results.mdに記録する。

## 8. 注意事項

- V1では認証機能を実装しない。
- 個人情報や重要なデータを登録しない。
- 架空の授業用データを使用する。
- .envやDB接続情報をGitHubに登録しない。
- PreviewとProductionは同じNeon DBを利用する。
- テストのために既存データを無断で削除しない。