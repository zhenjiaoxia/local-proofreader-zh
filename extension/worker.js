chrome.runtime.onMessage.addListener((request, sender, reply) => {
  if (!sender.tab || typeof request.text !== 'string') return;
  (async () => {
    const key = await (await fetch(chrome.runtime.getURL('local-key.json'))).json();
    const response = await fetch('http://127.0.0.1:18743/check', {
      method: 'POST', headers: {'X-Local-Key': key, 'Content-Type': 'application/json'},
      body: JSON.stringify({text: request.text})
    });
    if (!response.ok) throw new Error();
    return {issues: await response.json()};
  })().then(reply, () => reply({error: '请先双击start.cmd，再点重新检查。'}));
  return true;
});

