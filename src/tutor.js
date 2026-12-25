(() => {
  let key = '';
  let provider = 'openai';
  let dialog;
  const requests = new Set();
  const connected = () => Boolean(key);
  const studioConnected = () => connected() && provider === 'openai';
  const names = {openai: 'OpenAI', google: 'Google Gemini', anthropic: 'Anthropic Claude'};

  function settings() {
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.setAttribute('aria-labelledby', 'tutor-settings-title');
      dialog.innerHTML = `<form>
        <h2 id="tutor-settings-title">Optional API tutor</h2>
        <p>Connect a provider to ask follow-up questions during voice practice or request feedback on a prompt. You can practice and get scores without a key.</p>
        <p class="muted">The selected provider receives your request text and may charge your API account.</p>
        <div class="field"><label for="tutor-provider">API provider</label>
        <select id="tutor-provider">${Object.entries(names).map(([id,name]) => `<option value="${id}">${name}</option>`).join('')}</select></div>
        <div class="field"><label for="tutor-key">API key</label>
        <input id="tutor-key" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="503" placeholder="Paste your provider’s key"></div>
        <p class="muted" id="tutor-key-status" role="status"></p>
        <div class="row-actions"><button class="button" type="submit">Connect for this page</button>
        <button class="button secondary" type="button" data-forget>Remove key</button>
        <button class="button secondary" type="button" data-close>Close</button></div>
      </form>`;
      document.body.append(dialog);
      const form = dialog.querySelector('form');
      const field = dialog.querySelector('input');
      const select = dialog.querySelector('select');
      const status = dialog.querySelector('[role=status]');
      form.addEventListener('submit', event => {
        event.preventDefault();
        const value = field.value.trim();
        if (!/^[A-Za-z0-9_.~-]{16,503}$/.test(value)) {
          status.textContent = 'Paste an API key for the selected provider.';
          field.focus();
          return;
        }
        for (const request of requests) request.abort();
        key = value;
        provider = select.value;
        field.value = '';
        status.textContent = `${names[provider]} key added for this page. The provider checks it on the first request.`;
      });
      dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
      dialog.querySelector('[data-forget]').addEventListener('click', () => {
        key = '';
        field.value = '';
        for (const request of requests) request.abort();
        status.textContent = 'Key removed.';
      });
      dialog.addEventListener('close', () => { field.value = ''; });
    }
    dialog.querySelector('select').value = provider;
    dialog.querySelector('[role=status]').textContent = connected()
      ? `${names[provider]} key is set. It clears when you leave or reload.`
      : 'Your key stays in memory for this page.';
    if (!dialog.open) dialog.showModal();
  }

  async function ask(mode, question, context, signal) {
    if (!connected()) throw new Error('The API tutor is optional. Add a provider key for extra explanations, or keep going with the quiz.');
    if (mode === 'speech' && !studioConnected()) throw new Error('Studio voice uses an OpenAI key.');
    const request = new AbortController();
    requests.add(request);
    try {
      const response = await fetch('/api/tutor', {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + key},
        body: JSON.stringify({mode, question, context, provider}),
        credentials: 'same-origin',
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(mode === 'speech' ? 25000 : 22000), ...(signal ? [signal] : [])]),
      });
      if (mode === 'speech' && response.ok && response.headers.get('Content-Type')?.startsWith('audio/wav')) {
        return await response.arrayBuffer();
      }
      const data = await response.json().catch(() => ({}));
      if (!response.ok || typeof data.answer !== 'string') {
        throw new Error(data.error || 'The AI tutor is unavailable. The rest of practice still works.');
      }
      return data.answer;
    } catch (error) {
      if (request.signal.aborted || signal?.aborted) throw new Error('AI request cancelled.');
      if (error.name === 'TimeoutError' || error instanceof TypeError) throw new Error('The AI connection timed out or could not connect. Try again.');
      throw error;
    } finally {
      requests.delete(request);
    }
  }

  window.addEventListener('pagehide', () => {
    key = '';
    if (dialog) {
      dialog.querySelector('input').value = '';
      dialog.close();
    }
    for (const request of requests) request.abort();
  });
  window.NSCTTutor = {settings, connected, studioConnected, ask, speech: (text, signal) => ask('speech', text, '', signal)};
})();
