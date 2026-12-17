const form = document.querySelector('form');
const input = document.querySelector('#invite-code');
const button = form.querySelector('button');
const message = document.querySelector('#message');

function startSession(worker, code) {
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
    worker.postMessage({action: 'unlock', code}, [channel.port2]);
  });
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
    await navigator.serviceWorker.register('./study-worker.js');
    const {active} = await navigator.serviceWorker.ready;
    const result = await startSession(active, code);
    if (result.status === 'invalid') {
      message.textContent = '招待コードが違います。';
      input.select();
    } else if (result.status === 'ok' && /^[a-f0-9]{32}$/u.test(result.session)) {
      form.reset();
      location.replace('./_study/' + result.session + '/');
    } else {
      throw new Error('Could not open the study vault');
    }
  } catch {
    message.textContent = '試験ノートを開けませんでした。ブラウザや通信環境を確認して、もう一度お試しください。';
  } finally {
    button.disabled = false;
  }
});
