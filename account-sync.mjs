export async function readStudyAccount(login) {
  const key = login.uid;
  if (!key) return null;
  const record = await login.read(key);
  if (login.uid !== key) throw new Error('GitHubのログイン状態が変わりました。');
  return {key, login, revision: record?.revision ?? null, state: record ? JSON.parse(record.data) : null};
}

export class StudyAccount {
  constructor({key, revision, login}, readState, onStatus) {
    this.key = key;
    this.login = login;
    this.revision = revision;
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
        if (new Blob([body]).size > 8_000_000) throw new Error('学習データが保存上限を超えています。');
        this.dirty = false;
        const revision = crypto.randomUUID();
        const saved = await this.login.write(this.key, this.revision, {revision, data: body});
        if (!saved) {
          this.dirty = true;
          this.setStatus('conflict');
          return false;
        }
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
