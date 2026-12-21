const form = document.querySelector('form');
const input = document.querySelector('#invite-code');
const button = form.querySelector('button');
const message = document.querySelector('#message');

async function currentWorker() {
  const url = new URL('./study-worker.js?v=fab8a6421372fce0', location.href);
  const registration = await navigator.serviceWorker.register(url, {updateViaCache: 'none'});
  const worker = [registration.installing, registration.waiting, registration.active]
    .find(candidate => candidate?.scriptURL === url.href);
  if (!worker) throw new Error('The current study worker is unavailable');
  if (worker.state === 'activated') return worker;

  await new Promise((resolve, reject) => {
    const finish = error => {
      clearTimeout(timeout);
      worker.removeEventListener('statechange', check);
      if (error) reject(error);
      else resolve();
    };
    const check = () => {
      if (worker.state === 'activated') finish();
      if (worker.state === 'redundant') finish(new Error('Study worker installation failed'));
    };
    const timeout = setTimeout(() => finish(new Error('Study worker installation timed out')), 15_000);
    worker.addEventListener('statechange', check);
    check();
  });
  return worker;
}

function requestSession(worker, request) {
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const timeout = setTimeout(() => {
      channel.port1.close();
      reject(new Error('Worker response timed out'));
    }, 30_000);
    channel.port1.onmessage = ({data}) => {
      clearTimeout(timeout);
      channel.port1.close();
      resolve(data);
    };
    worker.postMessage(request, [channel.port2]);
  });
}

function openSession(result) {
  if (result?.status !== 'ok' || !/^[a-f0-9]{32}$/u.test(result.session)) return false;
  form.reset();
  location.replace('./_study/' + result.session + '/');
  return true;
}

async function resumeSession() {
  button.disabled = true;
  message.textContent = 'このブラウザの利用状態を確認しています。';
  try {
    const result = await requestSession(await currentWorker(), {action: 'resume'});
    if (openSession(result)) return;
  } catch {
    // The input remains available if the browser couldn't restore a session.
  }
  message.textContent = '';
  button.disabled = false;
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (button.disabled) return;
  const code = input.value.replace(/\s/gu, '');
  if (!/^[A-Za-z0-9_-]{24}$/u.test(code)) {
    message.textContent = '招待コードを確認してください。';
    input.select();
    return;
  }
  button.disabled = true;
  message.textContent = '試験ノートを開いています。';
  try {
    const result = await requestSession(await currentWorker(), {action: 'unlock', code});
    if (result.status === 'invalid') {
      message.textContent = '招待コードが違います。';
      input.select();
    } else if (!openSession(result)) {
      throw new Error('Could not open the study vault');
    }
  } catch {
    message.textContent = '試験ノートを開けませんでした。ブラウザや通信環境を確認して、もう一度お試しください。';
  } finally {
    button.disabled = false;
  }
});

resumeSession();
