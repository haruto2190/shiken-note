# 試験ノート

GitHub Pages向けの試験対策アプリです。問題、フォルダ、4択、ランダム出題、PDFビューアー、ダークモードを含みます。ログインせず使う場合、学習データはブラウザに保存します。試験ノートのユーザー名でログインすると、問題・フォルダ・メモ・学習記録を端末間で同期できます。自分で追加した資料は利用中のブラウザに保存します。ログイン機能は学習データの保存と同期に使います。公開ページと共通PDFは、URLを知っている人が閲覧できます。

## GitHub Pagesで公開する

1. `index.html` がリポジトリのルートに来るようにファイルをコミットします。隠しファイルの `.nojekyll`、`shared-materials`、`pdfjs` も含めます。
2. GitHubの **Settings → Pages** を開き、**Deploy from a branch**、**main**、**/ (root)** を選びます。
3. 公開後、同じブランチに変更を反映するたびにPagesが更新されます。URLは変わりません。

## ユーザー名とパスワードのログインを設定する

1. Firebaseプロジェクトにウェブアプリを登録します。**Authentication → Sign-in method** で **メール／パスワード** を有効にします。
2. **Realtime Database** をロックモードで作成し、`database.rules.json` のルールを公開します。既存のデータベースを共用する場合は、そのルールを保ったまま `studyAccounts` の設定を追加します。
3. Firebaseの公開ウェブ設定とRealtime DatabaseのURLを `firebase-settings.mjs` に設定します。

利用者は「データ管理」でユーザー名とパスワードを登録します。アプリはユーザー名をFirebase認証用の内部識別子に変換します。利用者のメールアドレスは登録せず、メールによるパスワード再設定も利用できません。パスワードはFirebase Authenticationで管理します。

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

旧サイトの「データ管理」で「資料も含めて書き出す」を選びます。GitHub Pages版で試験ノートのアカウントにログインし、「データ管理」からZIPを読み込むと、学習データは試験ノートのアカウントに、追加資料は利用中のブラウザに保存されます。

初期データには11フォルダ、347問、共通資料11件が含まれます。基本情報とITパスポートの過去問は「元サイトを開く」からも利用できます。
