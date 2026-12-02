export function accountEmail(username) {
  const name = username.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{2,31}$/u.test(name)) {
    throw new Error('ユーザー名は半角英数字で始め、半角英数字・ハイフン・アンダースコアで3〜32文字にしてください。');
  }
  return name + '@users.shiken-note.invalid';
}

export async function initializeUsernameLogin(config) {
  const [{initializeApp}, authSDK, databaseSDK] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js'),
    import('https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js')
  ]);
  const app = initializeApp(config, 'shiken-note-pages');
  const auth = authSDK.getAuth(app);
  auth.languageCode = 'ja';
  await auth.authStateReady();

  const database = databaseSDK.getDatabase(app);

  function accountRef(uid) {
    if (auth.currentUser?.uid !== uid) throw new Error('ログイン状態が変わりました。');
    return databaseSDK.ref(database, 'studyAccounts/' + uid);
  }

  return {
    get uid() { return auth.currentUser?.uid ?? null; },
    onUserChanged(onChange) {
      return authSDK.onAuthStateChanged(auth, user => onChange(user?.uid ?? null));
    },
    signIn: (username, password) => authSDK.signInWithEmailAndPassword(auth, accountEmail(username), password),
    register(username, password) {
      if (password.length < 8) throw new Error('パスワードは8文字以上にしてください。');
      return authSDK.createUserWithEmailAndPassword(auth, accountEmail(username), password);
    },
    signOut: () => authSDK.signOut(auth),
    read(uid) {
      const target = accountRef(uid);
      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          unsubscribe();
          reject(new Error('アカウントの学習データの読み込みがタイムアウトしました。'));
        }, 9000);
        // Keep the listener active so Firebase can seed transactions with the
        // server's current revision, including when this device just signed in.
        const unsubscribe = databaseSDK.onValue(target, snapshot => {
          clearTimeout(timeout);
          resolve(snapshot.val());
        }, error => {
          clearTimeout(timeout);
          reject(error);
        });
      });
    },
    async write(uid, expectedRevision, record) {
      const result = await databaseSDK.runTransaction(accountRef(uid), current => {
        if ((current?.revision ?? null) !== expectedRevision) return;
        return record;
      }, {applyLocally: false});
      return result.committed && result.snapshot.val()?.revision === record.revision;
    }
  };
}
