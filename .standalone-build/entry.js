import { bootBackend } from './backend.js';

function showFatal(error) {
  console.error(error);
  const main = document.getElementById('main');
  if (!main) return;
  const message = String((error && error.message) || error || 'Unknown error');
  main.innerHTML = `<section class="section" style="min-height:70vh;display:grid;place-items:center">
    <div class="container" style="max-width:640px;text-align:center">
      <span class="eyebrow" style="justify-content:center">RE:SOURCE</span>
      <h1 class="h2" style="margin:16px 0 12px">The offline app could not start</h1>
      <p class="lead" style="margin:0 auto 18px">Please open this file in a recent version of Chrome, Edge, Firefox or Safari. If the problem continues, reload the page.</p>
      <p class="small muted" style="word-break:break-word">Technical detail: ${message.replace(/[<>&]/g, '')}</p>
    </div>
  </section>`;
}

(async () => {
  try {
    await bootBackend();
    await import('../public/js/main.js');
  } catch (error) {
    showFatal(error);
  }
})();
