// Films a picture frame by frame in headless Chrome, on a clock this script drives: each
// frame is exactly 1/fps of the page's time, however long the photograph takes, so an
// animation can be read on a contact sheet as it will really play. Voices are not played;
// a clip "lasts" its catalog duration and moves the mouths at the pace of syllables.
// Needs the dev server (npm run dev) and Google Chrome; frames go to build/film/<name>/
// and a contact sheet to build/film/<name>-sheet.jpg (needs ffmpeg).
//
// One component alone, given props for some seconds, one step after another:
//   node scripts/film.mjs --name cheer --module /src/components/rig/Figures.tsx --export MiloFigure \
//     --size 320x350 --plan '[{"props":{"act":{"$import":"/src/components/rig/acts.ts","name":"miloActs.idle"}},"seconds":1},
//                             {"props":{"act":{"$import":"/src/components/rig/acts.ts","name":"miloActs.cheer"}},"seconds":3,"say":"bravo"}]'
//   A prop written {"$import": module, "name": "a.b"} is that export of that module.
//   "say" plays a clip of the catalog at the start of the step.
//
// The app itself: --open clicks its way to a screen (buttons, by their text or label),
//   then the clock starts; --actions clicks at given seconds; --seconds is how long.
//   A label "css:<selector>" clicks that element; a label ending in "?" clicks only if it is there.
//   A label "best:<choices>|<prompt>" is, among the elements of the first selector, the one whose
//   name shares the most words with the text of the second: the right answer to what is asked.
//   [seconds, {"drag": label, "to": label, "seconds": 0.8}] drags one thing onto another
//   (onto itself, briefly: a tap).
//   [seconds, {"eval": code}] runs code in the page: to open the parent's dashboard in a frame
//   beside a live game, say, and tap its buttons (it runs on real time, the game on the film's).
//   node scripts/film.mjs --name story --open '["Le jardin","De la tête aux pieds","Sur mon nez"]' --seconds 20
//
// Other options: --fps 30, --url http://localhost:5199/, --size 1180x820, --sheet every,columns
// (default: a frame in 6, 8 columns), --crop x,y,w,h for the sheet, --reduced (reduced motion),
// --bg '#fff' behind a component.
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const key = process.argv[i].replace(/^--/, '');
  const next = process.argv[i + 1];
  if (next === undefined || next.startsWith('--')) args[key] = true;
  else args[key] = process.argv[++i];
}
const name = args.name || 'film';
const fps = Number(args.fps || 30);
const url = args.url || 'http://localhost:5199/';
const mount = !!args.module;
const [width, height] = (args.size || (mount ? '320x350' : '1180x820')).split('x').map(Number);
const plan = mount ? JSON.parse(args.plan || '[{"props":{},"seconds":3}]') : [];
const open = JSON.parse(args.open || '[]');
const actions = JSON.parse(args.actions || '[]');
const seconds = mount ? plan.reduce((sum, step) => sum + step.seconds, 0) : Number(args.seconds || 10);
const [every, columns] = (args.sheet || '6,8').split(',').map(Number);
const root = process.cwd();
const out = `${root}/build/film/${name}/`;
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const catalog = JSON.parse(readFileSync(`${root}/public/audio/catalog.json`, 'utf8')).clips;
const durations = Object.fromEntries(
  Object.values(catalog)
    .filter(clip => clip.durationSeconds)
    .map(clip => [clip.file, clip.durationSeconds]),
);

const port = Number(args.port || 9400 + Math.floor(Math.random() * 500));
const profile = `${root}/build/film/.profile-${port}`;
const chrome = spawn(
  process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`,
    '--autoplay-policy=no-user-gesture-required',
    '--mute-audio',
    '--no-first-run',
    'about:blank',
  ],
  { stdio: 'ignore' },
);
const quit = () => {
  chrome.kill();
  try {
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  } catch {
    // Chrome was still writing to it; the folder is in build/, which git ignores.
  }
};
process.on('exit', quit);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let target;
for (let i = 0; i < 40 && !target; i++) {
  await sleep(250);
  try {
    target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page');
  } catch {
    // Chrome is still starting.
  }
}
if (!target) throw new Error('Chrome did not start');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(resolve => (ws.onopen = resolve));
let id = 0;
const waiting = new Map();
const errors = [];
ws.onmessage = event => {
  const message = JSON.parse(event.data);
  if (message.id && waiting.has(message.id)) {
    waiting.get(message.id)(message);
    waiting.delete(message.id);
  }
  if (message.method === 'Runtime.exceptionThrown')
    errors.push(message.params.exceptionDetails.exception?.description ?? 'exception');
  if (message.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(message.params.type))
    errors.push(
      message.params.args
        .map(arg => arg.value ?? arg.description)
        .join(' ')
        .slice(0, 300),
    );
};
const send = (method, params = {}) =>
  new Promise(resolve => {
    waiting.set(++id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });
const run = async code => {
  const message = await send('Runtime.evaluate', {
    expression: `(async()=>{${code}})()`,
    awaitPromise: true,
    returnByValue: true,
  });
  if (message.result.exceptionDetails)
    throw new Error(
      JSON.stringify(
        message.result.exceptionDetails.exception?.description ?? message.result.exceptionDetails,
      ),
    );
  return message.result.result.value;
};

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
if (args.reduced)
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
// The page's clock: timers, animation frames and the time itself wait for `step`.
await send('Page.addScriptToEvaluateOnNewDocument', {
  source: `(() => {
  const real = { setTimeout: window.setTimeout.bind(window), clearTimeout: window.clearTimeout.bind(window), raf: window.requestAnimationFrame.bind(window), caf: window.cancelAnimationFrame.bind(window), now: Date.now.bind(Date), perf: performance.now.bind(performance) };
  const F = window.__film = { on: false, t: 0, base: 0, perfBase: 0, timers: new Map(), rafs: new Map(), id: 1e9, log: [], real, durations: ${JSON.stringify(durations)} };
  window.setTimeout = (fn, ms = 0, ...args) => F.on ? (F.timers.set(++F.id, { at: F.t + Math.max(0, ms || 0), fn, args }), F.id) : real.setTimeout(fn, ms, ...args);
  window.clearTimeout = id => { if (!F.timers.delete(id)) real.clearTimeout(id); };
  window.requestAnimationFrame = fn => F.on ? (F.rafs.set(++F.id, fn), F.id) : real.raf(fn);
  window.cancelAnimationFrame = id => { if (!F.rafs.delete(id)) real.caf(id); };
  Date.now = () => F.on ? F.base + F.t : real.now();
  performance.now = () => F.on ? F.perfBase + F.t : real.perf();
  F.start = () => { F.base = real.now(); F.perfBase = real.perf(); F.t = 0; F.on = true; };
  const flush = () => new Promise(r => real.setTimeout(r, 0));
  F.step = async dt => {
    const target = F.t + dt;
    for (;;) {
      let next = null;
      for (const [id, timer] of F.timers) if (timer.at <= target && (!next || timer.at < next[1].at)) next = [id, timer];
      if (!next) break;
      F.timers.delete(next[0]); F.t = Math.max(F.t, next[1].at);
      try { if (typeof next[1].fn === 'function') next[1].fn(...next[1].args); } catch (e) { console.error(String(e)); }
      await flush();
    }
    F.t = target;
    await flush(); await flush();
    const rafs = [...F.rafs.values()]; F.rafs.clear();
    for (const fn of rafs) try { fn(F.perfBase + F.t); } catch (e) { console.error(String(e)); }
    for (const a of document.getAnimations()) { if (a.__t0 === undefined) { a.__t0 = F.t - (a.currentTime || 0); a.pause(); } a.currentTime = F.t - a.__t0; }
  };
  // Voices: no Web Audio and no copies in memory, so that each line asks for its own file.
  window.AudioContext = undefined; window.webkitAudioContext = undefined; URL.createObjectURL = undefined;
  const started = new WeakMap();
  Object.defineProperty(HTMLMediaElement.prototype, 'currentTime', { get() { return started.has(this) ? (F.t - started.get(this)) / 1000 : 0; }, set() {} });
  Object.defineProperty(HTMLMediaElement.prototype, 'paused', { get() { return !started.has(this); } });
  HTMLMediaElement.prototype.play = function () {
    const file = decodeURIComponent((this.src.split('/audio/')[1] || '').split('?')[0]);
    window.clearTimeout(this.__end);
    F.log.push({ t: Math.round(F.t), play: file });
    const seconds = F.durations[file];
    if (seconds) {
      started.set(this, F.t);
      this.__end = window.setTimeout(() => { started.delete(this); F.log.push({ t: Math.round(F.t), end: file }); this.onended && this.onended(new Event('ended')); }, seconds * 1000);
    }
    return Promise.resolve();
  };
  HTMLMediaElement.prototype.pause = function () { window.clearTimeout(this.__end); started.delete(this); };
})();`,
});
await send('Page.navigate', { url });
await sleep(2500);
await run(`window.findOn = text => {
  // "css:…" is a selector; a trailing "?" means: only if the thing is there.
  const optional = text.endsWith('?');
  if (optional) text = text.slice(0, -1);
  const words = t => new Set((t || '').toLowerCase().replace(/[^a-zà-ÿœ ]/g, ' ').split(/ +/).filter(w => w.length > 2));
  const best = (candidates, prompt) => {
    const asked = words(document.querySelector(prompt)?.innerText);
    const score = x => [...words((x.getAttribute('aria-label') || '') + ' ' + x.textContent)].filter(w => asked.has(w)).length;
    return [...document.querySelectorAll(candidates)].filter(x => !x.disabled).sort((a, b) => score(b) - score(a))[0];
  };
  const el = text.startsWith('css:')
    ? document.querySelector(text.slice(4))
    : text.startsWith('best:')
    ? best(...text.slice(5).split('|'))
    : [...document.querySelectorAll('button,[role=tab],[role=button],a')].find(x => ((x.getAttribute('aria-label') || '') + ' ' + x.textContent).includes(text));
  if (!el && !optional) throw new Error('nothing called ' + text + ' in: ' + document.body.innerText.slice(0, 300));
  return el;
};
window.clickOn = text => findOn(text)?.click();
window.middleOf = text => {
  const box = findOn(text)?.getBoundingClientRect();
  return box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : null;
};`);
if (mount) {
  await run(`
    window.React = (await import('/node_modules/.vite/deps/react.js')).default;
    const dom = await import('/node_modules/.vite/deps/react-dom_client.js');
    const createRoot = dom.createRoot ?? dom.default.createRoot;
    const Component = (await import(${JSON.stringify(args.module)}))[${JSON.stringify(args.export || 'default')}];
    if (!Component) throw new Error('no such export');
    // The same copy of the audio module as the component uses: after an edit the dev
    // server gives it another address.
    const loaded = performance.getEntriesByType('resource').map(entry => entry.name).filter(name => name.includes('/src/lib/audio.ts'));
    window.__audio = await import(loaded.at(-1) || '/src/lib/audio.ts');
    document.body.innerHTML = '<div id="film"></div>';
    const style = document.createElement('style');
    style.textContent = 'html,body{margin:0;background:${args.bg || '#fff9ed'};overflow:hidden}#film{width:${width}px;height:${height}px;display:grid;place-items:center}#film>svg{width:100%;height:100%;display:block}';
    document.head.append(style);
    const root = createRoot(document.getElementById('film'));
    const resolve = async value => {
      if (Array.isArray(value)) return Promise.all(value.map(resolve));
      if (value && typeof value === 'object') {
        if (value.$import) return value.name.split('.').reduce((at, key) => at[key], await import(value.$import));
        return Object.fromEntries(await Promise.all(Object.entries(value).map(async ([key, inner]) => [key, await resolve(inner)])));
      }
      return value;
    };
    window.__show = async props => root.render(React.createElement(Component, await resolve(props)));
  `);
  await run('__film.start();');
} else {
  for (const [index, label] of open.entries()) {
    if (index === open.length - 1) await run('__film.start();');
    await run(`clickOn(${JSON.stringify(label)});`);
    if (index < open.length - 1) await sleep(700);
  }
  if (!open.length) await run('__film.start();');
}

const log = [];
const dt = 1000 / fps;
const total = Math.round(seconds * fps);
let stepIndex = -1;
let drag = null;
// The pointer events of a drag go to the thing that was picked up, as they do when it
// has captured the pointer (which a mouse driven from here cannot be made to do).
const pointer = (type, source, { x, y }) =>
  run(`findOn(${JSON.stringify(source)})?.dispatchEvent(new PointerEvent(${JSON.stringify(type)}, {
    bubbles: true, cancelable: true, composed: true, pointerId: 1, pointerType: 'mouse', isPrimary: true,
    button: ${type === 'pointermove' ? -1 : 0}, buttons: ${type === 'pointerup' ? 0 : 1},
    clientX: ${x}, clientY: ${y},
  }));`);
let stepEnds = 0;
let last = '';
for (let frame = 0; frame < total; frame++) {
  if (mount && frame >= stepEnds && stepIndex + 1 < plan.length) {
    const step = plan[++stepIndex];
    stepEnds = frame + Math.round(step.seconds * fps);
    await run(`await __show(${JSON.stringify(step.props || {})});`);
    if (step.say) await run(`__audio.playAudio(${JSON.stringify(step.say)}, '');`);
    log.push(
      `${(frame / fps).toFixed(2)}s  frame ${frame}  step ${stepIndex + 1}${step.say ? ` says ${step.say}` : ''}`,
    );
  }
  for (const [at, what] of actions)
    if (Math.abs(frame - at * fps) < 0.5) {
      if (typeof what === 'string') {
        await run(`clickOn(${JSON.stringify(what)});`);
        log.push(`${(frame / fps).toFixed(2)}s  frame ${frame}  click ${what}`);
      } else if (what.eval) {
        const result = await run(what.eval);
        log.push(
          `${(frame / fps).toFixed(2)}s  frame ${frame}  eval${result === undefined ? '' : ` → ${result}`}`,
        );
      } else {
        // A drag with the mouse, from one thing to another, over some seconds.
        const from = await run(`return middleOf(${JSON.stringify(what.drag)});`);
        const to = await run(`return middleOf(${JSON.stringify(what.to)});`);
        if (from && to) {
          drag = {
            source: what.drag,
            from,
            to,
            start: frame,
            frames: Math.max(2, Math.round((what.seconds || 0.8) * fps)),
          };
          await pointer('pointerdown', drag.source, from);
          log.push(`${(frame / fps).toFixed(2)}s  frame ${frame}  drag ${what.drag} to ${what.to}`);
        }
      }
    }
  if (drag) {
    const k = Math.min(1, (frame - drag.start) / drag.frames);
    const ease = k * k * (3 - 2 * k);
    const at = {
      x: drag.from.x + (drag.to.x - drag.from.x) * ease,
      y: drag.from.y + (drag.to.y - drag.from.y) * ease,
    };
    await pointer('pointermove', drag.source, at);
    if (k === 1) {
      await pointer('pointerup', drag.source, at);
      drag = null;
    }
  }
  await run(`await __film.step(${dt});`);
  const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
  writeFileSync(`${out}${String(frame).padStart(5, '0')}.jpg`, Buffer.from(shot.result.data, 'base64'));
  if (!mount) {
    const text = await run(
      `const h = document.querySelector('h1'); return h ? h.innerText.replace(/\\n+/g, ' ') : '';`,
    );
    if (text !== last) {
      log.push(`${(frame / fps).toFixed(2)}s  frame ${frame}  « ${text} »`);
      last = text;
    }
  }
}
const voices = await run('return __film.log;');
writeFileSync(`${out}voice.json`, JSON.stringify(voices));
ws.close();
quit();

const crop = args.crop
  ? `crop=${args.crop.split(',').slice(2).join(':')}:${args.crop.split(',').slice(0, 2).join(':')},`
  : '';
const shown = Math.ceil(total / every);
const rows = Math.ceil(shown / columns);
const cell = Math.min(320, Math.floor(2560 / columns));
const sheet = spawnSync(
  'ffmpeg',
  [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-framerate',
    String(fps),
    '-i',
    `${out}%05d.jpg`,
    '-frames:v',
    '1',
    '-update',
    '1',
    '-vf',
    `select='not(mod(n\\,${every}))',${crop}scale=${cell}:-1,tile=${columns}x${rows}`,
    '-vsync',
    '0',
    `${root}/build/film/${name}-sheet.jpg`,
  ],
  { encoding: 'utf8' },
);
console.log(log.join('\n'));
for (const voice of voices)
  console.log(
    `${(voice.t / 1000).toFixed(2)}s  ${voice.play ? 'voice starts' : 'voice ends  '} ${voice.play || voice.end}`,
  );
console.log(`${total} frames at ${fps} a second in build/film/${name}/`);
console.log(
  sheet.status === 0
    ? `sheet: build/film/${name}-sheet.jpg (a frame in ${every}, ${columns} a row, ${(every / fps).toFixed(2)} s apart)`
    : `no sheet: ${sheet.stderr || sheet.error}`,
);
console.log(
  errors.length
    ? `PAGE ERRORS (${errors.length}):\n${[...new Set(errors)].slice(0, 10).join('\n')}`
    : 'no page error',
);
