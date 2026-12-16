接続先を確かめるための読み取り専用SQL
NeonのSQL Editorで実行する

## 010_setup_sample_products.sql

NeonのSQL Editorで実行する。
productsテーブルを作成し、ノート・ペン・消しゴムの3件を登録する。

実行順：
1. 000_check_connection.sql
2. 010_setup_sample_products.sql

確認結果：
商品3件が表示されることを確認した。

## 020_create_todo_tasks.sql

NeonのSQL Editorで実行する。
TODO管理用のtodo_tasksテーブルを作成する。

実行環境：Neon PostgreSQL
対象ブランチ：実際のNeonブランチ名
対象DB：実際のデータベース名

確認結果：
- todo_tasksテーブルの作成成功
- SELECTによる一覧取得成功
- TODOの登録・更新・削除の動作確認済み

## AI質問アプリ V1

- 実行日：2026年12月9日
- データベース：neondb
- 実行ファイル：sql/ai/030_create_ai_qa_logs.sql
- 作成テーブル：ai_qa_logs
- 実行結果：正常終了
- 確認内容：テーブル作成、質問・回答の保存、履歴取得
- 備考：既存テーブルの変更・削除なし