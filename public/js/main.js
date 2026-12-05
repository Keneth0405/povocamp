import { enviarInscripcion } from './envio.js';
import { steps, consent, rules, validate } from './form.js';

const app = document.querySelector('#app');
app.innerHTML = `
<header class="border-b border-white/10 bg-ink text-white">
  <div class="shell flex min-h-19 items-center justify-between gap-3">
    <a href="#" class="flex items-center gap-3" aria-label="Inicio de Christmas Camp POVOA">
      <img src="./logos/povoa.webp" alt="Academia Póvoa" class="size-11 sm:size-13">
      <span class="border-l border-white/20 pl-3 text-xs leading-tight font-extrabold tracking-wide sm:text-sm">CHRISTMAS CAMP<br><span class="text-gold">POVOA 2026</span></span>
    </a>
    <img src="./logos/pds.webp" alt="Partner Development Sport" class="w-27 sm:w-33">
  </div>
</header>
<main>
  <section class="hero relative isolate overflow-hidden bg-ink text-white" aria-label="Christmas Camp POVOA">
    <div class="hero-image absolute inset-0 -z-20" id="hero-image"></div>
    <div class="pitch absolute -z-10" aria-hidden="true"><i></i></div>
    <div class="shell relative flex min-h-90 flex-col justify-center py-11 sm:min-h-110 sm:py-16">
      <p class="mb-4 flex items-center gap-3 text-xs font-extrabold tracking-[.18em] text-gold uppercase"><span class="h-0.5 w-7 bg-gold"></span> Inscripciones 2026</p>
      <h1 class="text-[clamp(3rem,8vw,6.35rem)] leading-[.88] font-black tracking-[-.068em] uppercase">Christmas<br>Camp <span class="text-gold">POVOA</span></h1>
      <p class="mt-5 max-w-md text-sm leading-relaxed text-blue-50 sm:text-base">Inscribe a tu jugador y prepáralo para vivir el fútbol en el campamento.</p>
      <a href="#inscripcion" class="btn primary mt-6 w-fit">Completar inscripción <span aria-hidden="true">↓</span></a>
      <div id="carousel-controls" class="mt-6 flex gap-2" aria-label="Fotos del campamento" hidden></div>
    </div>
  </section>
  <div class="shell py-7 sm:py-12" id="inscripcion">
    <div class="mb-6 grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
      <div><h2 class="text-3xl font-black tracking-tight sm:text-4xl">Formulario de inscripción</h2>
      <p class="mt-2 text-sm text-muted">Debe completarlo el padre, la madre o el encargado del participante.</p></div>
      <p class="text-xs text-muted"><span class="font-bold text-navy">*</span> Campo obligatorio</p>
    </div>
    <div class="form-layout grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <div class="card overflow-hidden">
        <ol id="progress" class="grid grid-cols-4 border-b border-line bg-slate-50 px-2 py-4 sm:px-5" aria-label="Pasos del formulario"></ol>
        <form id="form" novalidate class="p-4 sm:p-7"></form>
      </div>
      <aside class="card flex gap-3 p-5 lg:block">
        <span class="grid size-9 shrink-0 place-items-center rounded-xl bg-yellow-100 text-sm font-black text-navy" aria-hidden="true">i</span>
        <div><h2 class="text-base font-extrabold lg:mt-3">Alimentación</h2>
        <p class="mt-1 text-sm leading-relaxed text-muted">La Academia facilita una opción de compra durante el campamento. La alimentación corre por cuenta de cada familia.</p></div>
      </aside>
    </div>
  </div>
</main>
<footer class="border-t border-line bg-white py-6 text-center text-xs text-muted">Christmas Camp POVOA 2026 · Academia Póvoa y Partner Development Sport</footer>`;

const storage = {};
const checks = {};
let strokes = [];
let step = 0;
let furthest = 0;
let requestId = crypto.randomUUID();
let busy = false;
const form = document.querySelector('#form');
const progress = document.querySelector('#progress');
const required = '<span class="text-navy" aria-hidden="true"> *</span>';

const photos = [1, 2, 3].map(n => `./carrusel/camp-${n}.jpg`);
Promise.all(photos.map(url => new Promise(resolve => {
  const img = new Image();
  img.onload = () => resolve(url);
  img.onerror = () => resolve(null);
  img.src = url;
}))).then(results => {
  const available = results.filter(Boolean);
  if (!available.length) return;
  const backdrop = document.querySelector('#hero-image');
  const controls = document.querySelector('#carousel-controls');
  const show = index => {
    backdrop.style.backgroundImage = `linear-gradient(90deg, #07192bed, #07192b85), url("${available[index]}")`;
    document.querySelector('.pitch').hidden = true;
    [...controls.children].forEach((button, i) => button.setAttribute('aria-pressed', i === index));
  };
  available.forEach((_, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'photo-dot';
    button.setAttribute('aria-label', `Ver foto ${i + 1}`);
    button.addEventListener('click', () => show(i));
    controls.append(button);
  });
  controls.hidden = available.length < 2;
  show(0);
});

function renderField(f) {
  const id = f.key;
  const attrs = `id="${id}" name="${id}" aria-describedby="${id}-error" ${f.optional ? '' : 'required'}`;
  let input;
  if (f.values) input = `<select ${attrs}><option value="">Selecciona</option>${f.values.map(v => `<option>${v}</option>`).join('')}</select>`;
  else if (f.type === 'textarea') input = `<textarea ${attrs} rows="3" maxlength="${f.max}"></textarea>`;
  else input = `<input ${attrs} type="${f.type === 'identity' || f.type === 'number' ? 'text' : f.type}" ${f.type === 'number' ? 'inputmode="numeric" maxlength="3"' : f.type === 'date' ? '' : `maxlength="${f.type === 'identity' ? 24 : 120}"`} ${f.autocomplete ? `autocomplete="${f.autocomplete}"` : ''}>`;
  return `<div class="${f.wide || f.type === 'textarea' ? 'sm:col-span-2' : ''}" id="wrap-${id}" ${f.depends ? 'hidden' : ''}>
    <label for="${id}" class="field-label">${f.label}${f.optional ? '' : required}</label>
    ${input}<p id="${id}-error" class="error" hidden></p>
  </div>`;
}

function renderSignature() {
  return `<details open class="rounded-2xl border border-line bg-slate-50 p-4">
    <summary class="cursor-pointer text-sm font-extrabold text-navy">Reglamento del campamento</summary>
    <ol class="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-muted">${rules.map(rule => `<li>${rule}</li>`).join('')}</ol>
  </details>
  <fieldset class="mt-6 space-y-3">
    <legend class="mb-3 font-extrabold">Autorizaciones</legend>
    ${Object.entries(consent).map(([key, label]) => `<label class="check"><input type="checkbox" name="${key}" id="${key}" ${key === 'photos' ? '' : 'required'}><span>${label}${key === 'photos' ? '' : required}</span></label>`).join('')}
  </fieldset>
  <div class="mt-6">
    <div class="mb-2 flex items-center justify-between gap-2">
      <h3 id="signature-title" class="font-extrabold">Firma del responsable${required}</h3>
      <button type="button" class="text-sm font-bold text-navy underline underline-offset-4" id="clear">Borrar firma</button>
    </div>
    <p class="mb-3 text-sm text-muted" id="sign-help">Firma con el dedo o el mouse en el recuadro.</p>
    <canvas class="signature" width="720" height="260" aria-labelledby="signature-title" aria-describedby="sign-help" id="signature"></canvas>
  </div>`;
}

function render(focus = false) {
  progress.innerHTML = steps.map((item, i) => `<li class="min-w-0 text-center"><button type="button" data-step="${i}" ${i > furthest ? 'disabled' : ''} ${i === step ? 'aria-current="step"' : ''} class="step-button w-full"><b>${i < step ? '✓' : i + 1}</b><span>${item.title}</span></button></li>`).join('');
  const model = steps[step];
  form.innerHTML = `<h3 tabindex="-1" id="step-title" class="text-2xl font-black tracking-tight outline-none">${model.title}</h3>
    <p class="mt-1 mb-6 text-sm text-muted">${model.intro}</p>
    ${model.groups.map(group => `<fieldset class="mb-6 min-w-0 border-b border-line pb-6"><legend class="mb-3 text-sm font-extrabold text-navy">${group.title}</legend><div class="grid gap-4 sm:grid-cols-2">${group.fields.map(renderField).join('')}</div></fieldset>`).join('')}
    ${step === 3 ? renderSignature() : ''}
    <p class="error mt-4" id="status" role="alert" hidden></p>
    <div class="mt-5 flex flex-wrap items-center justify-between gap-3">
      ${step > 0 ? '<button class="btn secondary" id="back" type="button">← Atrás</button>' : '<span></span>'}
      <button class="btn primary" id="continue" type="submit">${step === 3 ? 'Enviar inscripción' : 'Continuar'} <span aria-hidden="true">→</span></button>
    </div>`;
  for (const element of form.elements) {
    if (element.type === 'checkbox') element.checked = Boolean(checks[element.name]);
    else if (element.name) element.value = storage[element.name] ?? '';
  }
  setConditional();
  if (step === 3) setupSignature();
  document.querySelector('#back')?.addEventListener('click', () => go(step - 1));
  if (focus) document.querySelector('#step-title').focus();
}

function setConditional() {
  for (const f of steps[step].groups.flatMap(g => g.fields)) {
    if (f.depends) document.querySelector('#wrap-' + f.key).hidden = storage[f.depends] !== 'Sí';
  }
}

function go(index) {
  step = index;
  furthest = Math.max(furthest, step);
  render(true);
  document.querySelector('#inscripcion').scrollIntoView({ block: 'start' });
}

function setupSignature() {
  const canvas = document.querySelector('#signature');
  const ctx = canvas.getContext('2d');
  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#042556';
    ctx.lineWidth = 4;
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const path of strokes) {
      ctx.beginPath();
      path.forEach(([x, y], i) => {
        if (i) ctx.lineTo(x * canvas.width, y * canvas.height);
        else ctx.moveTo(x * canvas.width, y * canvas.height);
      });
      ctx.stroke();
    }
  };
  let pointer = null;
  let points = strokes.reduce((total, path) => total + path.length, 0);
  const point = event => {
    const bounds = canvas.getBoundingClientRect();
    const clamp = n => Math.round(Math.max(0, Math.min(1, n)) * 10000) / 10000;
    return [clamp((event.clientX - bounds.left) / bounds.width), clamp((event.clientY - bounds.top) / bounds.height)];
  };
  canvas.addEventListener('pointerdown', event => {
    if (busy || pointer !== null || event.button !== 0 || strokes.length >= 100 || points >= 4000) return;
    pointer = event.pointerId;
    canvas.setPointerCapture(pointer);
    strokes.push([point(event)]);
    points++;
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== pointer || points >= 4000) return;
    strokes.at(-1).push(point(event));
    points++;
    draw();
  });
  for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(eventName, event => {
      if (event.pointerId === pointer) pointer = null;
    });
  }
  document.querySelector('#clear').addEventListener('click', () => {
    strokes = [];
    points = 0;
    draw();
  });
  draw();
}

form.addEventListener('input', event => {
  const element = event.target;
  if (!element.name) return;
  if (element.type === 'checkbox') checks[element.name] = element.checked;
  else storage[element.name] = element.value;
  element.removeAttribute('aria-invalid');
  const hint = document.getElementById(element.name + '-error');
  if (hint) hint.hidden = true;
  setConditional();
});

progress.addEventListener('click', event => {
  const button = event.target.closest('[data-step]');
  if (button && !busy) go(Number(button.dataset.step));
});

function showErrors(errors) {
  let first;
  for (const [key, message] of Object.entries(errors)) {
    const hint = document.getElementById(key + '-error');
    if (!hint) continue;
    hint.textContent = message;
    hint.hidden = false;
    const element = document.getElementById(key);
    element.setAttribute('aria-invalid', 'true');
    first ??= element;
  }
  first?.focus();
  return Boolean(first);
}

function status(message) {
  const alert = document.querySelector('#status');
  alert.hidden = !message;
  alert.textContent = message;
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy) return;
  const { data, errors } = validate(storage);
  if (showErrors(errors)) return;
  if (step < 3) {
    go(step + 1);
    return;
  }
  if (Object.keys(errors).length) {
    const invalidStep = steps.findIndex(s => s.groups.some(g => g.fields.some(f => errors[f.key])));
    go(invalidStep);
    showErrors(errors);
    return;
  }
  if (!checks.participation || !checks.emergency || !checks.data) {
    status('Marca las tres autorizaciones obligatorias.');
    form.querySelector('input[required]:not(:checked)')?.focus();
    return;
  }
  if (!strokes.some(path => path.some(([x, y]) => Math.hypot(x - path[0][0], y - path[0][1]) > 0.02))) {
    status('Agrega tu firma antes de enviar.');
    return;
  }
  busy = true;
  status('');
  form.setAttribute('aria-busy', 'true');
  const controls = [...form.elements];
  controls.forEach(el => { el.disabled = true; });
  document.querySelector('#continue').textContent = 'Enviando…';
  try {
    const blob = await enviarInscripcion(requestId, data, checks, strokes);
    const url = URL.createObjectURL(blob);
    Object.keys(storage).forEach(key => delete storage[key]);
    Object.keys(checks).forEach(key => delete checks[key]);
    strokes = [];
    progress.hidden = true;
    form.innerHTML = `<div class="py-10 text-center">
      <span class="mx-auto grid size-14 place-items-center rounded-full bg-yellow-100 text-2xl font-black text-navy" aria-hidden="true">✓</span>
      <h3 tabindex="-1" id="success-title" class="mt-4 text-3xl font-black tracking-tight">¡Nos vemos en el camp!</h3>
      <p class="mt-2 text-sm text-muted">Recibimos tu inscripción. Puedes descargar tu copia firmada.</p>
      <a id="download" class="btn secondary mt-6 inline-flex" download="Inscripcion-Christmas-Camp-POVOA.pdf">Descargar copia firmada ↓</a>
      <button id="another" class="mx-auto mt-4 block text-sm font-bold text-navy underline" type="button">Inscribir a otro participante</button>
    </div>`;
    document.querySelector('#download').href = url;
    document.querySelector('#another').addEventListener('click', () => {
      URL.revokeObjectURL(url);
      requestId = crypto.randomUUID();
      furthest = 0;
      progress.hidden = false;
      go(0);
    });
    document.querySelector('#success-title').focus();
  } catch (error) {
    status(error instanceof TypeError || error instanceof SyntaxError
      ? 'No pudimos confirmar el envío. Revisa tu conexión y vuelve a intentar.'
      : error.message);
  } finally {
    busy = false;
    form.removeAttribute('aria-busy');
    if (document.querySelector('#continue')) {
      controls.forEach(el => { el.disabled = false; });
      document.querySelector('#continue').textContent = 'Enviar inscripción →';
    }
  }
});

render();
