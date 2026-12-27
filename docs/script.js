const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lang = 'en';

/* ---------- night drive: light trails and city bokeh ---------- */
function night() {
  const canvas = $('#night');
  const gl = canvas.getContext('webgl', { antialias: false });
  if (!gl) return null; // the CSS gradient stays
  const shader = (type, source) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `
    precision highp float;
    uniform vec2 r; uniform float t;
    float h(float n){return fract(sin(n*127.1)*43758.5453);}
    void main(){
      vec2 p=(gl_FragCoord.xy-vec2(.5*r.x,.62*r.y))/r.y;   // vanishing point behind the title
      vec3 col=vec3(.027,.035,.051);
      col+=vec3(.16,.08,.03)*exp(-abs(p.y)*7.)*exp(-abs(p.x)*1.1);   // city glow on the horizon
      // long-exposure trails on the road
      if(p.y<0.){
        float d=-p.y+.012, lane=p.x/d;
        for(int i=0;i<12;i++){
          float k=float(i), left=step(k,5.5);
          float x=(left>0.5?-1.:1.)*(.25+mod(k,6.)*.34+h(k)*.12);
          float dir=left>0.5?1.:-1.;
          float z=.16/d;
          float run=fract(z*.23+dir*t*(.16+h(k+3.)*.14)+h(k+7.));
          float tail=pow(run,3.)*step(run,.995);
          float line=exp(-abs(lane-x)*(30.+d*40.));
          float halo=exp(-abs(lane-x)*6.)*.16;
          vec3 c=left>0.5?vec3(1.,.74,.32):vec3(1.,.22,.16);
          col+=c*(line+halo)*tail*smoothstep(0.,.09,d)*1.25;
        }
      }
      // soft out-of-focus lamps above the horizon
      for(int i=0;i<26;i++){
        float k=float(i);
        vec2 c=vec2((h(k+11.)-.5)*r.x/r.y, .02+pow(h(k+23.),2.)*.34);
        c.x=mod(c.x+t*.006*(h(k)-.5)+.5*r.x/r.y, r.x/r.y)-.5*r.x/r.y;
        float size=.006+h(k+5.)*.022;
        float disc=smoothstep(size,size*.55,length(p-c));
        float tw=.7+.3*sin(t*(.4+h(k+2.))+k);
        vec3 tint=mix(vec3(1.,.66,.28),vec3(.45,.75,1.),step(.72,h(k+31.)));
        col+=tint*disc*tw*(.10+h(k+9.)*.14)+tint*.0011/(length(p-c)+.02)*tw*.25;
      }
      gl_FragColor=vec4(col,1.);
    }`));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const res = gl.getUniformLocation(program, 'r');
  const time = gl.getUniformLocation(program, 't');
  return (seconds) => {
    const scale = Math.min(devicePixelRatio || 1, 1.25);
    const w = Math.round(canvas.clientWidth * scale), ht = Math.round(canvas.clientHeight * scale);
    if (canvas.width !== w || canvas.height !== ht) { canvas.width = w; canvas.height = ht; gl.viewport(0, 0, w, ht); }
    gl.uniform2f(res, w, ht);
    gl.uniform1f(time, seconds);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

/* ---------- the monitor: the skill fixes one line after the other ---------- */
const issues = [
  { name: ['Marker loop, wake-ups', 'Boucle du marqueur, réveils'], from: 60, to: 2, old: 'Citizen.Wait(0)', new: 'Citizen.Wait(sleep) -- 500 when far' },
  { name: ['Position reads for distances', 'Lectures de position'], from: 180, to: 2, old: 'GetDistanceBetweenCoords(c.x, c.y, c.z, …)', new: 'local dist = #(coords - pos)' },
  { name: ['Position sent to server', 'Position envoyée au serveur'], from: 60, to: 2, old: "Wait(0) TriggerServerEvent('garage:position', …)", new: "if moved then TriggerServerEvent('garage:position', …) end Wait(500)" },
  { name: ['SQL queries, 64 players', 'Requêtes SQL, 64 joueurs'], from: 64, to: 0.2, old: 'SELECT * FROM owned_vehicles WHERE owner = ?', new: 'SELECT owner, COUNT(*) … GROUP BY owner -- every 5 s' },
  { name: ['NUI messages', 'Messages NUI'], from: 60, to: 0, old: "SendNUIMessage({ action = 'cash', … }) -- every frame", new: 'sendCash() -- only when it changes' },
];
let done = 0, active = -1, held = 0;
const rows = issues.map((issue, i) => {
  const row = document.createElement('button');
  row.type = 'button'; row.className = 'row';
  row.innerHTML = '<span></span><b><em></em><small>/ s</small></b>';
  row.querySelector('em').style.fontStyle = 'normal';
  row.onclick = () => { held = performance.now() + 7000; fix(i); };
  $('#rows').append(row);
  return row;
});

function labels() {
  rows.forEach((row, i) => { row.querySelector('span').textContent = issues[i].name[lang === 'fr' ? 1 : 0]; });
  const n = rows.filter((r) => r.classList.contains('done')).length;
  $('#state').textContent = lang === 'fr' ? `${n}/5 corrigés` : `${n}/5 fixed`;
}
function count(el, from, to) {
  const start = performance.now();
  if (still) { el.textContent = to; return; }
  (function tick(now) {
    const p = Math.min(1, Math.max(0, (now - start) / 800)), v = from + (to - from) * (1 - (1 - p) ** 4);
    el.textContent = p === 1 ? to : Math.round(v);
    if (p < 1) requestAnimationFrame(tick);
  })(start);
}
function show(i) {
  // new elements restart the entrance animation
  for (const id of ['old', 'new']) {
    const el = $('#' + id).cloneNode();
    el.textContent = issues[i][id];
    $('#' + id).replaceWith(el);
  }
}
function fix(i) {
  rows.forEach((r, k) => r.classList.toggle('active', k === i));
  show(i);
  if (!rows[i].classList.contains('done')) count(rows[i].querySelector('em'), issues[i].from, issues[i].to);
  rows[i].classList.add('done');
  active = i;
  labels();
}
function reset() {
  rows.forEach((r, i) => { r.classList.remove('done', 'active'); r.querySelector('em').textContent = issues[i].from; });
  active = -1; show(0); labels();
}
function advance() {
  if (performance.now() < held || document.hidden) return;
  if (active === issues.length - 1) reset(); else fix(active + 1);
}
reset();
if (still) { rows.forEach((_, i) => fix(i)); } else { setInterval(advance, 1900); }

/* ---------- text, marquee, spotlight, tilt ---------- */
function headline() {
  const h1 = $('h1');
  h1.replaceChildren(...h1.textContent.split(' ').flatMap((word, i) => {
    const el = document.createElement('i');
    el.textContent = word;
    el.style.animationDelay = i * 70 + 'ms';
    return [el, ' '];
  }));
}
const names = [['ESX', 'ESX'], ['QBCore', 'QBCore'], ['Qbox', 'Qbox'], ['ox_core', 'ox_core'], ['ox_lib', 'ox_lib'], ['standalone', 'standalone'], ['your own framework', 'ton framework maison']];
function marquee() {
  // Repeated so the loop has no seam on wide screens.
  $('#marquee').replaceChildren(...[...names, ...names, ...names, ...names].map((pair) => {
    const span = document.createElement('span');
    span.textContent = pair[lang === 'fr' ? 1 : 0];
    return span;
  }));
}

$$('.card').forEach((card) => card.addEventListener('pointermove', (e) => {
  const box = card.getBoundingClientRect();
  card.style.setProperty('--x', e.clientX - box.left + 'px');
  card.style.setProperty('--y', e.clientY - box.top + 'px');
}));
const monitor = $('#monitor');
if (!still && matchMedia('(pointer: fine)').matches) {
  $('.tilt').addEventListener('pointermove', (e) => {
    const b = e.currentTarget.getBoundingClientRect();
    monitor.style.setProperty('--ry', ((e.clientX - b.left) / b.width - 0.5) * 7 + 'deg');
    monitor.style.setProperty('--rx', (0.5 - (e.clientY - b.top) / b.height) * 6 + 'deg');
  });
  $('.tilt').addEventListener('pointerleave', () => { monitor.style.removeProperty('--rx'); monitor.style.removeProperty('--ry'); });
}

$('.lang').addEventListener('click', (e) => {
  lang = lang === 'en' ? 'fr' : 'en';
  document.documentElement.lang = lang;
  $$('[data-fr]').forEach((el) => {
    el.dataset.en ??= el.textContent.trim().replace(/\s+/g, ' ');
    el.textContent = el.dataset[lang];
  });
  e.target.textContent = lang === 'en' ? 'FR' : 'EN';
  headline(); marquee(); labels();
});
$$('.cmd button').forEach((b) => b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(b.previousElementSibling.textContent); b.textContent = lang === 'fr' ? 'Copié' : 'Copied'; }
  catch { getSelection().selectAllChildren(b.previousElementSibling); }
  setTimeout(() => { b.textContent = lang === 'fr' ? 'Copier' : 'Copy'; }, 1600);
}));

$('h1').dataset.en = $('h1').textContent;
headline();
marquee();

const paint = night();
if (still) { paint?.(8); addEventListener('resize', () => paint?.(8)); }
else {
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe($('.hero'));
  requestAnimationFrame(function frame(now) {
    if (visible) paint?.(now / 1000);
    requestAnimationFrame(frame);
  });
}
