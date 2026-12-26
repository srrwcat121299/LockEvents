// What moves in front of the city: river, birds and the people on the quay, by the hour and the weather. It runs in the
// card (JsCanvas) and gets sky_turn, sky_kind, rear_event_count and CARDS (where the events are, card.py) from it. A frame starts empty and see-through: no clearRect
// here, it would also wipe out the city below.
const ctx = document.getElementById('c').getContext('2d');
const W = 976, H = 596, WALK = 573, ROAD = 591, TAU = Math.PI * 2;
const host = (name, other) => { const v = typeof data !== 'undefined' && data ? Number(data[name]) : NaN; return isFinite(v) ? v : other };
const clamp = v => Math.max(0, Math.min(1, v)), hash = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) };

// --- colours: by night everything turns towards the blue of the river ---
let light = 1, tones = {};
function tone(hex) {
  if (!tones[hex]) {
    const k = .48 * (1 - light), n = [16, 20, 46], c = [1, 3, 5].map((p, i) => Math.round(parseInt(hex.substr(p, 2), 16) * (1 - k) + n[i] * k));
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
/** [o]: top, legs, hat, umbrella, dress (ao dai), pole (street vendor), balloon, bag, lean, still. */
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
  head(1 + lean * 10, -42, o.hat);
  if (o.umbrella) { limb(lean * 6, -34, 1.1, 2.4, 6, 6, tone(o.top), 3.2); umbrella(9 + lean * 5, -34, o.umbrella) }
  else if (o.pole) {
    const b = Math.sin(step * 2) * 1.2; line(tone('#8A6238'), 2, -25, -34 + b, 0, -38, 25, -34 + b);
    for (const s of [-24, 24]) { line(tone('#8A6238'), .8, s, -34 + b, s - 6, -15 + b); line(tone('#8A6238'), .8, s, -34 + b, s + 6, -15 + b); shape(tone('#B98A4E'), s - 8, -15 + b, s + 8, -15 + b, s + 6, -8 + b, s - 6, -8 + b); for (const f of [-4, 0, 4]) dot(tone(s < 0 ? '#F2A33A' : '#6FB04A'), s + f, -16 + b, 2.8) }
    limb(0, -34, .9, 2.6, 6, 6, tone(o.top), 3.2);
  } else arm(Math.PI);
  if (o.balloon) { const s = Math.sin(step * .5) * 2; line(tone('#C9CEDA'), .7, 7, -26, 8 - s, -54); dot(tone(o.balloon), 8 - s, -61, 7.5) }
}
function seated(top, hat, t) {
  shape(tone('#D8453B'), -6, -9, 6, -9, 7, 0, -7, 0);
  line(tone('#39425C'), 4.2, 0, -11, 9, -11, 9.5, -1); line(tone(top), 9, 0, -12, 0, -21); head(1, -30, hat);
  const sip = Math.max(0, Math.sin(t * .8)) * 6; line(tone(top), 3, 1, -21, 7, -17, 10, -17 - sip);
}
function wheel(x, r, turn) { ctx.strokeStyle = tone('#23262F'); ctx.lineWidth = r > 8 ? 1.6 : 3; ctx.beginPath(); ctx.arc(x, -r, r, 0, TAU); ctx.stroke(); const a = Math.cos(turn) * r * .8, b = Math.sin(turn) * r * .8; line(tone('#8C93A3'), 1, x - a, -r - b, x + a, -r + b) }
function beam() { if (light > .55) return; const g = ctx.createLinearGradient(20, 0, 92, 0); g.addColorStop(0, 'rgba(255,236,180,.5)'); g.addColorStop(1, 'rgba(255,236,180,0)'); shape(g, 20, -20, 92, -26, 92, 0); dot('#FFF4D0', 20, -20, 2.4); dot('#FF4B3E', -23, -17, 1.9) }
/** [o]: paint, top, helmet, second (rider behind), coat (rain cape), box (delivery). */
function motorbike(o, t) {
  wheel(-15, 7.5, t * 14); wheel(16, 7.5, t * 14);
  shape(tone(o.paint), -23, -17, -4, -19, 2, -10, 9, -10, 12, -25, 17, -24, 16, -8, -12, -7); line(tone('#23262F'), 4, -20, -19, -3, -20); line(tone('#23262F'), 2, 13, -25, 10, -29);
  if (o.box) { ctx.fillStyle = tone(o.box); ctx.fillRect(-27, -35, 15, 14) }
  const riders = o.second ? [[-13, o.second], [-3, o]] : [[-5, o]];
  for (const [x, r] of riders) {
    line(tone('#39425C'), 4.4, x, -21, x + 9, -18, x + 8, -8); line(tone(r.top), 9, x, -23, x + 2, -33);
    if (!o.coat) line(tone(r.top), 3.2, x + 2, -33, x + 8, -27, r === o ? 11 : x + 11, r === o ? -29 : -28);
    dot(tone(SKIN), x + 4.5, -41, 4.5); ctx.fillStyle = tone(r.helmet); ctx.beginPath(); ctx.arc(x + 3.8, -42, 5.8, Math.PI * .85, TAU * 1.02); ctx.fill();
  }
  if (o.coat) { const f = Math.sin(t * 13) * 2.2, g = Math.cos(t * 11) * 2; shape(tone(o.coat), -4, -37, 2, -37, 17, -27, 18, -13, 3, -16, -8, -11 + g, -30, -14 + f, -29, -20 + g, -12, -29) }
  beam();
}
function bicycle(o, t) {
  wheel(-13, 9, t * 6); wheel(14, 9, t * 6); line(tone('#4C8C7A'), 1.8, -13, -9, -6, -21, 9, -22, 1, -8, -13, -9); line(tone('#4C8C7A'), 1.8, 14, -9, 9, -26, 13, -27);
  const a = t * 6; line(tone(o.legs), 3.8, -6, -25, 2, -18 + Math.sin(a) * 3, 1 + Math.cos(a) * 3, -7 + Math.sin(a) * 3); line(tone(o.top), 8.4, -5, -27, -1, -37); line(tone(o.top), 3, -1, -36, 6, -30, 11, -28); head(2, -45, o.hat);
}
/** The stall, with its cook and guests; [kind] coffee, soup or bread. */
function stall(kind, wet, guests, t) {
  const roof = wet ? '#3F78B8' : { coffee: '#C8503E', soup: '#C8503E', bread: '#E0A33C' }[kind], lamp = light < .6;
  if (lamp) { const g = ctx.createRadialGradient(0, -34, 0, 0, -34, 74); g.addColorStop(0, 'rgba(255,205,120,.42)'); g.addColorStop(1, 'rgba(255,205,120,0)'); ctx.fillStyle = g; ctx.fillRect(-74, -56, 148, 60) }
  at(-9, 0, .95, 1, () => person({ top: '#6C8FB5', hat: 'nonla', still: true, legs: '#2E3448' }, Math.sin(t * 2) * .5));
  ctx.fillStyle = tone('#8FA6B8'); ctx.fillRect(-2, -19, 36, 15); ctx.fillStyle = lamp ? 'rgba(255,226,160,.85)' : tone('#DCEAF0'); ctx.fillRect(1, -30, 24, 11); ctx.fillStyle = tone('#C0463A'); ctx.fillRect(-2, -20, 36, 2.4); wheel(5, 5, 0); wheel(27, 5, 0);
  for (let i = 0; i < 4; i++) dot(tone(kind === 'coffee' ? '#6B4226' : kind === 'bread' ? '#D99A4E' : '#E6C27A'), 5 + i * 5.5, -22, 2.1);
  line(tone('#6B7080'), 1.8, 13, -19, 13, -50); shape(tone(roof), -20, -43, -12, -52, 38, -52, 46, -43); for (let i = 0; i < 6; i++) dot(tone(i % 2 ? '#F1E7D6' : roof), -14.5 + i * 11, -43, 5.2);
  if (kind !== 'coffee') for (let i = 0; i < 4; i++) { const p = (t * .45 + i / 4) % 1; dot('rgba(255,255,255,' + (.3 * (1 - p)).toFixed(3) + ')', 29 + Math.sin(p * 5 + i) * 3, -20 - p * 20, 2 + p * 4) }
  if (guests) {
    ctx.fillStyle = tone('#3E6FB0'); ctx.fillRect(66, -14, 20, 2.6); line(tone('#3E6FB0'), 2, 69, -12, 68, 0); line(tone('#3E6FB0'), 2, 83, -12, 84, 0);
    ctx.fillStyle = tone(kind === 'coffee' ? '#7A4A2A' : '#F4EFE6'); ctx.fillRect(71, -18.5, 3.4, 4.5); ctx.fillRect(78, -18.5, 3.4, 4.5);
    at(56, 0, 1, 1, () => seated('#E8E4DA', '', t)); at(97, 0, 1, -1, () => seated('#5E9C76', guests > 1 ? 'long' : '', t + 2));
  }
}
function sweeper(t) { const a = Math.sin(t * 2.4); person({ top: '#E88A2C', legs: '#2F4A63', hat: 'nonla', still: true, lean: .25 }, 0); line(tone('#A9814E'), 1.8, 5, -30, 17 + a * 7, -4); shape(tone('#C9A45C'), 15 + a * 7, -6, 20 + a * 7, -5, 25 + a * 8, 0, 11 + a * 8, 0) }
function taichi(t, i) { const a = Math.sin(t * .7 + i * .4); person({ top: '#F3F1EA', legs: '#F3F1EA', still: true, hat: i ? 'long' : '' }, 0); line(tone('#F3F1EA'), 3.2, 1, -34, 9, -33 - a * 6, 17, -36 - a * 9); line(tone('#F3F1EA'), 3.2, -1, -34, -9, -33 + a * 6, -16, -35 + a * 8) }

// --- who is out: [seconds to cross, seconds till the next, offset, direction, lane, scale, draw] ---
const walk = (cross, every, off, dir, o, size = .94) => [cross, every, off, dir, WALK, size, t => person(o, t * (o.lean ? 11 : 6.2) / Math.sqrt(size))];
const ride = (cross, every, off, dir, o) => [cross, every, off, dir, ROAD, 1, t => motorbike(o, t)];
const bike = (cross, every, off, dir, o) => [cross, every, off, dir, ROAD, 1, t => bicycle(o, t)];
const vendor = walk(44, 60, 8, 1, { top: '#7A5C8E', legs: '#2B2F40', hat: 'nonla', pole: true });
const aodai = walk(38, 60, 30, -1, { top: '#F7F6F2', legs: '#F7F6F2', hat: 'long', dress: true });
const mother = walk(40, 50, 12, -1, { top: '#D9738A', hat: 'long' }), child = walk(40, 50, 10.9, -1, { top: '#F2C14E', balloon: '#E8483F' }, .62);
const office = walk(34, 45, 3, 1, { top: '#A9C6E8', bag: '#4A3B32' });
const jogger = walk(17, 28, 5, 1, { top: '#F06B4A', legs: '#23283A', lean: .3 }), jogger2 = walk(19, 36, 20, -1, { top: '#4FB3A2', legs: '#23283A', lean: .3, hat: 'long' });
const single = ride(9, 17, 2, 1, { paint: '#C73B36', top: '#5B7FB0', helmet: '#F0F0EA' }), pair = ride(10, 23, 11, -1, { paint: '#2F6DA8', top: '#E9E4D8', helmet: '#E05A3C', second: { top: '#E79BB0', helmet: '#F3D25C' } });
const courier = ride(8, 27, 19, 1, { paint: '#2E8B57', top: '#2FA866', helmet: '#2FA866', box: '#2FA866' }), cyclist = bike(21, 48, 26, 1, { top: '#8C6BB1', legs: '#2B2F40', hat: 'nonla' });
const lovers = [walk(48, 60, 6, 1, { top: '#E9E4D8' }), walk(48, 60, 5.2, 1, { top: '#E05A6A', hat: 'long', dress: true, legs: '#D9A07A' })];
const wet = [walk(31, 40, 4, 1, { top: '#A9C6E8', umbrella: '#D8453B' }), walk(34, 52, 24, -1, { top: '#D9738A', hat: 'long', umbrella: '#3E8E9E' }), walk(36, 60, 40, 1, { top: '#F2C14E', umbrella: '#F2C14E' }, .66),
  ride(12, 19, 3, 1, { paint: '#C73B36', top: '#5B7FB0', helmet: '#F0F0EA', coat: '#6FB7E0' }), ride(13, 25, 14, -1, { paint: '#2F6DA8', top: '#E9E4D8', helmet: '#E05A3C', coat: '#F0A0B4', second: { top: '#F0A0B4', helmet: '#F3D25C' } })];
const storm = [walk(13, 24, 6, 1, { top: '#A9C6E8', umbrella: '#D8453B', lean: .35 }), walk(12, 34, 22, -1, { top: '#5E9C76', bag: '#4A3B32', lean: .4 }), ride(13, 22, 2, -1, { paint: '#2E8B57', top: '#2FA866', helmet: '#2FA866', coat: '#7FC79A' })];

function scene(turn, kind) {
  const rain = kind === 3 || kind === 4, late = turn >= 23 || turn < 4.8;
  if (late) return { moving: rain ? [wet[3]] : [single], still: rain ? [] : [[640, 1, sweeper]] };
  if (kind === 4) return { moving: storm, still: [[660, 1, t => stall('soup', true, 0, t)]] };
  if (rain) return { moving: wet, still: [[640, 1, t => stall(turn > 16 ? 'soup' : 'coffee', true, 1, t)]] };
  if (turn < 7.4) return { moving: [jogger, jogger2, cyclist, single, vendor], still: [[430, 1, t => stall('bread', false, 0, t)], [700, 1, t => taichi(t, 0)], [752, 1, t => taichi(t, 1)], [804, 1, t => taichi(t, 2)]] };
  if (turn < 16.9) return { moving: [vendor, aodai, office, single, pair, courier, cyclist], still: [[640, 1, t => stall('coffee', false, 2, t)]] };
  return { moving: [...lovers, mother, child, single, pair, courier], still: [[640, 1, t => stall('soup', false, 2, t)]] };
}

// --- boats, drawn from photos of the real ones: facing right, the waterline at 0, one metre is about 7 px ---
const lamps = () => light < .6, glass = () => lamps() ? '#FFDC93' : tone('#6F93AD');
/** A line of dashes with square ends: a row of windows or posts in one stroke. */
function row(color, height, dash, x0, x1, y) { ctx.lineCap = 'butt'; ctx.setLineDash(dash); line(color, height, x0, y, x1, y); ctx.setLineDash([]); ctx.lineCap = 'round' }
function lights(color, gap, ...p) { ctx.setLineDash([.1, gap]); line(color, 1.7, ...p); ctx.setLineDash([]) }
function checker(x0, x1) { row(tone('#F4F2EA'), 5, [], x0, x1, -5); row(tone('#1D1F26'), 2.5, [3, 3], x0, x1, -6.2); row(tone('#1D1F26'), 2.5, [3, 3], x0 + 3, x1, -3.8) }
/** Foam behind and along the hull, and by night its lights in the water. */
function wake(stern, bow, color) {
  for (let i = 0; i < 4; i++) line('rgba(255,255,255,' + (.34 - i * .07) * (.45 + .55 * light) + ')', 1.6, stern - 8 - i * 15, 1 + i * .9, stern - 20 - i * 17, 1.4 + i * 1.1);
  line('rgba(255,255,255,' + (.25 + .3 * light) + ')', 1.6, stern, .6, bow - 14, .6);
  if (color && light < .7) for (const side of [8, 24, 44]) { const g = ctx.createLinearGradient(0, 1, 0, 46 - side * .5); g.addColorStop(0, 'rgba(' + color + ',.16)'); g.addColorStop(1, 'rgba(' + color + ',0)'); ctx.fillStyle = g; ctx.fillRect(stern + side, 1, bow - stern - 14 - side * 2, 45 - side * .5) }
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
  const cards = Math.min(CARDS.rows, host('rear_event_count', CARDS.rows)), pitch = CARDS.height + CARDS.gap, water = 517, end = CARDS.top + cards * pitch - CARDS.gap;
  for (const [from, to, [cross, every, off, dir, y, size, draw]] of traffic) {
    const p = (t + off) % every / cross, far = 150 * size; left = turn - p * cross / 3600; // when it set out
    if (p >= 1 || !(left >= from && left < to || left + 24 >= from && left + 24 < to) || kind === 4 && to < 48) continue;
    const x = dir > 0 ? p * (W + 2 * far) - far : W + far - p * (W + 2 * far), bob = Math.sin(t * (kind === 3 ? 1.9 : 1.2) + off) * .9 * size;
    const paint = (alpha, ...r) => { ctx.save(); ctx.beginPath(); for (let i = 0; i < r.length; i += 4) ctx.rect(r[i], r[i + 1], r[i + 2], r[i + 3]); ctx.clip(); ctx.globalAlpha = alpha; at(x, y + bob, size, dir, () => draw(t)); ctx.restore() };
    const gaps = []; for (let i = 0; i < cards; i++) gaps.push(CARDS.left, CARDS.top + i * pitch - CARDS.gap, CARDS.right - CARDS.left, CARDS.gap);
    // Behind an event a boat is a little fainter, for the text; the glass of the event darkens it as well.
    if (cards && x + far > CARDS.left && x - far < CARDS.right && y - 100 * size < end) paint(.55, CARDS.left, CARDS.top, CARDS.right - CARDS.left, end - CARDS.top);
    paint(1, 0, 0, W, CARDS.top - CARDS.gap, 0, 0, CARDS.left, water, CARDS.right, 0, W - CARDS.right, water, CARDS.left, end, CARDS.right - CARDS.left, water - end, ...gaps);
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
function splashes(t, n) {
  ctx.lineWidth = 1;
  for (let i = 0; i < n; i++) { const c = t * 1.7 + hash(i) * 9, k = Math.floor(c), p = c - k, x = hash(i * 31 + k * 7.3) * W, street = i % 3, y = street ? 548 + hash(i * 17 + k * 3.1) * 44 : 312 + hash(i * 13 + k * 5.7) * 200; ctx.strokeStyle = 'rgba(225,236,250,' + (.5 * (1 - p)).toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(x, y, 1 + p * 9, .5 + p * 2.8, 0, 0, TAU); ctx.stroke() }
}

function frame(ms) {
  const t = (ms === undefined ? Date.now() : ms) / 1000 % 86400, turn = host('sky_turn', 12), kind = host('sky_kind', 0);
  const now = clamp(Math.min((turn - 5.2) / 1.8, (18.7 - turn) / 1.8)) * (kind === 4 ? .75 : 1);
  if (Math.abs(now - light) > .004) { light = now; tones = {} }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  river(t, kind); boats(t, turn, kind);
  if (kind < 3 && turn > 5.4 && turn < 18.2) birds(t);
  if (kind === 3 || kind === 4) splashes(t, kind === 4 ? 54 : 34);
  const s = scene(turn, kind);
  for (const [x, dir, draw] of s.still) at(x, WALK, .94, dir, () => draw(t));
  for (const lane of [WALK, ROAD]) for (const [cross, every, off, dir, y, size, draw] of s.moving) if (y === lane) {
    const p = (t + off) % every / cross;
    if (p < 1) at(dir > 0 ? p * (W + 200) - 100 : W + 100 - p * (W + 200), y, size, dir, () => draw(t));
  }
}
function loop() { frame(Date.now()); requestAnimationFrame(loop) }
frame(Date.now());
requestAnimationFrame(loop);
