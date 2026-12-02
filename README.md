# 試験ノート

GitHub Pages向けの試験対策アプリです。問題、フォルダ、4択、ランダム出題、PDFビューアー、ダークモードを含みます。ログインせず使う場合、学習データはブラウザに保存します。GitHubでログインすると、問題・フォルダ・メモ・学習記録を端末間で同期できます。自分で追加した資料は利用中のブラウザに保存します。ログイン機能は学習データの保存と同期に使います。公開ページと共通PDFは、URLを知っている人が閲覧できます。

## GitHub Pagesで公開する

1. `index.html` がリポジトリのルートに来るようにファイルをコミットします。隠しファイルの `.nojekyll`、`shared-materials`、`pdfjs` も含めます。
2. GitHubの **Settings → Pages** を開き、**Deploy from a branch**、**main**、**/ (root)** を選びます。
3. 公開後、同じブランチに変更を反映するたびにPagesが更新されます。URLは変わりません。

## GitHubログインを設定する

1. Firebaseプロジェクトにウェブアプリを登録します。
2. Firebaseの **Authentication → Sign-in method** で **GitHub** の設定を開きます。GitHubの **Settings → Developer settings → OAuth Apps** で試験ノート用のアプリを作成し、Firebaseに表示されたコールバックURLを登録します。Client IDとClient SecretをFirebaseの設定画面に入力して有効にします。**承認済みドメイン** に `haruto2190.github.io` を追加します。Client SecretはFirebaseの設定画面で管理します。
3. **Realtime Database** をロックモードで作成し、`database.rules.json` のルールを公開します。このルールは専用プロジェクトを想定しています。既存のデータベースを共用する場合は、既存ルールと競合しないことを確認して `studyAccounts` のルールを追加します。
4. Firebaseのウェブ設定とRealtime DatabaseのURLを `firebase-settings.mjs` の `firebaseSettings` に設定します。ウェブ設定はFirebaseがブラウザ向けに発行する項目です。サービスアカウントなどの管理用認証情報はリポジトリに入れません。

設定例

```js
export const firebaseSettings = {
  apiKey: 'FirebaseのウェブAPIキー',
  authDomain: 'プロジェクトの認証ドメイン',
  projectId: 'プロジェクトID',
  appId: 'ウェブアプリID',
  databaseURL: 'https://プロジェクトのRealtime Databaseホスト'
};
```

## 旧サイトから引き継ぐ

旧サイトの「データ管理」で「資料も含めて書き出す」を選びます。GitHub Pages版でGitHubにログインし、「データ管理」からZIPを読み込むと、学習データはGitHubアカウントに、追加資料は利用中のブラウザに保存されます。

基本情報とITパスポートの過去問は「元サイトを開く」から利用できます。試験ノート内で解答したい問題は、問題文と選択肢を登録します。
