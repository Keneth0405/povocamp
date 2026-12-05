import { urlAppsScript } from './config.js';
import { fields, consent } from './form.js';
import { makePdf } from './pdf.js';

function cargarPdfKit() {
  if (globalThis.PDFDocument) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL('../vendor/pdfkit.standalone.js', import.meta.url);
    script.onload = resolve;
    script.onerror = () => {
      script.remove();
      reject(new Error('No se pudo cargar el generador de PDF.'));
    };
    document.head.append(script);
  });
}

function base64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(new Error('No se pudo leer el PDF generado.'));
    reader.readAsDataURL(blob);
  });
}

export async function enviarInscripcion(requestId, data, checks, strokes) {
  const url = urlAppsScript.trim();
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) {
    throw new Error('Pega la URL de Apps Script que termina en /exec en js/config.js.');
  }

  await cargarPdfKit();
  const blob = await makePdf(data, checks, strokes, requestId);
  const nonce = crypto.randomUUID();
  const answers = [
    ...fields.map(f => data[f.key]),
    ...Object.keys(consent).map(key => checks[key] ? 'Sí' : 'No'),
  ];
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([answers, strokes])));
  const hash = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
  const payload = JSON.stringify({ requestId, hash, answers, pdf: await base64(blob) });

  await new Promise((resolve, reject) => {
    const iframe = document.createElement('iframe');
    iframe.name = 'povoa-' + nonce;
    iframe.title = 'Confirmación de inscripción';
    iframe.hidden = true;
    const post = document.createElement('form');
    post.hidden = true;
    post.method = 'POST';
    post.action = url;
    post.target = iframe.name;

    for (const [name, value] of Object.entries({ origin: location.origin, nonce, payload })) {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      input.value = value;
      post.append(input);
    }

    function clean() {
      clearTimeout(timer);
      window.removeEventListener('message', receive);
      post.remove();
      iframe.remove();
    }

    function receive(event) {
      if (!/^https:\/\/(?:script\.google\.com|[a-z0-9-]+-script\.googleusercontent\.com|script\.googleusercontent\.com)$/.test(event.origin)) return;
      if (event.data?.channel !== 'povoa-inscripcion' || event.data.nonce !== nonce) return;
      clean();
      if (event.data.ok) resolve();
      else reject(new Error(event.data.message || 'No pudimos confirmar la inscripción.'));
    }

    const timer = setTimeout(() => {
      clean();
      reject(new Error('No pudimos confirmar el envío. Intenta de nuevo desde esta misma pestaña con los mismos datos.'));
    }, 55000);
    window.addEventListener('message', receive);
    document.body.append(iframe, post);
    post.submit();
  });

  return blob;
}
