const route = '/api/study-account';
const requestOptions = {credentials: 'same-origin', cache: 'no-store'};

function readRevision(response) {
  return response.headers.get('X-Study-Revision') || response.headers.get('ETag')?.replace(/^W\//u, '') || null;
}

export async function studyAuthorization(headers, getToken) {
  return getToken ? {...headers, 'X-Study-Google-Token': await getToken()} : headers;
}

export async function readStudyAccount(getToken) {
  const headers = await studyAuthorization({}, getToken);
  const response = await fetch(route, {...requestOptions, headers, signal: AbortSignal.timeout(5000)});
  if (!response.ok) throw new Error('アカウントの学習データを読み込めませんでした。');
  const key = response.headers.get('X-Study-Account');
  if (!key) return null;
  return {
    key,
    getToken,
    personalQuiz: response.headers.get('X-Study-Personal-Quiz') === 'enabled',
    revision: readRevision(response),
    state: response.status === 204 ? null : await response.json()
  };
}

export async function readPersonalQuizOrder(key, ids, signal) {
  const timeout = AbortSignal.timeout(5000);
  const response = await fetch('/api/study-personal-quiz', {
    ...requestOptions,
    method: 'POST',
    headers: {'Content-Type': 'application/json', 'X-Study-Account': key},
    body: JSON.stringify(ids),
    signal: typeof AbortSignal.any === 'function' ? AbortSignal.any([signal, timeout]) : timeout
  });
  if (!response.ok) throw new Error('ランダム出題を始められませんでした。');
  const order = await response.json();
  const expected = new Set(ids);
  if (!Array.isArray(order) || order.length !== expected.size || order.some(id => !expected.delete(id))) {
    throw new Error('出題順を読み込めませんでした。');
  }
  return order;
}

export class StudyAccount {
  constructor({key, revision, getToken, personalQuiz}, readState, onStatus) {
    this.key = key;
    this.getToken = getToken;
    this.revision = revision;
    this.personalQuiz = personalQuiz;
    this.readState = readState;
    this.onStatus = onStatus;
    this.status = 'saved';
    this.dirty = false;
    this.timer = null;
    this.inFlight = null;
  }

  get hasUnsavedChanges() {
    return this.dirty || this.inFlight !== null;
  }

  setStatus(status) {
    this.status = status;
    this.onStatus();
  }

  queue() {
    this.dirty = true;
    if (this.status === 'conflict') return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), 280);
    if (!this.inFlight) this.setStatus('queued');
  }

  flush() {
    clearTimeout(this.timer);
    if (this.inFlight) return this.inFlight;
    if (this.status === 'conflict') return Promise.resolve(false);
    if (!this.dirty) return Promise.resolve(true);
    this.inFlight = this.write().finally(() => {
      this.inFlight = null;
      this.onStatus();
    });
    return this.inFlight;
  }

  async write() {
    this.setStatus('saving');
    try {
      while (this.dirty) {
        const body = JSON.stringify(this.readState());
        this.dirty = false;
        const headers = {
          'Content-Type': 'application/json',
          'X-Study-Account': this.key,
          'X-Study-Revision': this.revision ?? 'new'
        };
        const response = await fetch(route, {
          ...requestOptions,
          method: 'PUT',
          headers: await studyAuthorization(headers, this.getToken),
          body,
          keepalive: new Blob([body]).size <= 60 * 1024,
          signal: AbortSignal.timeout(12000)
        });
        if ([401, 409, 412].includes(response.status)) {
          this.dirty = true;
          this.setStatus('conflict');
          return false;
        }
        const revision = readRevision(response);
        if (!response.ok || !revision) throw new Error('保存に失敗しました。');
        this.revision = revision;
      }
      this.setStatus('saved');
      return true;
    } catch {
      this.dirty = true;
      this.setStatus('error');
      return false;
    }
  }
}
