// What moves in front of the city: river, birds and the people on the quay, by the hour and the weather. It runs in the
// card (JsCanvas) and gets the sky_ values from it. A frame starts empty and see-through: no clearRect
// here, it would also wipe out the city below.
const canvas = document.getElementById('c'), ctx = canvas.getContext('2d');
const W = 976, H = 596, WALK = 573, ROAD = 591, TAU = Math.PI * 2;
const host = (name, other) => { const v = typeof data !== 'undefined' && data ? Number(data[name]) : NaN; return isFinite(v) ? v : other };
const clamp = v => Math.max(0, Math.min(1, v)), hash = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) };

// --- colours: by night everything turns towards the blue of the river ---
const GRAB = '#00B14F', BE = '#FFC61A', XANH = '#12C2C4', SHOPEE = '#EE4D2D'; // they stay brighter by night: the colour is all that tells the companies apart
let light = 1, tones = {};
function tone(hex) {
  if (!tones[hex]) {
    const k = ([GRAB, BE, XANH, SHOPEE].includes(hex) ? .2 : .48) * (1 - light), n = [16, 20, 46], c = [1, 3, 5].map((p, i) => Math.round(parseInt(hex.substr(p, 2), 16) * (1 - k) + n[i] * k));
    tones[hex] = 'rgb(' + c.join() + ')';
  }
  return tones[hex];
}
function line(color, width, ...p) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.stroke() }
function shape(color, ...p) { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); ctx.fill() }
function dot(color, x, y, r) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill() }
function at(x, y, scale, dir, draw) { ctx.save(); ctx.translate(x, y); ctx.scale(scale * dir, scale); draw(); ctx.restore() }

// --- people, drawn facing right with the feet at 0,0 ---
const SKIN = '#D9A07A', HAIR = '#2A2028', STRAW = '#E9D3A0';
function head(x, y, hat) {
  dot(tone(SKIN), x, y, 4.7);
  if (hat === 'nonla') return shape(tone(STRAW), x - 11, y - .5, x, y - 9.5, x + 11, y - .5);
  ctx.fillStyle = tone(hat && hat[0] === '#' ? hat : HAIR); ctx.beginPath(); ctx.arc(x - .4, y - .8, 5.3, Math.PI * .95, TAU * .99); ctx.fill();
  if (hat === 'long') line(tone(HAIR), 4, x - 3.6, y, x - 4.4, y + 9);
}
function umbrella(x, y, color) {
  line(tone('#555A66'), 1.4, x, y, x, y - 21);
  ctx.fillStyle = tone(color); ctx.beginPath(); ctx.moveTo(x - 17, y - 17); ctx.quadraticCurveTo(x - 13, y - 29, x, y - 30); ctx.quadraticCurveTo(x + 13, y - 29, x + 17, y - 17); ctx.quadraticCurveTo(x, y - 21, x - 17, y - 17); ctx.fill();
}
/** [o]: top, legs, hat, umbrella, dress (ao dai), pole (street vendor), balloon, bag, basket (from the market), lean, still. */
function person(o, step) {
  const swing = o.still ? 0 : o.lean ? .85 : .5, lean = o.lean || 0, hop = o.still ? 0 : Math.abs(Math.sin(step)) * -1.3;
  ctx.translate(0, hop);
  const limb = (x, y, a, b, l1, l2, color, w) => { const kx = x + Math.sin(a) * l1, ky = y + Math.cos(a) * l1; line(color, w, x, y, kx, ky, kx + Math.sin(b) * l2, ky + Math.cos(b) * l2) };
  const leg = s => { const a = Math.sin(step + s) * swing; limb(0, -21, a, a - Math.max(0, Math.cos(step + s)) * swing * 1.5, 10.5, 10.5, tone(o.legs || '#39425C'), 4.2) };
  const arm = s => { const a = Math.sin(step + s) * -swing; limb(lean * 6, -34, a, a + .35, 7, 7, tone(o.top), 3.2) };
  if (!o.umbrella && !o.pole) arm(0);
  leg(Math.PI); leg(0);
  if (o.dress) { const f = Math.sin(step) * 3; shape(tone(o.top), -4, -35, 4, -35, 4.5, -22, 7 + f, -7, -7 + f, -7, -4.5, -22) }
  else line(tone(o.top), 9, 0, -23, lean * 7, -33);
  if (o.bag) line(tone(o.bag), 6, -5, -30, -5.5, -25);
  if (o.basket) { for (const f of [2, 5, 8]) line(tone('#6FB04A'), 2.2, f, -17, f + 1.5, -21); shape(tone(o.basket), 0, -18, 10, -18, 9, -9, 1, -9) }
  head(1 + lean * 10, -42, o.hat);
  if (o.umbrella) { limb(lean * 6, -34, 1.1, 2.4, 6, 6, tone(o.top), 3.2); umbrella(9 + lean * 5, -34, o.umbrella) }
  else if (o.pole) {
    const b = Math.sin(step * 2) * 1.2; line(tone('#8A6238'), 2, -25, -34 + b, 0, -38, 25, -34 + b);
    for (const s of [-24, 24]) { line(tone('#8A6238'), .8, s, -34 + b, s - 6, -15 + b); line(tone('#8A6238'), .8, s, -34 + b, s + 6, -15 + b); shape(tone('#B98A4E'), s - 8, -15 + b, s + 8, -15 + b, s + 6, -8 + b, s - 6, -8 + b); for (const f of [-4, 0, 4]) dot(tone(s < 0 ? '#F2A33A' : '#6FB04A'), s + f, -16 + b, 2.8) }
    limb(0, -34, .9, 2.6, 6, 6, tone(o.top), 3.2);
  } else arm(Math.PI);
  if (o.balloon) { const s = Math.sin(step * .5) * 2; line(tone('#C9CEDA'), .7, 7, -26, 8 - s, -54); dot(tone(o.balloon), 8 - s, -61, 7.5) }
}
/** The low plastic stool of every pavement here, red or blue. */
const PLASTIC = ['#E0352B', '#1F6FD6'];
function stool(color) { shape(tone(color), -6, -10, 6, -10, 8, 0, 4.6, 0, 3.4, -5, -3.4, -5, -4.6, 0, -8, 0); line('rgba(255,255,255,.4)', 1.1, -5, -9.2, 5, -9.2); line('rgba(0,0,0,.2)', 1, -4, -6.8, 4, -6.8) }
function seated(top, hat, t, color) {
  stool(color);
  line(tone('#39425C'), 4.2, 0, -11, 9, -11, 9.5, -1); line(tone(top), 9, 0, -12, 0, -21); head(1, -30, hat);
  const sip = Math.max(0, Math.sin(t * .8)) * 6; line(tone(top), 3, 1, -21, 7, -17, 10, -17 - sip);
}
function wheel(x, r, turn) { ctx.strokeStyle = tone('#23262F'); ctx.lineWidth = r > 8 ? 1.6 : 3; ctx.beginPath(); ctx.arc(x, -r, r, 0, TAU); ctx.stroke(); const a = Math.cos(turn) * r * .8, b = Math.sin(turn) * r * .8; line(tone('#8C93A3'), 1, x - a, -r - b, x + a, -r + b) }
function beam(front, back) { if (light > .55) return; const g = ctx.createLinearGradient(front, 0, front + 72, 0); g.addColorStop(0, 'rgba(255,236,180,.5)'); g.addColorStop(1, 'rgba(255,236,180,0)'); shape(g, front, -20, front + 72, -26, front + 72, 0); dot('#FFF4D0', front, -20, 2.4); dot('#FF4B3E', back, -17, 1.9) }
/** A red glow at the back of whoever brakes. */
function brake(x, y) { dot('rgba(255,50,35,.28)', x, y, 8); dot('#FF3B2A', x, y, 2.8) }
/** [o]: paint, top, helmet, bag, mask, market (shopping in front), second (rider behind, may be a [kid]), coat (rain cape, worn when [wet]), box (delivery), parcels (bags and cartons). */
function motorbike(o, t, wet, held) {
  wheel(-15, 7.5, t * 14); wheel(16, 7.5, t * 14);
  shape(tone(o.paint), -23, -17, -4, -19, 2, -10, 9, -10, 12, -25, 17, -24, 16, -8, -12, -7); line(tone('#23262F'), 4, -20, -19, -3, -20); line(tone('#23262F'), 2, 13, -25, 10, -29);
  const riders = o.second ? [[-13, o.second], [-3, o]] : [[-5, o]];
  for (const [x, r] of riders) {
    const k = r.kid ? .72 : 1, y = v => (v + 21) * k - 21 - (r.kid ? 2 : 0);
    line(tone('#39425C'), 4.4, x, -21, ...(held && r === o ? [x + 5, -11, x + 3, -1] : [x + 9, -18, x + 8, -8])); line(tone(r.top), 9 * k, x, y(-23), x + 2, y(-33));
    if (r.bag) line(tone(r.bag), 6 * k, x - 5, y(-32), x - 6, y(-26));
    if (!wet) line(tone(r.top), 3.2, x + 2, y(-33), x + 8, y(-27), r === o ? 11 : x + 11, r === o ? -29 : y(-28));
    dot(tone(SKIN), x + 4.5, y(-41), 4.5 * k); ctx.fillStyle = tone(r.helmet); ctx.beginPath(); ctx.arc(x + 3.8, y(-42), 5.8 * k, Math.PI * .85, TAU * 1.02); ctx.fill();
    if (r.mask) line(tone(r.mask), 3.6 * k, x + 6, y(-39), x + 8, y(-39.4));
  }
  if (wet) { const f = Math.sin(t * 13) * 2.2, g = Math.cos(t * 11) * 2; shape(tone(o.coat), -4, -37, 2, -37, 17, -27, 18, -13, 3, -16, -8, -11 + g, -30, -14 + f, -29, -20 + g, -12, -29) }
  if (o.market) { for (const f of [5, 8, 11]) line(tone('#6FB04A'), 2.4, f, -21, f + 2, -26); shape(tone('#D8453B'), 2, -22, 13, -22, 12, -11, 3, -11) }
  if (o.box) { ctx.fillStyle = tone(o.box); ctx.fillRect(-31, -40, 19, 19); ctx.fillStyle = tone('#FFFFFF'); ctx.fillRect(-27, -33, 11, 4); line('rgba(0,0,0,.22)', 1.2, -30, -37, -13, -37) }
  if (o.parcels) {
    [[-30, -33, 18, 12], [-28, -43, 13, 10], [-25, -50, 9, 7]].forEach(([x, y, w, h], i) => { ctx.fillStyle = tone(i % 2 ? '#D9B07A' : '#C4935A'); ctx.fillRect(x, y, w, h); ctx.fillStyle = tone('#F0DDB8'); ctx.fillRect(x + w / 2 - 1, y, 2, h) });
    shape(tone(o.parcels), -33, -22, -9, -22, -11, -7, -31, -7); line(tone('#FFFFFF'), 2, -27, -15, -16, -15);
  }
  beam(20, -23); if (held) brake(-23, -17);
}
/** An electric taxi of Xanh SM. */
function cab(t, held) {
  const paint = tone(XANH), dark = tone('#1E2733'), white = tone('#F4F7F6');
  shape('rgba(0,0,0,.22)', -50, -3, 50, -3, 46, 2, -46, 2);
  shape(paint, -47, -24, -39, -38, -33, -41, 6, -41, 12, -39, 27, -26);
  shape(tone('#A9C4CF'), -41, -26, -35, -37, -13, -37, -13, -26); shape(tone('#A9C4CF'), -9, -26, -9, -37, 6, -37, 20, -26);
  for (const [x, top] of [[4, XANH], [-26, '#F4F2EA']]) { line(tone(top), 6, x, -25, x, -27); dot(tone(SKIN), x + 1, -31.5, 3.4); ctx.fillStyle = tone(HAIR); ctx.beginPath(); ctx.arc(x + .6, -32.2, 3.7, Math.PI * .95, TAU * .99); ctx.fill() }
  shape(paint, -49, -22, -46, -26, 27, -26, 42, -22, 48, -17, 49, -7, 46, -5, -47, -5, -50, -9);
  shape(white, -48, -14, -8, -12, 30, -18, 30, -15, -8, -9, -48, -11); line(dark, 2, -46, -5.5, 46, -5.5);
  line('rgba(0,0,0,.25)', .9, -11, -25, -11, -7); line('rgba(0,0,0,.25)', .9, 17, -25, 16, -7); line(white, 1.4, -20, -21, -16, -21); line(white, 1.4, 7, -21, 11, -21);
  shape(paint, 18, -26, 23, -30, 25, -26); shape(white, 42, -21, 47, -17, 41, -18); shape(tone('#D8453B'), -49, -22, -46, -23, -46, -17, -49.5, -17);
  shape(light < .6 ? '#FFF0B8' : white, -19, -41, -17, -46, -5, -46, -3, -41);
  for (const x of [-30, 30]) { dot(dark, x, -8, 8.6); dot(tone('#C3CBD3'), x, -8, 5); const a = Math.cos(t * 14) * 4.4, b = Math.sin(t * 14) * 4.4; line(dark, 1.3, x - a, -8 - b, x + a, -8 + b); line(dark, 1.3, x + b, -8 - a, x - b, -8 + a) }
  beam(47, -49); if (held) brake(-49, -19);
}
function bicycle(o, t) {
  wheel(-13, 9, t * 6); wheel(14, 9, t * 6); line(tone('#4C8C7A'), 1.8, -13, -9, -6, -21, 9, -22, 1, -8, -13, -9); line(tone('#4C8C7A'), 1.8, 14, -9, 9, -26, 13, -27);
  const a = t * 6; line(tone(o.legs), 3.8, -6, -25, 2, -18 + Math.sin(a) * 3, 1 + Math.cos(a) * 3, -7 + Math.sin(a) * 3); line(tone(o.top), 8.4, -5, -27, -1, -37); line(tone(o.top), 3, -1, -36, 6, -30, 11, -28); head(2, -45, o.hat);
}
/** The stall, with its cook and up to four guests; [kind] coffee, bread or cane (its juice). */
function stall(kind, wet, guests, t) {
  const [name, cloth, goods] = { coffee: ['CÀ PHÊ', '#C8503E', '#6B4226'], bread: ['BÁNH MÌ', '#E0A33C', '#D99A4E'], cane: ['NƯỚC MÍA', '#2F9E5B', '#9CCB4A'] }[kind], roof = wet ? '#3F78B8' : cloth, lamp = light < .6; warmth(74);
  at(-9, 0, .95, 1, () => person({ top: '#6C8FB5', hat: 'nonla', still: true, legs: '#2E3448' }, Math.sin(t * 2) * .5));
  ctx.fillStyle = tone('#8FA6B8'); ctx.fillRect(-2, -19, 36, 15); ctx.fillStyle = lamp ? 'rgba(255,226,160,.85)' : tone('#DCEAF0'); ctx.fillRect(1, -30, 24, 11); ctx.fillStyle = tone('#C0463A'); ctx.fillRect(-2, -20, 36, 2.4); wheel(5, 5, 0); wheel(27, 5, 0);
  for (let i = 0; i < 4; i++) dot(tone(goods), 5 + i * 5.5, -22, 2.1); sign(name, tone('#1E2733'), 16, -10.5, kind === 'cane' ? 6.4 : 7.4);
  line(tone('#6B7080'), 1.8, 13, -19, 13, -50); shape(tone(roof), -20, -43, -12, -52, 38, -52, 46, -43); for (let i = 0; i < 6; i++) dot(tone(i % 2 ? '#F1E7D6' : roof), -14.5 + i * 11, -43, 5.2);
  if (kind === 'bread') steam(29, -20, t, 4, .3);
  tables(66, guests, kind === 'coffee', t);
}
/** Plastic tables on the pavement with a guest on each side, as many as there are [guests]; an empty stool waits for the next. */
function tables(from, guests, coffee, t) {
  for (let i = 0; i < guests; i += 2) {
    const x = from + i * 28, color = tone(PLASTIC[i / 2 % 2]); ctx.fillStyle = color; ctx.fillRect(x, -14, 20, 2.8); line(color, 2.2, x + 3, -12, x + 2, 0); line(color, 2.2, x + 17, -12, x + 18, 0);
    if (coffee) { ctx.fillStyle = tone('#7A4A2A'); ctx.fillRect(x + 5, -18.5, 3.4, 4.5); ctx.fillRect(x + 12, -18.5, 3.4, 4.5) }
    else for (const b of [5.5, 14.5]) { shape(tone('#F7F3EA'), x + b - 4, -17.5, x + b + 4, -17.5, x + b + 2.4, -14, x + b - 2.4, -14); steam(x + b, -19, t + b, 2, .22) }
    const [a, b] = [['#E8E4DA', '#5E9C76'], ['#F2C14E', '#7A5C8E'], ['#A9C6E8', '#E05A6A']][i / 2 % 3];
    at(x - 10, 0, 1, 1, () => seated(a, i % 4 ? 'long' : '', t + i, PLASTIC[(i / 2 + 1) % 2])); at(x + 31, 0, 1, -1, () => guests > i + 1 ? seated(b, i % 4 ? '' : 'long', t + i + 2, PLASTIC[(i / 2 + 1) % 2]) : stool(PLASTIC[(i / 2 + 1) % 2]));
  }
}
function steam(x, y, t, n, alpha) { for (let i = 0; i < n; i++) { const p = (t * .45 + i / n) % 1; dot('rgba(255,255,255,' + (alpha * (1 - p)).toFixed(3) + ')', x + Math.sin(p * 5 + i) * 3, y - p * 24, 2 + p * 4.5) } }
function sign(text, color, x, y, size) { ctx.font = '700 ' + size + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = color; ctx.fillText(text, x, y) }
function warmth(r) { if (light >= .6) return; const g = ctx.createRadialGradient(0, -34, 0, 0, -34, r); g.addColorStop(0, 'rgba(255,205,120,.45)'); g.addColorStop(1, 'rgba(255,205,120,0)'); ctx.fillStyle = g; ctx.fillRect(-r, -34 - r, 2 * r, r + 36) }
/** Hu tieu go: a steel cart with a glass case of noodles, a big pot of broth, and its guests on plastic stools. */
function noodles(wet, guests, t) {
  const lamp = light < .6, steel = tone('#C4CED6'); warmth(88);
  at(-12, 0, .95, 1, () => { person({ top: '#B5483E', hat: 'nonla', still: true, legs: '#2E3448' }, 0); const a = Math.sin(t * 2.2) * 3; line(tone(SKIN), 3, 1, -33, 10, -28 + a); line(tone('#8C93A3'), 1.6, 10, -28 + a, 17, -24 + a) });
  ctx.fillStyle = steel; ctx.fillRect(-2, -21, 60, 17); ctx.fillStyle = tone('#C5281F'); ctx.fillRect(0, -18, 56, 11.5); sign('HỦ TIẾU GÕ', lamp ? '#FFE58A' : tone('#FFE04A'), 28, -12, 8.4);
  ctx.fillStyle = lamp ? 'rgba(255,232,170,.9)' : tone('#DCEAF0'); ctx.fillRect(0, -40, 28, 19); for (let i = 0; i < 5; i++) line(tone('#F0D27A'), 1.8, 4 + i * 3.2, -38, 4 + i * 3.2 + Math.sin(i) * 1.5, -29); line(tone('#A8412F'), 3, 21, -37, 21, -31); line(tone('#A8412F'), 3, 25, -37, 25, -32);
  for (let i = 0; i < 4; i++) dot(tone(['#6FB04A', '#E8E4DA', '#E05A3C', '#6FB04A'][i]), 4 + i * 6.5, -24, 2.7);
  ctx.strokeStyle = tone('#8C93A3'); ctx.lineWidth = 1.2; ctx.strokeRect(0, -40, 28, 19);
  ctx.fillStyle = tone('#9AA5AF'); ctx.fillRect(34, -35, 20, 14); line(tone('#E6ECF0'), 2.2, 33, -35, 55, -35); steam(44, -38, t, 6, .42);
  line(tone('#6B7080'), 1.8, 30, -21, 30, -54); const roof = wet ? '#2F6DB8' : '#D8453B';
  shape(tone(roof), -12, -47, -4, -57, 62, -57, 70, -47); for (let i = 0; i < 8; i++) dot(tone(i % 2 ? '#F4EFE2' : roof), -6.5 + i * 10.4, -47, 5);
  if (lamp) { dot('rgba(255,236,170,.35)', 30, -43, 9); dot('#FFF6D8', 30, -43, 3) }
  wheel(8, 5.5, 0); wheel(47, 5.5, 0); tables(88, guests, false, t);
}
/** Ca bo vien chien: a cart of steel and glass with red letters on top, a pan of hot oil on the left and on the right
 *  three shelves of sticks in all colours; pupils stand around it. */
function skewers(wet, fans, t) {
  const lamp = light < .6, steel = tone('#B4BEC6'), dark = tone('#7E8892'); warmth(88);
  const stick = (x, y, a, n) => { const dx = Math.sin(a), dy = -Math.cos(a); line(tone('#D9B97A'), 1, x, y, x + dx * 15, y + dy * 15); for (let i = 0; i < n; i++) dot(tone(['#E0913A', '#C9682B', '#F0B45A'][i % 3]), x + dx * (6 + i * 4), y + dy * (6 + i * 4), 2.3) };
  at(13, -1, .95, 1, () => { person({ top: '#1FA39A', hat: '#E0352B', still: true, legs: '#39425C' }, 0); const a = Math.sin(t * 3) * 2; line(tone(SKIN), 3, 1, -33, 4, -28 + a) });
  // the glass case, shelf by shelf: [colour, from, to]
  ctx.fillStyle = lamp ? 'rgba(255,240,200,.95)' : tone('#E3EEF2'); ctx.fillRect(26, -46, 40, 39); ctx.lineCap = 'round';
  [[-42, [['#F0894A', 29, 34], ['#3FAE3A', 38, 41], ['#D9627A', 45, 48], ['#F0DFA6', 52, 55], ['#C4552A', 59, 63]]], [-30, [['#EADFC4', 29, 43], ['#F08A2C', 47, 50], ['#C9A877', 54, 63]]], [-18, [['#5DAE45', 29, 35], ['#F6F1EA', 39, 43], ['#DE7F92', 47, 49], ['#DE8E1E', 53, 63]]]]
    .forEach(([y, goods]) => { ctx.setLineDash([.1, 3.6]); for (const [color, a, b] of goods) { line(tone(color), 3.5, a, y, b + 1, y); line(tone(color), 3.5, a + 1, y + 3.4, b + 1, y + 3.4) } ctx.setLineDash([]); line(dark, 1.3, 26, y + 6, 66, y + 6) });
  ctx.fillStyle = tone('#35B34A'); ctx.beginPath(); ctx.ellipse(45, -8.6, 9, 1.8, 0, 0, TAU); ctx.fill(); line('rgba(255,255,255,.5)', 1.6, 57, -44, 49, -12);
  // the pan on its steel box, ladle and scissors
  ctx.fillStyle = steel; ctx.fillRect(1, -23, 25, 17); line('rgba(255,255,255,.45)', 2.4, 5, -9, 17, -20); line(dark, 1, 23, -19, 23, -10); ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(13, -24, 11.5, 2.8, 0, 0, TAU); ctx.fill(); ctx.fillStyle = tone('#E8A93A'); ctx.beginPath(); ctx.ellipse(13, -24.4, 9.6, 1.8, 0, 0, TAU); ctx.fill();
  for (let i = 0; i < 5; i++) dot(tone(i % 2 ? '#C9682B' : '#F0B45A'), 6 + i * 3.6, -25 + Math.sin(t * 9 + i * 2) * .8, 1.9); steam(13, -28, t, 5, .34);
  line(dark, 1.2, 4, -48, 4, -36); dot(steel, 4, -34, 2.6); line(tone('#F0672C'), 1.8, 21, -45, 21, -42); line(dark, 1.4, 21, -41, 21, -35);
  // frame, roof and the letters
  for (const x of [1, 26, 66]) line(steel, 2, x, -57, x, -5); ctx.fillStyle = steel; ctx.fillRect(-1, -8, 69, 4); ctx.fillStyle = lamp ? 'rgba(255,250,232,.92)' : 'rgba(244,248,250,.86)'; ctx.fillRect(0, -57, 67, 11); sign('CÁ BÒ VIÊN CHIÊN', '#E3201B', 33.5, -51.2, 7.3);
  shape(wet ? tone('#2F6DB8') : steel, -6, -57, -3, -62, 70, -62, 73, -57); line(lamp ? '#FFF6D8' : 'rgba(255,255,255,.7)', 1.5, -3, -58, 70, -58);
  wheel(11, 5, 0); wheel(56, 5, 0);
  for (let i = 0; i < fans; i++) {
    const x = [84, -16, 100, -31, 116][i], pupil = clock < 18.5 && i < 4;
    at(x, 0, pupil ? .72 : .9, x > 0 ? -1 : 1, () => {
      person(pupil ? { top: '#F7F6F2', legs: '#2F4A8A', hat: i % 2 ? 'long' : '', bag: i % 2 ? '#E05A6A' : '#3E6FB0', still: true } : { top: TOPS[(i * 3 + 2) % TOPS.length], hat: i % 2 ? 'long' : '', still: true }, 0);
      if (pupil) dot(tone('#E03A32'), 2, -34, 2.6); const bite = Math.max(0, Math.sin(t * .9 + i * 2)) * 5; line(tone(SKIN), 3, 1, -33, 9, -32 - bite); stick(9, -32 - bite, .3, 3);
    });
  }
}
/** The one who walks ahead of the noodle cart and knocks two sticks of bamboo together, so that all know it is there. */
// The bunches on the flower bike, from the back to the front: [x, y, size, colour, lighter colour, 1 roses or 2 sunflowers].
const BUNCHES = [[-4, -66, 8, '#6FA886', '#A9D3B4'], [10, -65, 8, '#1F6E9C', '#4F9CC6'], [20, -59, 6, '#A9B3A2', '#DDE2D2'], [27, -42, 7, '#4A45A0', '#7F7AD0'], [-14, -36, 8, '#4A45A0', '#7F7AD0'], [-13, -51, 7, '#EBC6BE', '#FFF0EA', 1],
  [-3, -58, 8, '#B5623F', '#E0906A'], [10, -57, 6, '#23A0A0', '#6FD0CC'], [17, -55, 6, '#F2AE1C', '#6B3F1A', 2], [12, -51, 7, '#3E55A8', '#7488D6'], [23, -49, 6, '#F2AE1C', '#6B3F1A', 2], [22, -44, 5, '#7A3FA8', '#C58BE8'],
  [4, -47, 7, '#F0AFC0', '#FFDCE4', 1], [3, -41, 7, '#D9A521', '#F7D55A'], [15, -41, 6, '#E27BA6', '#FFC0D8', 1], [-7, -39, 6, '#E58FA8', '#FFD3DE', 1], [1, -36, 5, '#8E2F96', '#CB6FD0'], [12, -36, 7, '#86B85A', '#C6E39A'], [23, -36, 7, '#F2B7C4', '#FFE2E8', 1],
  [25, -31, 6, '#F2AE1C', '#6B3F1A', 2], [-1, -29, 8, '#93902F', '#CFCB62'], [7, -31, 6, '#4E9A66', '#93CFA2'], [15, -29, 6, '#B23A78', '#EE86B8'], [22, -23, 6, '#B01F4A', '#F0527E'], [-6, -23, 7, '#4A45A0', '#7F7AD0'], [15, -23, 6, '#D9B51F', '#F9E468'], [8, -22, 7, '#F2B7C4', '#FFE2E8', 1], [1, -19, 7, '#4A45A0', '#7F7AD0']];
/** The motorbike under a street shop; it stands with its front to the left. */
function cub(paint) {
  const dark = tone('#23262F'), color = tone(paint);
  wheel(-20, 7.5, 0); wheel(18, 7.5, 0); line(color, 4.5, -12, -10, 17, -9); line(dark, 1.8, -3, -8, -7, 0); line(tone('#C4CED6'), 3, 19, -5, 29, -6);
  shape(tone('#F2F4F2'), -23, -27, -18, -29, -12, -14, -9, -8, -15, -8, -19, -15); dot(color, -15, -14, 1.9); line(dark, 2, -19, -28, -28, -30); line(color, 3, -21, -12, -24, -9);
}
/** A motorbike that is a flower shop: it carries a hill of bunches higher than its rider. */
function flowers(wet, t) {
  const lit = color => light < .6 ? color : tone(color); warmth(76); // the petals catch the light of the lamps
  cub('#C5281F');
  ctx.lineCap = 'round';
  for (const [x, y, size, color, bright, kind] of BUNCHES) {
    dot(tone(color), x, y, size); ctx.strokeStyle = lit(bright); ctx.lineWidth = kind ? 3 : 1.5;
    if (kind === 2) { for (const [a, b] of [[-2.6, -1.4], [2.6, -1.8], [.2, 2.6]]) { dot(lit('#FFC93A'), x + a, y + b, 3.1); dot(tone(bright), x + a, y + b, 1.4) } continue }
    for (const [ring, gap] of kind ? [[size * .62, 4.4]] : [[size * .85, 2.9], [size * .42, 2.7]]) { ctx.setLineDash([.1, gap]); ctx.beginPath(); ctx.arc(x, y, ring, y, y + TAU); ctx.stroke() }
    if (kind) dot(lit(bright), x, y, 1.6);
  }
  ctx.setLineDash([]);
  if (wet) { ctx.fillStyle = 'rgba(225,238,248,.3)'; ctx.beginPath(); ctx.ellipse(6, -43, 31, 31, 0, 0, TAU); ctx.fill() }
  ctx.fillStyle = tone('#1E2B2A'); ctx.fillRect(3, -17, 28, 8.5); [...'FLOWER'].forEach((c, i) => sign(c, ['#FFFFFF', '#FF8A3C', '#5BC8FF', '#FF6FA8', '#7CE07C', '#FFD84D'][i], 6 + i * 4.5, -12.5, 6.6));
  at(-37, 0, .92, 1, () => { person({ top: '#D86A92', hat: 'nonla', still: true, legs: '#39425C' }, 0); const a = Math.sin(t * 1.6) * 1.5; line(tone(SKIN), 3, 1, -33, 9, -30 + a); shape(tone('#FBE9EE'), 9, -25 + a, 5, -36 + a, 14, -36 + a); for (const x of [6, 9.5, 13]) dot(tone('#E5486D'), x, -37 + a - x % 2, 2.4) });
}
// The lanterns on the toy bike: [x, y, size, colour, lighter colour, 0 round, 1 like a garlic bulb (Hoi An) or 2 a star].
const LANTERNS = [[-9, -58, 6, '#E8281E', '#FF8A5C', 0], [4, -59, 6.5, '#F0B21C', '#FFF0A0', 1], [18, -58, 8, '#E8281E', '#FFD84D', 2], [32, -59, 6, '#2F8FE0', '#A8E0FF', 0],
  [-10, -39, 6, '#2FA85A', '#B4F5A8', 1], [2, -38, 5.5, '#E0408C', '#FFB4DA', 0], [31, -38, 6.5, '#8A48D8', '#DDB8FF', 1], [18, -36, 5.5, '#F07A1C', '#FFD890', 0]];
/** A toy that flies: a saucer with lights running round it. */
function ufo(x, y, t) {
  dot('rgba(110,220,255,.2)', x, y, 10); ctx.fillStyle = '#9BEBFF'; ctx.beginPath(); ctx.arc(x, y - 1.2, 3.8, Math.PI, TAU); ctx.fill();
  ctx.fillStyle = '#5663D8'; ctx.beginPath(); ctx.ellipse(x, y, 8, 2.8, 0, 0, TAU); ctx.fill();
  for (let i = 0; i < 5; i++) dot(LEDS[(i + Math.floor(t * 7)) % 5], x - 6 + i * 3, y + 1.3 - Math.abs(i - 2) * .6, 1.25);
}
/** After dark the flower bike makes room for the toy bike: lanterns on a rack and saucers, one of them in the air. */
function lanterns(t) {
  glow('255,150,70', 10, -42, 66); cub('#2F6DA8');
  const pole = tone('#9AA3B2'); line(pole, 1.6, -16, -30, -16, -70, 38, -70, 38, -14, 6, -14); line(pole, 1.4, -16, -49, 38, -49); ctx.fillStyle = tone('#C5281F'); ctx.fillRect(-2, -21, 41, 9);
  LANTERNS.forEach(([x, y, size, color, bright, kind], i) => {
    const sway = x + Math.sin(t * 1.3 + i) * .9, hue = tone('#E8C060'); line(hue, .9, x, y < -50 ? -70 : -49, sway, y - size); if (kind < 2) line(hue, 1.6, sway, y + size, sway, y + size + 4.5);
    ctx.globalAlpha = .26; dot(bright, sway, y, size * 1.65); ctx.globalAlpha = 1;
    if (kind === 2) { ctx.strokeStyle = '#FF8FB8'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(sway, y, size, 0, TAU); ctx.stroke(); shape(bright, ...Array.from({ length: 10 }, (_, k) => { const a = k * Math.PI / 5 - Math.PI / 2, d = k % 2 ? size * .42 : size; return [sway + Math.cos(a) * d, y + Math.sin(a) * d] }).flat()); dot(color, sway, y, 2); return }
    ctx.fillStyle = color; ctx.beginPath(); if (kind) { ctx.moveTo(sway - size * .4, y - size); ctx.quadraticCurveTo(sway - size * 1.5, y - size * .1, sway, y + size); ctx.quadraticCurveTo(sway + size * 1.5, y - size * .1, sway + size * .4, y - size) } else ctx.ellipse(sway, y, size, size * .88, 0, 0, TAU);
    ctx.fill(); ctx.fillStyle = bright; ctx.beginPath(); ctx.ellipse(sway, y - size * .1, size * .42, size * .66, 0, 0, TAU); ctx.fill();
  });
  for (let i = 0; i < 3; i++) ufo(5 + i * 13, -23, t + i * .4);
  const p = t / 5 % 1, up = p < .2 ? Math.sin(p / .2 * Math.PI / 2) : p < .7 ? 1 - Math.sin((p - .2) * 25) * .04 : 1 - (p - .7) / .3; // shot up, floats, comes down
  at(-37, 0, .95, 1, () => { person({ top: '#E0A33C', hat: '#3E6FB0', still: true, legs: '#2E3448' }, 0); line(tone(SKIN), 3, 1, -33, -5, -42) }); ufo(-46 + Math.sin(t * 1.7) * 3 * up, -52 - up * 34, t);
  at(50, 0, .64, -1, () => { person({ top: '#F06B4A', still: true }, 0); line(tone(SKIN), 3, 1, -33, 9, -42) });
}
/** Salt coffee to take away: a small wooden cart under a parasol; the first guest already has a cup. */
function takeaway(wet, guests, t) {
  const lamp = light < .6, wood = tone('#7A4B2E'); warmth(76);
  at(11, -1, .95, 1, () => { person({ top: '#2E3138', hat: '#C8503E', still: true }, 0); const a = Math.sin(t * 2.6) * 2; line(tone(SKIN), 3, 1, -33, 9, -27 + a) });
  line(tone('#6B7080'), 1.8, 25, -22, 25, -64); ['#F4EFE2', '#2F7D5B', '#F4EFE2', '#2F7D5B', '#F4EFE2'].forEach((c, i) => shape(tone(c), 25, -67, -9 + i * 13.6, -53, 4.6 + i * 13.6, -53));
  ctx.fillStyle = wood; ctx.fillRect(0, -22, 52, 17); ctx.fillStyle = lamp ? '#FFF0CC' : tone('#F6E8CC'); ctx.fillRect(2, -18.5, 48, 10.5); sign('CÀ PHÊ MUỐI', '#5A2E18', 26, -13, 7); line(tone('#A8703F'), 2.4, -2, -22, 54, -22);
  for (let i = 0; i < 4; i++) { const x = 22 + i * 6; line(tone('#5A3420'), 4, x, -24.5, x, -27); line(tone('#FFF6E4'), 4, x, -28.6, x, -29.4) } // the salted cream floats on top
  ctx.fillStyle = tone('#C4CED6'); ctx.fillRect(45, -33, 6, 10); line(tone('#8C93A3'), 1.2, 44, -34, 52, -34); steam(48, -36, t, 3, .3);
  if (lamp) { dot('rgba(255,236,170,.35)', 25, -47, 8); dot('#FFF6D8', 25, -47, 2.6) }
  wheel(10, 5, 0); wheel(42, 5, 0);
  if (guests) at(66, 0, .95, -1, () => { person({ top: '#4FB3A2', hat: 'long', still: true }, 0); const a = Math.max(0, Math.sin(t * .8)) * 4; line(tone(SKIN), 3, 1, -33, 7, -32 - a); line(tone('#5A3420'), 3.6, 8.5, -32 - a, 8.5, -34 - a); line(tone('#FFF6E4'), 3.6, 8.5, -36 - a, 8.5, -36.4 - a) });
}
function knocker(step) {
  person({ top: '#5B7FB0', legs: '#39425C', hat: '#F3D25C', still: false }, step);
  const k = Math.abs(Math.sin(step * 1.3)) * 4; line(tone('#C9A45C'), 2.4, 9, -34 + k, 17, -31); line(tone('#C9A45C'), 2.4, 9, -27 - k * .4, 17, -30);
  if (k < 1.4) for (const a of [-.9, -.3, .3]) line('rgba(255,240,190,.9)', 1.3, 19 + Math.cos(a) * 3, -31 + Math.sin(a) * 3, 19 + Math.cos(a) * 8, -31 + Math.sin(a) * 8);
}
function sweeper(t) { const a = Math.sin(t * 2.4); person({ top: '#E88A2C', legs: '#2F4A63', hat: 'nonla', still: true, lean: .25 }, 0); line(tone('#A9814E'), 1.8, 5, -30, 17 + a * 7, -4); shape(tone('#C9A45C'), 15 + a * 7, -6, 20 + a * 7, -5, 25 + a * 8, 0, 11 + a * 8, 0) }
function taichi(t, i) { const a = Math.sin(t * .7 + i * .4); person({ top: '#F3F1EA', legs: '#F3F1EA', still: true, hat: i ? 'long' : '' }, 0); line(tone('#F3F1EA'), 3.2, 1, -34, 9, -33 - a * 6, 17, -36 - a * 9); line(tone('#F3F1EA'), 3.2, -1, -34, -9, -33 + a * 6, -16, -35 + a * 8) }

// --- who is out: % of the people in the towns in each hour from 0, on a weekday and on a Sunday, by people.py ---
const CROWD = {
  work: [[.1,0,.1,.2,.8,1.5,4.2,6.1,3.1,2.3,2.8,3.6,2.1,3.6,2.4,2.2,3.8,6.3,2,1,.7,.5,.5,.1],[0,0,0,0,0,0,0,.1,.2,.2,.1,.1,.1,0,.2,.1,0,.1,0,0,0,0,0,0]],
  school: [[0,0,0,0,0,.2,3.7,2.9,.6,.2,1.3,1.9,.9,1.6,.3,.7,4.8,2.8,1,.8,.5,.2,.1,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]],
  market: [[0,0,.1,0,0,.4,1.4,2.8,2.5,1.5,.9,.4,.2,.2,.3,.3,.8,1.2,.7,.2,.1,.1,.1,0],[0,0,0,0,0,.5,2.1,5.6,6.2,3.7,1.7,.1,.1,.3,.2,.5,1.3,.6,.3,.2,0,.2,.1,0]],
  trip: [[0,.1,0,0,.3,.7,1.4,1.6,1.1,.8,.9,1.2,1,.8,.7,.8,1.4,1.9,2,1.8,1.4,1.2,.8,.2],[0,.1,0,0,1.2,1.3,2.1,2.1,1.7,1.7,1.9,1.6,1.4,1.7,1.9,2,2.8,2.1,2.5,1.9,1.5,1.3,.9,.1]],
  shop: [[.5,.3,.2,.2,.5,1.7,6.3,9.5,8.6,5.3,2.9,2.5,2.5,1.2,1.5,2.2,2.5,3.3,2.8,3.3,3.7,2.5,.8,.4],[.5,.2,0,0,.2,1.6,5.9,14.8,15.7,8.7,3.4,1.3,1,.7,2.1,2.5,2.8,1.8,2.2,3.4,3.3,1.7,.3,.3]],
  eat: [[.2,.1,0,0,.1,.4,2.8,4.2,2.6,1.5,.8,1.7,2.3,.5,.4,.6,.5,1.1,1.4,1.9,2.6,1.7,.5,.1],[.3,.1,0,0,.1,.6,2.1,4.6,4.4,3.3,2.1,1.8,1,.6,1.2,1.4,.7,1,1.7,2.1,1.8,1,.2,.2]],
  sport: [[0,0,0,0,.4,2.3,1.5,.4,.2,.2,.1,.1,0,.1,.2,.4,1.4,2.3,1.2,1.3,1.3,.4,0,0],[0,0,0,0,.9,3.7,3.2,1.2,.4,.2,.1,.2,.2,.2,.8,1.1,3,3.2,1.3,1.8,2,.4,0,0]],
  stroll: [[0,0,0,0,.1,.3,1.1,2.1,1.9,1.6,1.3,1,.9,.8,1.2,1.5,1.4,1.3,1.5,1.4,1.6,1.1,.2,0],[0,0,0,0,.1,.6,1.3,2.7,3.1,2.4,2,1.2,1,1.6,2,2.2,1.5,1.9,2.2,1.6,1.5,.9,.1,0]],
};
let clock = 12, sunday = 0; // a Saturday is half a Sunday
/** How many were out for [what], [age] seconds ago. */
function crowd(what, age = 0) {
  const h = (clock - age / 3600 + 47.5) % 24, i = Math.floor(h), [week, free] = CROWD[what].map(l => l[i] + (l[(i + 1) % 24] - l[i]) * (h - i));
  return week + (free - week) * sunday;
}
const sum = list => list.reduce((a, b) => a + b), pick = (list, die) => list[Math.floor(die * list.length)];
/** On which of the parts, each as wide as its number, the die falls. */
function choose(parts, die) { let left = die * sum(parts); return Math.max(0, parts.findIndex(part => (left -= part) < 0)) }

/** Each direction is a row of slots, [every] so many seconds. The number of a slot decides, as a die would, whether
 *  someone comes, who, and up to how [late]: [come] gives a list of [seconds to cross, y, size, drawing, px behind, half the length of a vehicle]. */
function stream(now, salt, every, late, longest, come) {
  for (const dir of [-1, 1]) for (let k = Math.floor(now / every) - Math.ceil((longest + late) / every); k * every <= now; k++) {
    const seed = k % 1e5 * 2 + (dir + 1) / 2 + salt, die = i => hash(seed + i * .13), age = now - k * every - die(1) * late;
    if (age >= 0) for (const [cross, y, size, draw, behind = 0, half] of come(die, age, dir)) {
      const way = age / cross * (W + 240) - behind;
      const x = dir > 0 ? way - 120 : W + 120 - way; if (way >= 0 && way < W + 240) half ? seen(x, half, () => at(x, y + dir, size, dir, draw)) : at(x, y + dir, size, dir, draw);
    }
  }
}

const TOPS = ['#5B7FB0', '#E9E4D8', '#E05A6A', '#5E9C76', '#F2C14E', '#7A5C8E', '#F06B4A', '#4FB3A2', '#E79BB0', '#39425C'], LEGS = ['#39425C', '#2B2F40', '#6B5B4B', '#4A5A78'];
const PAINTS = ['#C73B36', '#2F6DA8', '#3A3F4E', '#8C93A3', '#E9E4D8'], HELMETS = ['#F0F0EA', '#E05A3C', '#F3D25C', '#3E6FB0', '#39425C', '#E79BB0'];
const RAINWEAR = ['#6FB7E0', '#F0A0B4', '#B7A6E0', '#D8453B', '#F2C14E'];

// --- on the quay ---
const dressed = (die, more) => ({ top: pick(TOPS, die(5)), legs: pick(LEGS, die(6)), hat: die(7) < .5 ? 'long' : '', ...more });
const beside = (x, size, draw) => at(x, 0, size, 1, draw);
const walkers = [ // sport, shopping, work, school, a stroll, the street vendor, the knocker of the noodle cart
  (die, step) => person(dressed(die, { legs: '#23283A', lean: .3 }), step),
  (die, step, rain) => person(dressed(die, { hat: die(9) < .2 ? 'nonla' : 'long', basket: pick(['#D8453B', '#F2F2EE', '#3E8E9E'], die(10)), ...rain }), step),
  (die, step, rain) => person(dressed(die, { top: pick(['#A9C6E8', '#F4F2EA', '#C9D3E6'], die(5)), bag: '#4A3B32', ...rain }), step),
  (die, step, rain) => {
    if (die(9) < .35) return person({ top: '#F7F6F2', legs: '#F7F6F2', hat: 'long', dress: true, bag: '#4A3B32', ...rain }, step);
    for (const i of die(10) < .6 ? [0, 1] : [0]) beside(-20 * i, .7, () => { person({ top: '#F7F6F2', legs: '#2F4A8A', hat: i ? 'long' : '', bag: i ? '#E05A6A' : '#3E6FB0', ...rain }, step * 1.2 + i); dot(tone('#E03A32'), 2, -34, 2.6) });
  },
  (die, step, rain) => {
    person(dressed(die, rain), step);
    if (die(9) < .4) beside(-17, 1, () => person({ top: pick(TOPS, die(11)), legs: SKIN, hat: 'long', dress: true, ...rain }, step + .6));
    else if (die(9) < .75) beside(16, .62, () => person({ top: pick(TOPS, die(11)), balloon: !rain.umbrella && pick(['#E8483F', '#F2C14E', '#4FB3F0'], die(12)), ...rain }, step * 1.3));
  },
  (die, step) => person({ top: '#7A5C8E', legs: '#2B2F40', hat: 'nonla', pole: true }, step),
  (die, step) => knocker(step)];

/** On clear Saturday and Sunday evenings the quay is like Nguyen Hue walking street. */
const festive = (kind, age = 0) => kind === 0 && sunday > 0 && clock - age / 3600 >= 18 && clock < 22.5;

function walk(now, kind) {
  const wet = kind === 3 || kind === 4, storm = kind === 4;
  stream(now, .05, 4.5, 3, 48, (die, age) => {
    const parts = [wet ? 0 : crowd('sport', age), crowd('shop', age) * .4, crowd('work', age) * .2, crowd('school', age) * .5, crowd('stroll', age) * (festive(kind, age) ? 4 : 1.2), !wet && clock > 6 && clock < 21 ? .1 : 0, !wet && clock > 17.5 && clock < 23.5 ? .15 : 0];
    if (die(2) > Math.min(.9, .015 + sum(parts) / 11) * (storm ? .35 : wet ? .6 : 1)) return [];
    const who = choose(parts, die(3)), rain = wet ? { umbrella: pick(RAINWEAR, die(8)), lean: storm ? .35 : 0 } : {};
    if (who === 1 && die(9) > .85 && !wet) return [[21, ROAD - 5, 1, () => bicycle(dressed(die, { hat: 'nonla' }), age)]];
    return [[(who ? 36 + die(4) * 12 : 15 + die(4) * 6) / (storm ? 2.6 : 1), WALK, .94, () => walkers[who](die, age * (who && !storm ? 6.4 : 11.4), rain)]];
  });
}

// --- the walking street ---
const LEDS = ['#FF5A7A', '#4DD2FF', '#FFD84D', '#7CFF8A', '#C58BFF'];
function glow(color, x, y, r) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + color + ',.4)'); g.addColorStop(1, 'rgba(' + color + ',0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, r - y) }
/** Those who stop to watch, on both sides; every third one films it. */
function audience(t, places) {
  places.forEach((x, i) => at(x, Math.abs(Math.sin(t * 2.6 + i)) * -1.2, i % 4 === 2 ? .66 : .92, x < 0 ? 1 : -1, () => {
    person({ top: TOPS[(i * 3 + 1) % TOPS.length], hat: i % 2 ? 'long' : '', still: true }, 0);
    if (i % 3 === 0) { line(tone(SKIN), 2.6, 3, -33, 11, -42); ctx.fillStyle = '#CFE8FF'; ctx.fillRect(9.5, -48, 3.6, 6.5) }
  }));
}
function band(t) {
  glow('255,150,90', 0, -26, 72); audience(t, [-78, -63, -51, 52, 66, 80]);
  for (const x of [-34, 34]) { ctx.fillStyle = tone('#23262F'); ctx.fillRect(x - 6, -25, 12, 25); dot(tone('#8C93A3'), x, -8, 4 + Math.sin(t * 12) * .5); dot(tone('#8C93A3'), x, -18, 2.6); dot(LEDS[Math.floor(t * 3 + x) % 5], x, -28, 2) }
  at(-13, 0, .96, 1, () => { person({ top: '#F4F2EA', legs: '#23283A', hat: '#C8503E', still: true }, 0); line('#8A5A2E', 3, 5, -26, 19, -35); dot('#C98544', 2, -24, 6); dot('#E0A35C', -3, -21.5, 4.4); dot('#4A2E18', 2, -24, 2); line(tone('#F4F2EA'), 3, -1, -34, -5, -28, 2, -24 + Math.sin(t * 13) * 2.4) });
  at(12 + Math.sin(t * 1.8) * 1.5, 0, .96, 1, () => { person({ top: '#E0355A', legs: '#E0355A', hat: 'long', dress: true, still: true }, 0); line(tone(SKIN), 2.8, 1, -34, 8, -30, 6.5, -38); dot('#E8EAF0', 6.5, -40, 1.9); const a = Math.sin(t * 1.8); line(tone(SKIN), 2.8, -1, -34, -9, -36 - a * 4, -15, -42 - a * 7) });
  for (let i = 0; i < 5; i++) { const p = (t * .22 + i / 5) % 1, x = (i % 2 ? 26 : -26) + Math.sin(p * 7 + i) * 7, y = -36 - p * 44; ctx.globalAlpha = 1 - p; dot(LEDS[i], x, y, 2.6); line(LEDS[i], 1.3, x + 2.2, y, x + 2.2, y - 9, x + 6, y - 7); ctx.globalAlpha = 1 }
}
function dancers(t) {
  glow('150,110,255', 0, -26, 58); audience(t + 4, [-56, 55]);
  for (const x of [-27, 27]) at(x, 0, .94, x < 0 ? 1 : -1, () => {
    const beat = Math.sin(t * 5), top = x < 0 ? '#F2C14E' : '#4FB3F0'; ctx.translate(beat * 3, 0); person({ top, legs: '#23283A', hat: '#E0355A', still: true }, 0);
    line(tone(top), 3.2, 1, -34, 9, -36 - beat * 6, 13, -44 - beat * 8); line(tone(top), 3.2, -1, -34, -9, -34 + beat * 7, -14, -41 + beat * 9);
  });
  // The one in the middle spins on the head, then stands up for a while
  const p = t / 7 % 1; at(0, 0, .94, p < .55 ? Math.cos(t * 9) || 1 : 1, () => {
    if (p < .55) { ctx.translate(0, -47); ctx.scale(1, -1) }
    person({ top: '#7CC46A', legs: '#39425C', hat: '#F4F2EA', still: p >= .55 }, p < .55 ? 1.2 + Math.sin(t * 3) * .5 : 0);
  });
}
/** Balloons that shine, toys that are shot up and whirl down, and a child with soap bubbles. */
function toys(t) {
  glow('90,190,255', 0, -34, 60);
  for (let i = 0; i < 7; i++) { const x = 13 + (i % 3 - 1) * 11 + Math.sin(t + i) * 1.5, y = -66 - Math.floor(i / 3) * 11 - i % 2 * 4; line('rgba(220,226,240,.6)', .7, 8, -28, x, y); dot(LEDS[i % 5], x, y, 6.4); dot('rgba(255,255,255,.6)', x - 2, y - 2, 1.6) }
  person({ top: '#5E9C76', hat: '#3E6FB0', still: true }, 0); line(tone('#5E9C76'), 3.2, 1, -34, 8, -28);
  for (let i = 0; i < 3; i++) { const p = (t / 6 + i / 3) % 1, up = p < .25 ? Math.sin(p * TAU) : 1 - (p - .25) / .75, x = -20 - i * 13 - p * 14, y = -20 - up * (95 + i * 14), a = Math.cos(t * 16 + i) * 6; ctx.globalAlpha = .33; dot(LEDS[i + 1], x, y, 6); ctx.globalAlpha = 1; line('#E8F4FF', 1.4, x - a, y - 2, x + a, y - 2); dot(LEDS[i + 1], x, y, 2.2) }
  at(-34, 0, .64, -1, () => { person({ top: '#F2C14E', still: true }, 0); line(tone(SKIN), 3, 1, -33, 9, -40) });
  ctx.lineWidth = 1; for (let i = 0; i < 7; i++) { const p = (t * .16 + i / 7) % 1; ctx.strokeStyle = 'rgba(200,235,255,' + (.85 * (1 - p)).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(-42 - p * 46 + Math.sin(p * 9 + i) * 4, -28 - p * 34 - i % 3 * 5, 1.6 + i % 3 * 1.3, 0, TAU); ctx.stroke() }
}

/** Those who stay in one place: [x, drawing, name in SHOPS, guests at its tables]. */
function settled(kind) {
  const wet = kind === 3 || kind === 4, party = festive(kind), out = kind === 4 ? 0 : (.6 + 1.7 * crowd('eat')) * (wet ? .5 : 1), guests = party ? 4 : Math.min(clock < 16.9 ? 4 : 6, Math.round(out));
  if (clock >= 23.75 || clock < 4.8) return wet ? [] : [[640, sweeper, 'sweeper']];
  if (clock < 7.4) return [[345, t => stall('bread', wet, 0, t), 'bread'], [500, t => stall('coffee', wet, guests, t), 'coffee', guests], [880, t => takeaway(wet, guests, t), 'takeaway'], ...[700, 752, 804].slice(0, wet ? 0 : Math.round(crowd('sport'))).map((x, i) => [x, t => taichi(t, i), 'taichi'])];
  // spread from the camera to the right edge
  const main = [party ? 668 : 585, t => clock < 16.9 ? stall('coffee', wet, guests, t) : noodles(wet, party ? 1 : Math.min(4, guests), t), clock < 16.9 ? 'coffee' : 'noodles', clock < 16.9 ? guests : party ? 1 : Math.min(4, guests)], frying = clock >= 15 && clock < 21 && kind !== 4;
  return [main, ...(frying ? [[party ? 325 : 345, t => skewers(wet, wet || party ? 1 : Math.min(5, 2 + Math.round(crowd('school') * .7)), t), 'skewers']] : clock < 15 ? [[360, t => stall('bread', wet, 0, t), 'bread']] : []),
    ...(party ? [[470, band, 'band'], [590, dancers, 'dancers'], [812, lanterns, 'lanterns'], [905, toys, 'toys']] : [...(clock < 22.5 && kind !== 4 ? [[515, t => clock < 18 ? flowers(wet, t) : lanterns(t), clock < 18 ? 'flowers' : 'lanterns']] : []), ...(clock < 23 ? [[772, t => takeaway(wet, guests, t), 'takeaway']] : []), ...(clock >= 9.5 && clock < 23 ? [[880, t => stall(clock < 18 ? 'cane' : 'bread', wet, 0, t), clock < 18 ? 'cane' : 'bread']] : [])]), ...(clock >= 23 && !wet ? [[420, sweeper, 'sweeper']] : [])];
}

// --- traffic: locals on their errands, app drivers and shippers in the colours of their company, and taxis ---
const work = (color, paint, more) => ({ paint, top: color, helmet: color, coat: color, ...more });
const drivers = [
  work(GRAB, '#3A3F4E', { box: GRAB }), work(GRAB, '#C73B36', { second: { top: '#F4F2EA', helmet: GRAB } }),
  work(BE, '#2F6DA8', { box: BE }), work(BE, '#3A3F4E', { second: { top: '#A9C6E8', helmet: BE } }),
  work(XANH, XANH, { box: XANH }), work(XANH, XANH, { second: { top: '#E79BB0', helmet: XANH } }),
  work(SHOPEE, '#3A3F4E', { box: SHOPEE }), work(SHOPEE, '#8C93A3', { parcels: SHOPEE })];
/** [why]: work, school, market or a trip. */
function local(die, why) {
  const o = { paint: pick(PAINTS, die(5)), top: pick(TOPS, die(6)), helmet: pick(HELMETS, die(7)), coat: pick(RAINWEAR, die(8)) };
  if (why === 0) o.bag = '#39425C';
  if (why === 1) o.second = { top: '#F7F6F2', helmet: pick(HELMETS, die(9)), bag: '#E05A6A', kid: true };
  if (why === 2) o.market = true;
  if (why === 3 && die(10) < .6) o.second = { top: pick(TOPS, die(11)), helmet: pick(HELMETS, die(9)) };
  return o;
}
/** The cameras are left of here: no vehicle is drawn there, it goes and comes at their edge. */
const LENS = 296;
function seen(x, half, draw) { const a = clamp((x + half - LENS) / 40); if (!a) return; ctx.globalAlpha = a; draw(); ctx.globalAlpha = 1 }
/** One of those on the road; [half] is half of its length. */
function rider(own, why, wet) {
  const out = sum(why), native = own(3) < out / (out + 6), taxi = !native && own(4) < (wet ? .45 : .3);
  return { taxi, half: taxi ? 62 : 15 + own(1) * 9, o: taxi ? null : { ...(native ? local(own, choose(why, own(4))) : pick(drivers, own(2))), mask: own(9) < .55 && pick(['#BFD8EA', '#F4F2EA', '#5B6478'], own(10)) } };
}
const errands = age => ['work', 'school', 'market', 'trip'].map(what => crowd(what, age));
/** They come in packs, as if let go by a traffic light. As many are on the road as the survey has on their way: in each
 *  direction about one for 2%. App drivers and taxis are out all day, so among many they are fewer. All are equally fast. */
function drive(now, kind) {
  const wet = kind === 3 || kind === 4, cross = wet ? 12 : 9, jam = jammed(now, kind);
  stream(now, 0, 9, 3, cross * 1.65, (die, age, dir) => {
    if (jam && dir === jam.dir && now - age > jam.start - 6 && now - age < jam.start + jam.go + 8) return []; // they would run into it
    const why = errands(age), pack = [];
    const size = Math.floor(Math.max(.15, .75 * sum(why)) * (kind === 4 ? .45 : wet ? .75 : 1) * (rushing(clock) ? .8 : 1) * (.4 + 1.2 * die(2)) + die(3));
    for (let i = 0, behind = 0, last = 0; i < size && behind < 750; i++) {
      const { taxi, half, o } = rider(n => die(n + 20 * (i + 1)), why, wet);
      if (i) behind += last + half; last = half;
      pack.push([cross, ROAD + [-1, -4, 1][i % 3], 1, () => taxi ? cab(age) : motorbike(o, age, wet), behind, taxi ? 50 : 22]);
    }
    return pack.sort((a, b) => a[1] - b[1]);
  });
  if (jam) crawl(jam, now, wet);
}

// --- traffic jams: on working days, morning and evening, one about every three minutes, longer in the rain ---
const JAM = 180, FREE = 135; // seconds from one to the next, and the pixels a second of an open road
const rushing = h => !sunday && (h >= 6.75 && h < 9.25 || h >= 16.75 && h < 19.75);
/** The jam on the road at [now]: into town in the morning, out of it in the evening. It rolls up, stands, creeps on, stands again and is gone. */
function jammed(now, kind) {
  const start = Math.floor(now / JAM) * JAM + 4, t = now - start, n = start / JAM % 1e4, long = kind === 3 || kind === 4 ? 1.5 : 1;
  if (t < 0 || !rushing((clock - t / 3600 + 24) % 24)) return null;
  const first = (8 + hash(n) * 4) * long, second = (8 + hash(n + .5) * 4) * long, go = 11.5 + first + second;
  // [until second, speed then]: straight lines in between
  const plan = [[0, FREE], [5, FREE], [8, 0], [8 + first, 0], [9 + first, 60], [10.5 + first, 60], [11.5 + first, 0], [go, 0], [go + 3, FREE], [JAM, FREE]];
  const way = at => { let x = Math.min(at, 0) * FREE; for (let i = 1; i < plan.length; i++) { const [a, v] = plan[i - 1], [b, w] = plan[i]; if (at <= a) break; const k = Math.min(at, b) - a; x += v * k + (w - v) / (b - a) * k * k / 2 } return x };
  return t > go + 22 ? null : { start, t, go, n, way, dir: clock < 12 ? 1 : -1, thick: clamp((t - 6) / 8) * clamp((go + 14 - t) / 10) };
}
/** Everybody does what the one in front did, a moment later and a little behind: so they close up, and set off one by one.
 *  In two files, the taxis in the far one, for as long as the road is wide; and over them stand the fumes. */
function crawl({ t, n, way, dir, thick, go }, now, wet) {
  const why = errands(0), smog = ctx.createLinearGradient(0, 455, 0, H), slow = [], c = light < .6 ? '120,112,120' : '128,116,104';
  smog.addColorStop(0, 'rgba(' + c + ',0)'); smog.addColorStop(.75, 'rgba(' + c + ',' + .5 * thick + ')'); smog.addColorStop(1, 'rgba(' + c + ',' + .3 * thick + ')'); ctx.fillStyle = smog; ctx.fillRect(0, 455, W, H - 455);
  for (const file of [0, 1]) for (let i = 0, gap = file * 24, last = 0; gap < 1060; i++) {
    const own = k => hash(n + file * 31.7 + i * 1.37 + k * .13), v = rider(own, why, wet), taxi = v.taxi && !file, half = taxi ? 46 : 18 + own(1) * 5 + file * 5, o = v.o || pick(drivers, own(2));
    if (i) gap += (last + half) * 1.25; last = half;
    const when = t - gap * .0048, x = way(when) - gap - 120, speed = (way(when) - way(when - .2)) / .2, held = speed < 25;
    const at0 = dir > 0 ? x : W - x; if (x > W + 120 || at0 < LENS - 50 || at0 > W + 120) continue;
    seen(at0, taxi ? 50 : 22, () => at(at0, ROAD + (file ? 2 : -5) + dir, 1, dir, () => taxi ? cab(x / 110, held) : motorbike(o, x / 110, wet, held)));
    if (speed < 70 && at0 > LENS) slow.push([at0 - dir * (taxi ? 50 : 25), ROAD - 5, own(12)]);
  }
  const puff = ctx.createRadialGradient(0, 0, 0, 0, 0, 10), grey = light < .6 ? '182,172,176' : '84,76,72'; puff.addColorStop(0, 'rgba(' + grey + ',.75)'); puff.addColorStop(.5, 'rgba(' + grey + ',.34)'); puff.addColorStop(1, 'rgba(' + grey + ',0)');
  for (const [x, y, die] of slow) for (let i = 0; i < 4; i++) { // the fumes of each exhaust rise over the helmets, spread and thin out
    const p = (now * .2 + die + i / 4) % 1; ctx.globalAlpha = .62 * thick * (1 - p) * clamp(p * 5);
    at(x - dir * p * 22 + Math.sin(p * 7 + die * 9) * 7, y - p * 112, .6 + p * 3.2, 1, () => { ctx.fillStyle = puff; ctx.fillRect(-10, -10, 20, 20) });
  }
  ctx.globalAlpha = 1;
  if (thick > .6) for (const s of [0, 1.7]) { // horns
    const k = Math.floor((now + s) / 3.4), p = ((now + s) / 3.4 - k) * 3; if (p > 1) continue;
    ctx.globalAlpha = clamp(p * 6) * clamp((1 - p) * 3); const x = 350 + hash(k + s) * 560, y = 536 - p * 14, word = pick(['bíp bíp', 'tin tin', 'bíp!'], hash(k * 3 + s)); sign(word, '#1B1E27', x + 1, y + 1, 15); sign(word, '#FFE98A', x, y, 15); ctx.globalAlpha = 1;
  }
}

// --- boats, drawn from photos of the real ones: facing right, the waterline at 0, one metre is about 7 px ---
const QUAY = 517;
let depth = 46;
const lamps = () => light < .6, glass = () => lamps() ? '#FFDC93' : tone('#6F93AD');
/** A line of dashes with square ends: a row of windows or posts in one stroke. */
function row(color, height, dash, x0, x1, y) { ctx.lineCap = 'butt'; ctx.setLineDash(dash); line(color, height, x0, y, x1, y); ctx.setLineDash([]); ctx.lineCap = 'round' }
function lights(color, gap, ...p) { ctx.setLineDash([.1, gap]); line(color, 1.7, ...p); ctx.setLineDash([]) }
function checker(x0, x1) { row(tone('#F4F2EA'), 5, [], x0, x1, -5); row(tone('#1D1F26'), 2.5, [3, 3], x0, x1, -6.2); row(tone('#1D1F26'), 2.5, [3, 3], x0 + 3, x1, -3.8) }
/** Foam behind and along the hull, and by night its lights in the water. */
function wake(stern, bow, color) {
  for (let i = 0; i < 4; i++) line('rgba(255,255,255,' + (.34 - i * .07) * (.45 + .55 * light) + ')', 1.6, stern - 8 - i * 15, 1 + i * .9, stern - 20 - i * 17, 1.4 + i * 1.1);
  line('rgba(255,255,255,' + (.25 + .3 * light) + ')', 1.6, stern, .6, bow - 14, .6);
  if (color && light < .7) for (const side of [8, 24, 44]) { const g = ctx.createLinearGradient(0, 1, 0, depth); g.addColorStop(0, 'rgba(' + color + ',.16)'); g.addColorStop(1, 'rgba(' + color + ',0)'); ctx.fillStyle = g; ctx.fillRect(stern + side, 1, bow - stern - 14 - side * 2, depth - 1) }
}
/** Saigon Waterbus: yellow, a black band of windows, white roof with red rafts, checkers along the water. */
function waterbus() {
  wake(-84, 88, '255,205,110');
  row(tone('#D8453B'), 3.4, [11, 9], -46, 24, -35.5);
  shape(tone('#F4F5F2'), -80, -34, 42, -34, 54, -30, -80, -30);
  row(tone('#2A2E38'), 12, [], -78, -58, -24); dot(tone(SKIN), -72, -24, 2.6); dot(tone(SKIN), -65, -24.5, 2.6); row(tone('#3E8E9E'), 4, [6, 1], -75, -62, -20);
  row(tone('#F4F5F2'), 12, [1.6, 18], -78, -58, -24);
  shape(tone('#F7A81B'), -86, -18, -82, 0, 72, 0, 93, -15, 66, -18, 50, -31, -56, -31, -58, -18);
  shape(tone('#1A212C'), -48, -28, 48, -28, 60, -18, -42, -18); row(glass(), 6, [8.4, 1.8], -39, 50, -23);
  line(tone('#FFFFFF'), 2, -56, -15, -53.5, -9.5, -51, -13.5, -48.5, -9.5, -46, -15);
  checker(-82, 74);
}
/** The small water taxi of the same company. */
function taxi() {
  wake(-40, 44);
  shape(tone('#F4F5F2'), -38, -11, -35, -26, 13, -28, 30, -12); shape(tone('#1A212C'), -33, -23, 12, -25, 23, -14, -32, -14); row(glass(), 5, [12, 2], -29, 13, -18.6);
  shape(tone('#F08A1E'), -43, -12, -39, 0, 30, 0, 47, -13); checker(-39, 32);
  line(tone('#F4F5F2'), 1, -40, -12, -40, -32); shape(tone('#2F5FB8'), -40, -32, -50, -29, -40, -26);
}
/** A crowd in five colours, every fifth one alike: two strokes a colour. */
function people(t, x0, x1, y, every, jump) {
  ['#E05A6A', '#F2C14E', '#A9C6E8', '#F4F2EA', '#5E9C76'].forEach((color, i) => {
    const x = x0 + i * every, h = jump ? -Math.abs(Math.sin(t * 4 + i * 1.9)) * jump : 0; if (x > x1) return;
    row(tone(color), 6, [3.4, every * 5 - 3.4], x - 1.7, x1, y - 3 + h); ctx.setLineDash([.1, every * 5 - .1]); line(tone(SKIN), 4.4, x, y - 8 + h, x1, y - 8 + h); ctx.setLineDash([]);
  });
}
/** Benthanh Princess: navy hull, white open decks one above the other, lamp posts and a golden sign on top. */
function princess(t) {
  wake(-110, 116, '255,205,110');
  people(t, -84, 40, -66, 13);
  row(tone('#E9ECEF'), 12, [1.2, 19.8], -92, 76, -72); for (let i = 0; i < 8; i++) dot(lamps() ? '#FFF0C4' : tone('#FFFFFF'), -91.4 + i * 21, -79, lamps() ? 3 : 2.2);
  row(tone('#E9ECEF'), 14, [2, 32], 6, 42, -84); shape(lamps() ? '#FFC64A' : tone('#D9A63C'), -4, -96, 52, -96, 52, -87, -4, -87); row(lamps() ? '#8A5A14' : tone('#FFF3D0'), 3.6, [3, 2], 1, 49, -91.5);
  for (let i = 0; i < 3; i++) {
    const y = -13 - i * 17, a = -106 + i * 5, b = 98 - i * 9;
    row(lamps() ? '#FFC265' : tone('#66727F'), 16, [], a, b, y - 8); if (i !== 1) row(lamps() ? '#FFE7B0' : tone('#A9BCCB'), 8, [9, 5], a + 12, b - 30, y - 9);
    row(tone('#F7F6F0'), 16, [2.4, 11.6], a, b, y - 8); row(tone('#F7F6F0'), 3.4, [], a - 3, b + 7, y - 17); line(tone('#F7F6F0'), 1, a, y - 6, b + 4, y - 6);
  }
  shape(tone('#22365E'), -114, -14, -106, 0, 94, 0, 120, -18, 100, -14); line(tone('#F7F6F0'), 1.6, -112, -12, 104, -12);
}
/** Indochina Queen: a golden hull, and three masts with strings of lights. */
function queen() {
  wake(-94, 102, '255,196,80');
  for (const [x, h] of [[-44, 84], [2, 96], [46, 86]]) {
    line(tone('#8A6238'), 1.8, x, -44, x, -h); line(tone('#8A6238'), 1.2, x - 14, -h + 12, x + 14, -h + 12); line(tone('#8A6238'), 1.2, x - 18, -h + 26, x + 18, -h + 26);
    const rope = [x - 20, -46, x - 14, -h + 12, x, -h, x + 14, -h + 12, x + 20, -46]; if (lamps()) { lights('#FFE08A', 3.6, ...rope); lights('#FFE08A', 3.6, x, -46, x, -h) } else line(tone('#B9A88A'), .7, ...rope);
  }
  if (lamps()) lights('#FFE08A', 4, 46, -86, 102, -28);
  for (let i = 0; i < 2; i++) { const y = -18 - i * 13; row(lamps() ? '#FFB93F' : tone('#7A6440'), 12, [], -88 + i * 4, 66 - i * 8, y - 6); row(tone('#F6E7BE'), 12, [2, 8], -88 + i * 4, 66 - i * 8, y - 6); row(tone('#F6E7BE'), 2.6, [], -91 + i * 4, 70 - i * 8, y - 13) }
  shape(tone('#F4F2EA'), 52, -18, 52, -47, 74, -47, 80, -18); row(glass(), 6, [5, 3], 56, 74, -38); row(lamps() ? '#5B7CFF' : tone('#3F5FB0'), 5, [], 53, 73, -50);
  shape(lamps() ? '#D9A23A' : tone('#DDAA45'), -98, -22, -90, 0, 82, 0, 106, -27, 80, -19); line(tone('#8E2F2A'), 2, -91, -2, 84, -2); row(lamps() ? '#FFF3D0' : tone('#8E5A1E'), 3.4, [5, 2.4], 30, 76, -12);
}
/** Rever Harmony: a black catamaran with blue light along its edges and a party on the roof. */
function harmony(t) {
  wake(-92, 98, '60,130,255');
  if (lamps()) for (const [x, c, s] of [[-50, '255,90,200', 0], [-14, '255,214,90', 2], [22, '110,150,255', 4]]) { const d = Math.sin(t * 1.4 + s) * 20; shape('rgba(' + c + ',.24)', x, -37, x + d - 9, -78, x + d + 9, -78) }
  people(t, -76, 38, -37, 7.4, 2.4);
  line(tone('#8C93A3'), .9, -82, -42, 46, -42);
  shape(tone('#1B1E27'), -92, -30, -90, 0, 100, 0, 46, -20, 34, -35, -86, -36); row(lamps() ? '#FFC265' : tone('#54606E'), 9, [13, 3], -78, 16, -25); row(lamps() ? '#FFDC93' : tone('#54606E'), 4, [7, 5], -70, 40, -12);
  const led = lamps() ? '#4DA6FF' : tone('#3E6FA8'); if (lamps()) { line('rgba(77,166,255,.3)', 5, -90, -2, 98, -1); line('rgba(77,166,255,.3)', 5, -86, -36, 34, -35, 46, -20, 98, -1) }
  line(led, 1.5, -90, -2, 98, -1); line(led, 1.5, -86, -36, 34, -35, 46, -20, 98, -1);
}
/** A wooden sampan, rowed standing. */
function sampan(t) {
  const s = Math.sin(t * 1.6);
  line(tone('#8A6238'), 1.6, -26 + s * 7, -26, -40 - s * 8, 3);
  at(-19, -5, .72, 1, () => { ctx.rotate(s * .07); person({ top: '#7A5A8C', hat: 'nonla', still: true }, 0) });
  shape(tone('#C9A56A'), -4, -7, 0, -16, 18, -16, 22, -7); ctx.fillStyle = tone('#6B472C'); ctx.beginPath(); ctx.moveTo(-40, -10); ctx.quadraticCurveTo(0, -3, 42, -12); ctx.quadraticCurveTo(26, 1.5, 0, 1.5); ctx.quadraticCurveTo(-28, 1.5, -40, -10); ctx.fill();
  if (lamps()) { dot('rgba(255,214,130,.25)', 27, -14, 9); dot('#FFE3A0', 27, -14, 2.2) }
}
/** Water hyacinth, which always drifts on this river. */
function hyacinth(seed) {
  for (let i = 0; i < 8; i++) { const x = (hash(seed + i) - .5) * 62, y = (hash(seed + i * 7) - .5) * 7 * (1 - Math.abs(x) / 40); ctx.fillStyle = tone(['#4E8A45', '#6BA550', '#3C7440'][i % 3]); ctx.beginPath(); ctx.ellipse(x, y - 1.5, 6.4, 2.8, (hash(seed + i * 3) - .5) * .9, 0, TAU); ctx.fill() }
  for (let i = 0; i < 3; i++) dot(tone('#B79BE0'), (hash(seed + i * 5) - .5) * 36, -5 - hash(seed + i) * 3, 1.7);
}

// [seconds to cross, seconds between two, offset, direction, waterline, size, drawing], the farthest first. The dark strip
// between the last event and the railing is open water: 505 and 513 are in it.
const weed = [[210, 260, 40, 1, 352, .5, () => hyacinth(3)], [170, 190, 150, 1, 446, .85, () => hyacinth(20)], [150, 170, 20, 1, 500, 1, () => hyacinth(41)]];
const byDay = [[80, 90, 10, -1, 331, .42, waterbus], [62, 84, 30, 1, 338, .46, taxi], [46, 62, 8, -1, 404, .68, waterbus], [95, 140, 60, 1, 420, .8, sampan], [30, 62, 52, -1, 503, .95, taxi], [34, 54, 0, 1, 513, 1, waterbus]];
const cruises = [[105, 120, 20, 1, 331, .42, princess], [70, 92, 0, -1, 336, .42, waterbus], [64, 96, 30, -1, 404, .68, harmony], [66, 140, 0, 1, 508, .9, princess], [66, 140, 70, 1, 508, .9, queen]];
const lastBus = [38, 90, 36, -1, 513, 1, waterbus];
const quiet = [[150, 170, 0, -1, 338, .5, sampan], [110, 130, 40, 1, 512, .95, sampan]];

/** From and to which hour each of them sets out; one that is on its way finishes its trip. */
const hours = (from, to, boats) => boats.map(b => [from, to, b]);
const traffic = [...hours(0, 48, weed), ...hours(5, 17, [byDay[1], byDay[4]]), ...hours(7.4, 17, byDay.filter((b, i) => i !== 1 && i !== 4)), ...hours(17, 22.7, cruises), ...hours(17, 21, [lastBus]), ...hours(22.7, 31.4, quiet)]
  .sort((a, b) => a[2][4] - b[2][4]);

function boats(t, turn, kind) {
  for (const [from, to, [cross, every, off, dir, y, size, draw]] of traffic) {
    const p = (t + off) % every / cross, far = 150 * size, start = turn - p * cross / 3600;
    if (p >= 1 || !(start >= from && start < to || start + 24 >= from && start + 24 < to) || kind === 4 && to < 48) continue;
    // No clipping: on the phone a clip of several parts cut the boats off. So the lights in the water end at the quay.
    depth = Math.min(46, (QUAY - y) / size);
    at(dir > 0 ? p * (W + 2 * far) - far : W + far - p * (W + 2 * far), y + Math.sin(t * (kind === 3 ? 1.9 : 1.2) + off) * .9 * size, size, dir, () => draw(t));
  }
}

// --- river and air ---
function river(t, kind) {
  const rough = kind === 4 ? 2 : 1;
  for (let i = 0; i < 26; i++) {
    const y = 308 + i * 8.2, w = 26 + hash(i) * 70, x = (hash(i + 50) * (W + 200) + t * (5 + hash(i + 9) * 9) * rough) % (W + 200) - 100;
    ctx.fillStyle = 'rgba(255,255,255,' + ((.07 + .07 * light) * (1 + Math.sin(t * (1 + hash(i)) + i))).toFixed(3) + ')'; ctx.fillRect(x, y + Math.sin(t * rough + i) * 1.6, w, 1.5);
  }
}
function birds(t) {
  const p = (t / 52) % 1; if (p > .6) return;
  for (let i = 0; i < 6; i++) { const x = -40 + p / .6 * (W + 80) - Math.abs(i - 2) * 15 - i * 4, y = 150 - p * 60 + (i - 2) * 9 + Math.sin(t + i) * 3, f = Math.sin(t * 7 + i * 1.3) * 3.4; ctx.strokeStyle = 'rgba(38,40,66,.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - 6, y - f); ctx.quadraticCurveTo(x - 2, y - 1.5, x, y); ctx.quadraticCurveTo(x + 2, y - 1.5, x + 6, y - f); ctx.stroke() }
}
/** How hard it rains, by Xiaomi's weather types: from light rain to a downpour. */
const POUR = { 4: 1, 5: 1, 6: .85, 7: .9, 8: .6, 9: .8, 10: .55, 11: .3, 12: .3, 22: .9, 25: .3 };
/** Three curtains of rain, the far ones finer, slower and paler; the wind of a storm comes in gusts. */
function rain(t, hard, storm) {
  const wind = storm ? .3 + .12 * Math.sin(t * .7) + .06 * Math.sin(t * 1.9) : .05 + .02 * Math.sin(t * .4);
  const veil = ctx.createLinearGradient(0, 170, 0, 330); veil.addColorStop(0, 'rgba(190,204,220,0)'); veil.addColorStop(1, 'rgba(190,204,220,' + .22 * hard * (.4 + .6 * light) + ')'); ctx.fillStyle = veil; ctx.fillRect(0, 170, W, 160);
  for (const [n, long, speed, width, alpha, salt] of [[190, 13, 520, .8, .24, 0], [130, 26, 860, 1.2, .34, 400], [60, 48, 1300, 1.8, .4, 800]]) {
    ctx.strokeStyle = 'rgba(214,226,242,' + alpha * (.65 + .35 * light) + ')'; ctx.lineWidth = width; ctx.beginPath();
    for (let i = 0, tall = H + long, l = long * (.6 + .5 * hard); i < n * hard; i++) {
      const c = t * speed * (.85 + .3 * hash(i + salt)) / tall + hash(i * 3 + salt), k = Math.floor(c), y = (c - k) * tall, x = hash(i * 17 + k % 1e4 * 7.3 + salt) * (W + 260) - 20 - y * wind;
      ctx.moveTo(x, y); ctx.lineTo(x + l * wind, y - l);
    }
    ctx.stroke();
  }
}
function splashes(t, n) {
  ctx.lineWidth = 1;
  for (let i = 0; i < n; i++) { const c = t * 1.7 + hash(i) * 9, k = Math.floor(c), p = c - k, x = hash(i * 31 + k * 7.3) * W, street = i % 3, y = street ? 548 + hash(i * 17 + k * 3.1) * 44 : 312 + hash(i * 13 + k * 5.7) * 200; ctx.strokeStyle = 'rgba(225,236,250,' + (.5 * (1 - p)).toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(x, y, 1 + p * 9, .5 + p * 2.8, 0, 0, TAU); ctx.stroke() }
}

// --- a touch lets a sentence rise from the city like smoke ---
// From one hour to another, on which days or in which weather, what the city says to whoever touches it.
const SAYINGS = [
  [0, 4, '', 'Khuya rồi, gác lại hết, ngủ thôi'], [0, 4, '', 'Có gì mà nghĩ hoài vậy? Mai tính nha'], [0, 4, '', 'Đèn phố vẫn thức cùng bạn đây'], [0, 3.5, '', 'Thành phố ngủ rồi, còn mình bạn thức'],
  [3.5, 5.5, '', 'Sài Gòn còn mơ, bạn dậy sớm ghê'], [3.5, 5.5, '', 'Nghe không? Tiếng chổi tre đầu ngày'], [4, 5.5, '', 'Trời sắp sáng rồi đó'],
  [5.5, 8, '', 'Thành phố vừa mở mắt, chào bạn!'], [5, 9, '', 'Ngày mới rồi, nhẹ nhàng thôi nha'], [5, 8.5, '', 'Thơm mùi cà phê đầu hẻm chưa?'], [5.8, 7.5, 'c', 'Nắng mới lên kìa, hít một hơi thật sâu'],
  [6.5, 9, 'w', 'Đường đông, mà đi đâu vội vậy?'], [6.5, 9, '', 'Ăn sáng chưa? Đừng để bụng đói nha'], [7, 11, 'w', 'Hôm nay rồi cũng sẽ ổn thôi'],
  [7, 11, 's', 'Chủ nhật mà, cứ thong thả thôi'], [7, 17, 's', 'Hôm nay không ai hối bạn hết'], [8, 22, 'e', 'Cuối tuần rồi, thương mình chút đi'], [8, 21, '', 'Hôm nào rảnh, gọi về nhà một cuộc nha'],
  [8.5, 11.5, '', 'Bạn đang làm tốt lắm rồi đó'], [8.5, 17, '', 'Mệt thì ngó ra sông một chút'],
  [11, 13, '', 'Cơm trưa chưa? Ăn cho ngon nha'], [11.5, 13.5, '', 'Nghỉ tay chút đi, việc còn đó mà'], [12, 14, '', 'Chợp mắt một lát, không ai la đâu'],
  [13.5, 16, '', 'Buồn ngủ hả? Cà phê sữa đá nha'], [13.5, 16.5, '', 'Chiều trôi chậm, mình cũng chậm thôi'], [14.5, 17, 'f', 'Ráng chút nữa là được về rồi'], [13, 17, 's', 'Chiều Chủ nhật, lười chút cũng được'],
  [16, 18.5, 'd', 'Gió sông lên rồi, mát ghê'], [17.2, 18, 'c', 'Hoàng hôn kìa, đứng lại ngắm chút đi'], [16.8, 18.5, 'f', 'Tan tầm rồi, bỏ việc lại đó nha'], [17, 19.5, 'w', 'Về thôi, hôm nay vậy là đủ rồi'],
  [17, 19.5, '', 'Nhà ai nấu gì mà thơm quá'], [18, 21, '', 'Đèn lên rồi, thành phố đẹp ha'], [18, 20, '', 'Bữa tối ngon miệng nha'],
  [19, 23, '', 'Hôm nay của bạn thế nào?'], [19, 23, '', 'Bạn đã cố gắng nhiều rồi đó'], [19.5, 22.5, '', 'Đang nhớ ai thì nhắn đi'],
  [21, 24, '', 'Muộn rồi, về cẩn thận nha'], [21, 24, '', 'Chuyện hôm nay để hôm nay thôi'], [22, 24, '', 'Ngủ ngon nha, mai lại là ngày mới'], [22, 24, '', 'Phố vắng dần, nghe lòng nhẹ hơn'], [21, 24, 's', 'Mai thứ Hai rồi, ngủ sớm nha'],
  [5, 22, 'r', 'Mưa rồi, ghé vào trú chút nha'], [5, 22, 'r', 'Mưa Sài Gòn mà, lát là tạnh thôi'], [5, 22, 'r', 'Có áo mưa chưa? Đừng để ướt nha'], [7, 24, 'r', 'Mưa thế này, tự nhiên nhớ ai ghê'],
  [21, 24, 'r', 'Mưa rơi ngoài hiên, ngủ cho ngon'], [0, 5, 'r', 'Mưa rơi ngoài hiên, ngủ cho ngon'],
  [0, 4, 'c', 'Nằm xuống đi, trăng canh cho rồi'], [0, 4, '', 'Mì khuya hả? Ăn rồi ngủ nha'], [0, 4.5, '', 'Đêm yên rồi, lòng cũng yên nha'], [2, 5, '', 'Chợ đầu mối sáng đèn rồi đó'], [3.5, 5.5, '', 'Nồi phở đầu ngày vừa sôi kìa'],
  [5, 7.5, '', 'Chim gọi rồi, vươn vai cái nào'], [5.5, 8, '', 'Ổ bánh mì nóng giòn chờ bạn đó'], [5.5, 9, '', 'Uống miếng nước rồi hẵng chạy'], [6, 9, '', 'Sáng nay bạn cười chưa?'], [6, 9, 'c', 'Trời trong ghê, như mới giặt xong'],
  [6, 10, 'j', 'Kẹt xe rồi, nghe bài nhạc đi bạn'], [6, 10, 'j', 'Trễ chút cũng được, miễn bình an'], [7, 10, 'w', 'Bớt một tiếng còi, phố hiền thêm chút'], [7, 11, 'e', 'Ly cà phê này uống chậm thôi nha'], [8, 11, '', 'Làm từ từ, từng việc một thôi'],
  [8, 12, '', 'Hít vô, thở ra, nhẹ hơn chưa?'], [9, 11.5, '', 'Ghế nhựa còn trống, ngồi chơi chút'], [9, 16, '', 'Lục bình trôi hoài mà có vội đâu'], [9, 17, '', 'Bạn giỏi hơn bạn nghĩ nhiều đó'], [10, 15, 'c', 'Nắng gắt lắm, nhớ đội nón nha'], [10, 16, 'c', 'Kiếm bóng mát đứng chút đi bạn'],
  [11, 13.5, '', 'Nay ăn gì? Cơm tấm sườn bì nha'], [11.5, 14, '', 'Trà đá miễn phí, lòng tốt cũng vậy'], [12, 14, '', 'Gục xuống bàn năm phút cũng được'], [13, 16, '', 'Võng đong đưa, nắng cũng thiu thiu'],
  [14, 17, '', 'Ly chè mát lạnh không? Tự thưởng đi'], [15, 18, 'f', 'Tụi nhỏ tan trường, ồn mà vui ghê'], [15, 20.5, '', 'Cá viên chiên nóng nè, ăn không?'], [15.5, 18, 'd', 'Diều lên rồi kìa, ngó lên chút đi'],
  [16, 20, 'j', 'Kẹt cứng, mà ai cũng đang về nhà'], [16, 20, 'j', 'Kẹt xe thôi, đừng kẹt trong lòng'], [16, 20, 'j', 'Đeo khẩu trang vô, khói dữ lắm'], [17, 19, 'f', 'Cởi cái mệt ra, để ngoài cửa nha'], [17, 20, '', 'Ba mẹ ăn cơm chưa? Hỏi thử đi'], [17, 18.5, 'c', 'Mây hồng rồi, chụp một tấm nha'],
  [18, 23.5, '', 'Cốc cốc, hủ tiếu gõ tới rồi nè'], [18.5, 23, '', 'Tô hủ tiếu khói bay, ấm bụng ghê'], [18, 22, '', 'Gió sông thổi, thả lỏng vai ra đi'], [19, 22, 'e', 'Tối cuối tuần, rủ ai đi dạo không?'], [19, 23.5, '', 'Mấy chuyện nhỏ, thôi bỏ qua nha'],
  [19, 23, '', 'Cảm ơn bạn đã ráng tới giờ này'], [20, 23, 'd', 'Ngồi vỉa hè ngắm phố, vậy là vui'], [20, 24, '', 'Cất điện thoại chút, nhìn trời đi'], [20, 24, 'c', 'Đêm nay có sao đó, thấy không?'], [21, 24, '', 'Thương người ta, nhớ thương cả mình'], [22, 24, '', 'Tắt đèn đi, giấc mơ đang đợi đó'],
  [5, 22, 'r', 'Tấp vô mái hiên, đợi chút nha'], [10, 22, 'r', 'Mưa vầy mà có tô mì nóng thì…'], [5, 24, 'r', 'Nghe mưa gõ mái tôn, dễ chịu ghê'], [16, 20, 'r', 'Về trễ chút cũng được, đường trơn lắm'],
  [18, 22.5, 'p', 'Nhảy theo đi, không ai cười đâu'], [18, 22.5, 'p', 'Phố vui quá, ra đây với mọi người đi'], [18, 22.5, 'p', 'Nghe hát một bài rồi hẵng về nha'],
];
// While a connected device is nearly empty, every other touch of the sky says so: headphones first, then anything else.
const LOW = [['Tai nghe sắp ngủ rồi, sạc chút nha', 'Tai nghe đói pin rồi kìa bạn'], ['Thiết bị sắp hết pin, sạc chút nha', 'Đồ Bluetooth đói pin rồi kìa bạn']].map(l => l.map(s => [0, 24, '', s]));
const fits = (when, kind) => !when || { w: sunday < 1, f: !sunday, s: sunday === 1, e: sunday > 0, r: kind === 3 || kind === 4, d: kind < 3, c: !kind, p: festive(kind), j: rushing(clock) }[when];
let smoke = [], finger = null, said = '';
function say(x, now, kind, lines = SAYINGS) {
  const all = lines.filter(([from, to, when]) => clock >= from && clock < to && fits(when, kind)).map(s => s[3]), other = all.filter(s => s !== said);
  said = pick(other.length ? other : all, Math.random());
  // A long one has two rows.
  font(); const rows = said.split('\n').map(row => [...row].map(c => [c, ctx.measureText(c).width || 14])), wide = rows.map(row => sum(row.map(l => l[1]))), half = Math.max(...wide) / 2;
  const middle = Math.max(328 + half, Math.min(944 - half, isFinite(x) ? x : 636)), count = sum(rows.map(row => row.length)); let i = 0;
  hush(now); smoke.push({ now, end: 0, letters: rows.flatMap((row, n) => { let left = middle - wide[n] / 2; return row.map(([c, w]) => [c, (left += w) - w / 2, i++ / count, n * 33]) }) });
}
function hush(now) { for (const s of smoke) s.end = s.end || now }
function font() { ctx.font = '600 27px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle' }
/** It stands in the row of the date, which card.py hides for as long, and is gone before it reaches the clock. */
function rise(now) {
  smoke = smoke.filter(s => now - s.now < 6 && (!s.end || now - s.end < .35));
  if (!smoke.length) return;
  ctx.save(); font();
  for (const s of smoke) for (const [c, x, part, below] of s.letters) {
    const age = now - s.now - part * .6, go = Math.max(0, age - 2), alpha = clamp(age / .5) * clamp(1 - go / 2.8) * (s.end ? clamp(1 - (now - s.end) / .35) : 1);
    if (alpha < .01) continue;
    ctx.save();
    ctx.translate(x + Math.sin(age * 1.1 + part * 12) * go * 3.2 + (part - .5) * go * 26, 160 + below - 8 * clamp(age / .8) - go * 7 - go * go * 1.6);
    ctx.rotate(Math.sin(age + part * 17) * go * .05); ctx.scale(1 + go * .07, 1 + go * .07);
    ctx.fillStyle = '#ffffff'; ctx.globalAlpha = alpha * .16;
    if (go) for (const [dx, dy] of [[-2, 1], [2, -1], [0, -3], [1, 3]]) ctx.fillText(c, dx * go, dy * go);
    ctx.fillStyle = '#121a40'; ctx.globalAlpha = alpha * .4; ctx.fillText(c, 1, 1.6);
    ctx.fillStyle = '#ffffff'; ctx.globalAlpha = alpha; ctx.fillText(c, 0, 0);
    ctx.restore();
  }
  ctx.restore();
}
// --- a touch of a shop: it does something and its owner says something ---
const LASTS = 3; // seconds
/** What comes up over the roof after [a] seconds, drawn around 0,0. */
function pop(x, y, a, draw) {
  const up = 1 - Math.pow(1 - clamp(a / .35), 3), size = (.4 + .6 * up) * (1 + .18 * Math.sin(a * 13) * Math.exp(-a * 4)) * 1.5;
  at(x, y + 16 * (1 - up), size, 1, () => { ctx.globalAlpha = clamp((LASTS - a) / .35); draw() });
}
/** A glass, [full] from 0 to 1. */
function glassOf(color, full) { shape('rgba(235,245,250,.5)', -5, -8, 5, -8, 3.8, 8, -3.8, 8); const y = 7.4 - 14 * full, w = 3.8 + (8 - y) / 16 * 1.1; shape(color, -w, y, w, y, 3.6, 7.4, -3.6, 7.4); line('rgba(255,255,255,.7)', 1, -5, -8, -3.8, 8, 3.8, 8, 5, -8) }
// From where to where it can be touched, what it does [a] seconds after that, and where its tables start.
const SHOPS = {
  bread: [-20, 46, (a, t) => { steam(13, -58, t, 6, .5 * clamp(LASTS - a)); pop(13, -62, a, () => { ctx.rotate(-.18); line('#6FB04A', 3, -8, -3, 8, -3); line('#D9924A', 7.5, -9, 0, 9, 0); for (const x of [-6, 0, 6]) line('#F6D29A', 1.5, x - 1.5, -2.2, x + 1.5, 1.4) }) }],
  coffee: [-20, 46, a => pop(13, -64, a, () => { ctx.rotate(Math.sin(a * 24) * .16 * clamp(2 - a)); line('#E0352B', 1.4, 1, 3, 5, -13); glassOf('#8A5A34', .8); for (let i = 0; i < 3; i++) { ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(-3.4 + i * 2.3, -3.6 + i % 2 * 3 + Math.sin(a * 24 + i * 2) * 1.3 * clamp(2 - a), 2.5, 2.5) } }), 66],
  cane: [-20, 46, a => pop(11, -64, a, () => {
    const in_ = clamp(a / 2), x = -22 + in_ * 20; if (in_ < 1) line('#B9C94A', 2.6, x, 0, -4, 0);
    for (const y of [-4.6, 4.6]) { dot('#8C93A3', -6, y, 4.2); const b = a * 9 * Math.sign(y); line('#E6ECF0', 1.3, -6 - Math.cos(b) * 3, y - Math.sin(b) * 3, -6 + Math.cos(b) * 3, y + Math.sin(b) * 3) }
    if (in_ < 1) line('#C9DB5A', 1.2, -1, 1, 6, -6 + in_); ctx.translate(9, 1); glassOf('#C2D65A', .15 + .75 * in_);
  })],
  noodles: [-22, 70, (a, t) => {
    steam(44, -40, t * 1.6, 9, .6 * clamp(LASTS - a)); const p = clamp(a / 1.3); // the lid jumps off the pot
    if (p < 1) at(44 + p * 5, -36 - Math.sin(p * Math.PI) * 34, 1, 1, () => { ctx.rotate(p * TAU); line('#E6ECF0', 2.6, -10, 0, 10, 0); dot('#8C93A3', 0, -2, 1.8) });
    pop(14, -66, a, () => { for (let i = 0; i < 4; i++) line('#F0D27A', 1.6, -6 + i * 3.4, -1, -4.5 + i * 3.4, -4.5 - i % 2); for (const x of [-4, 1, 5]) dot('#6FB04A', x, -3.4, 1.3); dot('#C9682B', 3, -3.5, 1.8); shape('#F7F3EA', -10, -1.5, 10, -1.5, 5, 7, -5, 7); line('#C5281F', 1.2, -8, 1.2, 8, 1.2) });
  }, 88],
  skewers: [-36, 122, a => {
    for (let i = 0; i < 9; i++) { const p = (a * 1.5 + i / 9) % 1; ctx.globalAlpha = clamp((LASTS - a) / .4); dot(i % 2 ? '#FFD98A' : '#F0A03A', 13 + (i - 4) * 5 * p, -25 - (16 + i % 3 * 7) * 4 * p * (1 - p), 1.7) } ctx.globalAlpha = 1;
    pop(46, -70, a, () => { for (const r of [-1, 1]) { ctx.save(); ctx.translate(r * 7, 0); ctx.rotate(r * .3 + Math.sin(a * 6) * .08); line('#D9B97A', 1.3, 0, 11, 0, -10); [-7, -2, 3].forEach((y, i) => dot(['#E0913A', '#C9682B', '#F0B45A'][i], 0, y, 2.9)); ctx.restore() } });
  }],
  flowers: [-46, 33, a => {
    for (let i = 0; i < 26; i++) { // mostly upwards, clear of the bunches
      const way = -Math.PI * (hash(i) * 1.2 - .1), far = (44 + 34 * hash(i + 40)) * (1 - Math.exp(-a * 3));
      ctx.globalAlpha = clamp((LASTS - a) / 1.2); ctx.fillStyle = ['#FF8FB8', '#FFD0DE', '#FFC93A', '#F0527E', '#C58BE8'][i % 5]; ctx.beginPath();
      ctx.ellipse(8 + Math.cos(way) * far + Math.sin(a * 3 + i) * 4, -46 + Math.sin(way) * far * .8 + a * a * 6, 4.6, 2.5, a * 2.5 + i, 0, TAU); ctx.fill();
    } ctx.globalAlpha = 1;
  }],
  lanterns: [-56, 58, (a, t) => {
    LANTERNS.forEach(([x, y, size], i) => { if ((Math.floor(a * 7) + i) % 2) dot('rgba(255,240,170,' + (.5 * clamp(LASTS - a)).toFixed(3) + ')', x, y, size * 1.9) });
    const go = clamp(a / .4) * clamp((LASTS - a) / .4); for (const s of [0, 2.1, 4.2]) { ctx.globalAlpha = go; ufo(9 + Math.cos(a * 4 + s) * 52, -58 + Math.sin(a * 4 + s) * 15 - go * 8, t) } ctx.globalAlpha = 1;
  }],
  takeaway: [-10, 74, a => pop(25, -80, a, () => {
    const g = clamp((a - .3) / 1.1); shape('#5A3420', -6, -4, 6, -4, 4.4, 9, -4.4, 9); line('#FFF6E4', 4, -4.5, -5, 4.5, -5); for (const [x, y, r] of [[-3, -7, 3], [3, -7.4, 3.2], [0, -10, 3.4]]) dot('#FFF6E4', x, y, r * g);
    [-4.6, -.5, 3.8].forEach((x, i) => line('#FFF6E4', 2.4, x, -4, x, -4 + (4 + i * 2) * g));
  })],
  sweeper: [-14, 32, a => { for (let i = 0; i < 12; i++) { const b = a * 4 + i * .9, r = 8 + i * 2.2; ctx.globalAlpha = clamp((LASTS - a) / .6) * clamp(a / .3); ctx.fillStyle = ['#C9A03A', '#8FA64A', '#B9683A'][i % 3]; ctx.beginPath(); ctx.ellipse(18 + Math.cos(b) * r, -6 - i * 3.4 * clamp(a / 1.2) + Math.sin(b) * 3, 3.4, 1.6, b, 0, TAU); ctx.fill() } ctx.globalAlpha = 1 }],
  taichi: [-20, 20, a => { ctx.lineWidth = 1.6; for (let i = 0; i < 3; i++) { const p = a / LASTS * 1.6 - i * .3; if (p <= 0 || p >= 1) continue; ctx.strokeStyle = 'rgba(255,250,225,' + (.75 * (1 - p)).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(0, -28, 12 + p * 34, 0, TAU); ctx.stroke() } }],
  band: [-46, 46, (a, t) => { for (let i = 0; i < 12; i++) { const p = clamp(a / LASTS * 1.3 - i * .025), b = -Math.PI * (i + .5) / 12, x = Math.cos(b) * p * 84, y = -38 + Math.sin(b) * p * 60 + Math.sin(t * 6 + i) * 2; if (p >= 1) continue; ctx.globalAlpha = clamp((1 - p) * 2); dot(LEDS[i % 5], x, y, 3.2); line(LEDS[i % 5], 1.5, x + 2.7, y, x + 2.7, y - 11, x + 7, y - 8) } ctx.globalAlpha = 1 }],
  dancers: [-44, 44, a => { for (let i = 0; i < 5; i++) { const b = Math.sin(a * 5 + i * 1.3) * 34; ctx.globalAlpha = .34 * clamp(a / .2) * clamp((LASTS - a) / .4); shape(LEDS[(i + Math.floor(a * 5)) % 5], -28 + i * 14, -72, b + i * 6 - 24, 2, b + i * 6 + 2, 2) } ctx.globalAlpha = 1 }],
  toys: [-52, 34, a => { for (let i = 0; i < 8; i++) { const y = -62 - a * (24 + i % 4 * 9), x = 13 + (i - 3.5) * 5 * (1 + a * .5) + Math.sin(a * 2 + i) * 4; ctx.globalAlpha = clamp((LASTS - a) / 1.2); line('rgba(220,226,240,.6)', .7, x, y + 6, x - 1, y + 18); dot(LEDS[i % 5], x, y, 6.4); dot('rgba(255,255,255,.6)', x - 2, y - 2, 1.6) } ctx.globalAlpha = 1 }],
};
// As in SAYINGS: from, to, when, what. The last one is for whoever touches a third time.
const TALK = {
  bread: [[0, 24, '', 'Ổ đặc biệt, nhiều ớt không cưng?'], [0, 24, '', 'Bánh mới ra lò, giòn rụm nè'], [0, 24, '', 'Pa-tê nhà làm, ăn là ghiền'], [4, 9, '', 'Ăn sáng chưa? Làm ổ cho ấm bụng nha'], [18, 24, '', 'Ổ cuối ngày, thêm chả cho bạn đó'], [0, 24, 'r', 'Mưa vầy, ổ bánh nóng là hết sẩy'], [0, 24, '', 'Sờ hoài nguội hết bánh, mua đi chớ!']],
  coffee: [[0, 24, '', 'Sữa đá như cũ hả?'], [0, 24, '', 'Ngồi đi, ghế nhựa mà êm lắm'], [0, 24, '', 'Đen đá hay bạc xỉu nè?'], [4, 9, '', 'Ly đầu ngày, uống vô tỉnh liền'], [13, 17, '', 'Buồn ngủ hả? Pha đậm cho nha'], [0, 24, 'r', 'Ngồi trong mái nè, mưa chưa tạnh đâu'], [0, 24, '', 'Lắc nữa là tan hết đá đó nha!']],
  cane: [[0, 24, '', 'Thêm miếng tắc cho thơm nha'], [0, 24, '', 'Ép liền tay, mát tới ruột luôn'], [0, 24, '', 'Ít đá hay nhiều đá nè?'], [10, 16, 'c', 'Nắng gắt vầy phải làm một ly thôi'], [0, 24, 'r', 'Mưa thì uống ít đá nha'], [0, 24, '', 'Từ từ, máy ép không kịp nè!']],
  noodles: [[0, 24, '', 'Tô này nhiều hành nè'], [0, 24, '', 'Hủ tiếu khô hay nước đây bạn?'], [0, 24, '', 'Nước lèo hầm từ trưa, ngọt xương lắm'], [21, 24, '', 'Khuya rồi, ăn tô cho ấm rồi về ngủ'], [0, 24, 'r', 'Mưa mà có tô nóng là nhất rồi'], [0, 24, '', 'Mở nắp hoài, bay hết mùi thơm rồi!']],
  skewers: [[0, 24, '', 'Coi chừng nóng nha con'], [0, 24, '', 'Tương ớt hay tương đen nè?'], [0, 24, '', 'Cá viên, bò viên, lấy mấy xiên?'], [15, 18.5, 'f', 'Tan học rồi hả? Lại đây ăn nè'], [0, 24, 'r', 'Đứng sát vô dù kẻo ướt nha'], [0, 24, '', 'Chọc hoài, văng dầu bây giờ!']],
  flowers: [[0, 24, '', 'Mua tặng ai, hay tặng mình?'], [0, 24, '', 'Hoa mới về sáng nay, tươi lắm'], [0, 24, '', 'Một bó nhỏ thôi cũng đủ vui rồi'], [0, 24, 'e', 'Cuối tuần, cắm bình hoa cho nhà vui'], [0, 24, 'r', 'Hoa gặp mưa còn tươi hơn đó'], [0, 24, '', 'Đâu ai mà giận một nhành bông\nđâu đúng hông nè?'], [0, 24, '', 'Rụng hết cánh hoa của tui rồi!']],
  lanterns: [[0, 24, '', 'Bay cao chưa kìa!'], [0, 24, '', 'Lồng đèn Hội An, sáng cả góc phố'], [0, 24, '', 'Bạn thích đèn sao hay đèn tròn?'], [0, 24, 'e', 'Tối cuối tuần, dắt tụi nhỏ ra chơi đi'], [0, 24, '', 'Bay nữa là lạc qua Thủ Thiêm luôn!']],
  takeaway: [[0, 24, '', 'Mặn mặn vậy mới ghiền'], [0, 24, '', 'Khuấy đều lên rồi hẵng uống nha'], [0, 24, '', 'Lớp kem này đánh tay đó'], [4, 9, '', 'Mang đi hả? Có liền, khỏi trễ làm'], [19, 24, '', 'Tối rồi, pha nhạt cho dễ ngủ nha'], [0, 24, 'r', 'Đậy nắp kỹ rồi, khỏi lo mưa'], [0, 24, '', 'Kem tràn hết ly rồi nè!']],
  sweeper: [[0, 24, '', 'Khuya vậy mà chưa ngủ hả bạn?'], [0, 24, '', 'Quét xong khúc này là phố sạch rồi'], [0, 24, '', 'Bỏ rác đúng chỗ là thương tui rồi đó'], [3, 5, '', 'Trời gần sáng, tui cũng sắp về'], [0, 24, '', 'Lá mới gom mà, bay hết trơn!']],
  taichi: [[0, 24, '', 'Hít sâu… thở ra… chậm thôi'], [0, 24, '', 'Vai thả lỏng, lưng thẳng nha'], [0, 24, '', 'Sáng nào cũng tập, khỏe re'], [0, 24, '', 'Tịnh tâm, đừng chọc nữa nha!']],
  band: [[0, 24, '', 'Bài này tặng riêng bạn đó!'], [0, 24, '', 'Muốn nghe bài gì, nói đi nè'], [0, 24, '', 'Hát chung với tụi mình đi!'], [0, 24, '', 'Yêu cầu dữ vậy, cho nghỉ hơi chút!']],
  dancers: [[0, 24, '', 'Lên nhạc! Vô đây nhảy luôn'], [0, 24, '', 'Năm, sáu, bảy, tám!'], [0, 24, '', 'Vỗ tay cái coi nào!'], [0, 24, '', 'Xoay nữa là chóng mặt thiệt đó!']],
  toys: [[0, 24, '', 'Bong bóng nè, màu nào cũng có'], [0, 24, '', 'Bắn lên cao, xoay tít luôn nha'], [0, 24, '', 'Mua cho bé nhà mình một cái đi'], [0, 24, '', 'Bay hết bong bóng của tui rồi!']],
};
let touched = null;
/** The shop under the finger, or next to it: the shops are small and a finger is not. */
function shopAt(x, y, kind) {
  if (y < 506) return;
  let best, least = 9;
  for (const [left, , who, guests] of settled(kind)) {
    const [from, to, , tables] = SHOPS[who], a = left + from * .94, b = left + (guests && tables ? tables + Math.ceil(guests / 2) * 56 - 15 : to) * .94, off = Math.abs(x - (a + b) / 2), half = (b - a) / 2;
    if (off <= half + 24 && off / half < least) { least = off / half; best = { who, x: left } }
  }
  return best;
}
/** Every third touch in a row gets the last sentence. */
function visit(shop, x, now, kind) {
  const again = touched && touched.who === shop.who && touched.x === shop.x && now - touched.now < 8 ? touched.times + 1 : 1, lines = TALK[shop.who];
  touched = { ...shop, now, times: again };
  say(x, now, kind, again % 3 ? lines.slice(0, -1) : lines.slice(-1));
}

/** Where card.py has something of its own to touch: the weather, the hours when they are out, the events, and an order that is open. */
const taken = (x, y) => x > 630 && y < 122 || x > 316 && (y > 262 && y < 506 || (host('rear_open', 0) || host('rear_show', 0)) && y > 156 && y < 260);
canvas.addEventListener('pointerdown', e => {
  if (taken(e.clientX, e.clientY)) return; finger = [e.clientX, e.clientY];
  const now = Date.now() / 1000, kind = host('sky_kind', 0), shop = shopAt(e.clientX, e.clientY, kind); if (shop) visit(shop, e.clientX, now, kind); else { const low = LOW[host('rear_low', 0) - 1]; say(e.clientX, now, kind, low && !low.some(l => l[3] === said) ? low : SAYINGS) }
});
canvas.addEventListener('pointermove', e => { if (finger && Math.hypot(e.clientX - finger[0], e.clientY - finger[1]) > 24) { finger = touched = null; hush(Date.now() / 1000) } }); // a swipe

function frame(ms) {
  const seconds = (ms === undefined ? Date.now() : ms) / 1000, t = seconds % 86400, turn = host('sky_turn', 12), kind = host('sky_kind', 0), weekday = host('sky_weekday', 2);
  clock = host('sky_now', turn * 60) / 60 % 24; sunday = weekday === 1 ? 1 : weekday === 7 ? .5 : 0;
  const now = clamp(Math.min((turn - 5.2) / 1.8, (18.7 - turn) / 1.8)) * (kind === 4 ? .75 : 1);
  if (Math.abs(now - light) > .004) { light = now; tones = {} }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  river(t, kind); boats(t, turn, kind);
  if (kind < 3 && turn > 5.4 && turn < 18.2) birds(t);
  const wet = kind === 3 || kind === 4, hard = POUR[host('sky_type', -1)] || (kind === 4 ? .9 : .6); if (wet) splashes(t, Math.round(12 + 60 * hard));
  const party = festive(kind); if (party) walk(seconds, kind); // behind the backs of the audience
  for (const [x, draw, who] of settled(kind)) {
    const a = touched && touched.who === who && touched.x === x ? seconds - touched.now : LASTS; // it shakes a little under the finger
    at(x, party ? WALK + 4 : WALK, .94 * (1 + .07 * Math.sin(a * 18) * Math.exp(-a * 6)), 1, () => { draw(t); if (a < LASTS) SHOPS[who][2](a, t) });
  }
  if (!party) walk(seconds, kind);
  drive(seconds, kind);
  if (wet) rain(t, hard, kind === 4);
  rise(seconds);
}
function loop() { frame(Date.now()); requestAnimationFrame(loop) }
frame(Date.now());
requestAnimationFrame(loop);
