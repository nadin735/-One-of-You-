// Walk into the crime scene. Each set is built after the case photo, seen from the same spot.
import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"

const V = (x, y, z) => new THREE.Vector3(x, y, z)
let seed = 3; const rnd = (a = 0, b = 1) => a + ((seed = (seed * 16807) % 2147483647) / 2147483647) * (b - a)
const cache = new Map()
function M(c, o = {}) { const k = c + JSON.stringify(o); if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: .72, ...o })); return cache.get(k) }
const glow = (c, i = 2) => M(c, { emissive: c, emissiveIntensity: i })
const GOLD = () => M("#e3b35a", { metalness: .7, roughness: .3 }), STEEL = () => M("#cfd6dd", { metalness: .75, roughness: .28 }), GLASS = () => M("#e8f4ff", { transparent: true, opacity: .34, roughness: .05, metalness: .3, depthWrite: false })
function add(g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = !mat.transparent; m.receiveShadow = true; g.add(m); return m }
const box = (g, w, h, d, mat, x, y, z, ry = 0, r = .012) => add(g, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), mat, x, y, z, 0, ry)
const cyl = (g, r1, r2, h, mat, x, y, z, s = 24) => add(g, new THREE.CylinderGeometry(r1, r2, h, s), mat, x, y, z)
const ball = (g, r, mat, x, y, z) => add(g, new THREE.SphereGeometry(r, 18, 14), mat, x, y, z)
const lathe = (g, pts, mat, x, y, z) => add(g, new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 28), mat, x, y, z)
function rod(g, a, b, r, mat) { const d = b.clone().sub(a), m = add(g, new THREE.CylinderGeometry(r, r, d.length(), 8), mat); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m }
function tex(w, h, draw, rep) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep) } return t }
const halo = tex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.25, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128) })
function spark(g, color, size, x, y, z, op = .9) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.scale.set(size, size, 1); s.position.set(x, y, z); g.add(s); return s }
function lamp(g, color, power, x, y, z, dist = 0) { const l = new THREE.PointLight(color, power, dist, 2); l.position.set(x, y, z); g.add(l); return l }
const sky = (stops) => tex(8, 512, (x) => { const g = x.createLinearGradient(0, 0, 0, 512); stops.forEach(([p, c]) => g.addColorStop(p, c)); x.fillStyle = g; x.fillRect(0, 0, 8, 512) })
const planks = (base, rep) => tex(1024, 1024, (x) => { for (let i = 0; i < 10; i++) { x.fillStyle = base; x.fillRect(i * 102.4, 0, 103, 1024); x.fillStyle = `rgba(${rnd() > .5 ? "255,230,200" : "0,0,0"},${rnd(.03, .16)})`; x.fillRect(i * 102.4, 0, 103, 1024); for (let k = 0; k < 60; k++) { x.fillStyle = `rgba(40,15,0,${rnd(.04, .16)})`; x.fillRect(i * 102.4 + rnd(0, 100), rnd(0, 1024), rnd(1, 3), rnd(30, 220)) } x.fillStyle = "rgba(0,0,0,.55)"; x.fillRect(i * 102.4, 0, 3, 1024); x.fillRect(i * 102.4, rnd(0, 1024), 102, 3) } }, rep)
const speckle = (base, dots, rep, n = 9000) => tex(512, 512, (x) => { x.fillStyle = base; x.fillRect(0, 0, 512, 512); for (let i = 0; i < n; i++) { x.fillStyle = dots[i % dots.length]; x.beginPath(); x.arc(rnd(0, 512), rnd(0, 512), rnd(.6, 2.6), 0, 7); x.fill() } }, rep)
function floor(g, map, o = {}, y = 0) { return add(g, new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ map, roughness: .8, ...o }), 0, y, -8, -Math.PI / 2) }
function wall(g, w, h, color, x, y, z, ry = 0) { return add(g, new THREE.PlaneGeometry(w, h), M(color, { roughness: .95 }), x, y, z, 0, ry) }

// ---- props
function cloth(g, x, z, w, d, h, color) { box(g, w, .04, d, M(color), x, h, z); const geo = new THREE.CylinderGeometry(1, 1.09, h * .66, 96, 6, true), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), t = .5 - p.getY(i) / (h * .66), k = 1 + Math.sin(a * 22) * .045 * t, c = Math.cos(a), s = Math.sin(a), sq = 1 / Math.pow(Math.abs(c) ** 6 + Math.abs(s) ** 6, 1 / 6); p.setXYZ(i, p.getX(i) * sq * k * w / 2, p.getY(i), p.getZ(i) * sq * k * d / 2) } geo.computeVertexNormals(); add(g, geo, M(color, { side: THREE.DoubleSide }), x, h - h * .33, z); return h + .02 }
function roundCloth(g, x, z, r, h, color) { cyl(g, r, r, .03, M(color), x, h, z, 56); const geo = new THREE.CylinderGeometry(r, r * 1.14, h, 96, 8, true), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), t = .5 - p.getY(i) / h, k = 1 + Math.sin(a * 16) * .07 * t; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) } geo.computeVertexNormals(); add(g, geo, M(color, { side: THREE.DoubleSide }), x, h / 2, z); return h + .016 }
function wine(g, x, y, z, fill = "#8a1024", s = 1) { const w = new THREE.Group(); w.position.set(x, y, z); w.scale.setScalar(s); g.add(w); lathe(w, [[.045, 0], [.045, .004], [.006, .012], [.006, .1], [.03, .125], [.047, .17], [.04, .23]], GLASS(), 0, 0, 0); if (fill) lathe(w, [[0, .118], [.028, .128], [.043, .168], [0, .168]], M(fill, { roughness: .15, emissive: fill, emissiveIntensity: .25 }), 0, 0, 0); return w }
function flute(g, x, y, z) { lathe(g, [[.035, 0], [.004, .01], [.004, .09], [.022, .12], [.03, .23]], GLASS(), x, y, z); cyl(g, .025, .015, .08, M("#f0c350", { transparent: true, opacity: .8, emissive: "#8a6200" }), x, y + .165, z, 16) }
function plate(g, x, y, z, r = .15) { lathe(g, [[0, .004], [r * .65, .006], [r, .024], [r, .03], [r * .65, .014], [0, .012]], M("#f6f1e8", { roughness: .22 }), x, y, z) }
function fork(g, x, y, z, ry) { box(g, .016, .006, .19, STEEL(), x, y + .005, z, ry); for (let i = -1; i <= 1; i++) box(g, .004, .006, .06, STEEL(), x + i * .008, y + .005, z - .11, ry) }
function candle(g, x, y, z, h = .22, light = 0) { lathe(g, [[0, 0], [.07, .006], [.02, .02], [.014, .06], [.03, .072]], GOLD(), x, y, z); cyl(g, .018, .02, h, M("#f6eed8", { emissive: "#5a4a20" }), x, y + .07 + h / 2, z, 14); const f = ball(g, .014, glow("#ffd27a", 4), x, y + .1 + h, z); f.scale.y = 2; const s = spark(g, "#ffb347", .3, x, y + .1 + h, z); return { s, l: light ? lamp(g, "#ffad55", light, x, y + .2 + h, z) : null } }
function flowers(g, x, y, z, r, colors, n = 34) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.3), b = rnd(0, 1.4); ball(g, r * rnd(.22, .36), M(colors[i % colors.length], { roughness: .9 }), x + Math.cos(a) * Math.sin(b) * r, y + Math.cos(b) * r * .7, z + Math.sin(a) * Math.sin(b) * r) } for (let i = 0; i < n / 3; i++) { const a = rnd(0, 6.3); const l = ball(g, r * .25, M("#3f6b35"), x + Math.cos(a) * r, y + rnd(-.04, .03), z + Math.sin(a) * r); l.scale.set(1.4, .35, .8) } }
function chair(g, x, z, ry, seat, frame, o = {}) { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c); const f = M(frame, { metalness: o.metal || 0, roughness: .45 }); box(c, .44, .05, .42, M(seat), 0, .46, 0); for (const sx of [-.19, .19]) { rod(c, V(sx * 1.08, 0, .2), V(sx, .45, .17), .018, f); rod(c, V(sx * 1.08, 0, -.22), V(sx, .46, -.18), .018, f); rod(c, V(sx, .46, -.18), V(sx, .98, -.23), .018, f) } box(c, .42, .17, .03, M(seat), 0, .86, -.22); if (!o.plain) box(c, .4, .03, .02, f, 0, .66, -.2); return c }
function person(g, x, z, ry, o = {}) { const p = new THREE.Group(); p.position.set(x, o.y || 0, z); p.rotation.y = ry; p.scale.setScalar(o.s || 1); g.add(p); const coat = M(o.coat || "#14141c", { roughness: .6, metalness: o.metal || 0 }), skin = M(o.skin || "#c79072"), hair = M(o.hair || "#1a100c", { roughness: .5 })
  if (o.dress) lathe(p, [[.27, 0], [.17, .55], [.14, .92], [.165, 1.18], [.19, 1.38], [.07, 1.46]], coat, 0, 0, 0)
  else { for (const s of [-.085, .085]) rod(p, V(s, 0, 0), V(s * .8, .86, 0), .07, M("#0e0e13")); lathe(p, [[.18, 0], [.16, .2], [.22, .52], [.23, .62], [.08, .68]], coat, 0, .8, 0) }
  for (const s of [-1, 1]) { rod(p, V(s * .19, 1.38, 0), V(s * .27, 1.08, .02), .046, o.dress ? skin : coat); rod(p, V(s * .27, 1.08, .02), V(s * .25, .84, .07), .038, o.dress ? skin : coat); ball(p, .036, skin, s * .25, .81, .08) }
  cyl(p, .05, .06, .1, skin, 0, 1.5, 0, 12); const h = ball(p, .115, skin, 0, 1.64, 0); h.scale.set(.9, 1.1, .95)
  const hr = ball(p, .125, hair, 0, 1.68, -.022); hr.scale.set(1, .95, 1); if (o.bun) ball(p, .072, hair, 0, 1.66, -.14); if (o.long) { const l = ball(p, .12, hair, 0, 1.5, -.09); l.scale.set(1.15, 1.7, .7) } if (o.hat) { cyl(p, .18, .18, .012, coat, 0, 1.73, 0); cyl(p, .1, .11, .1, coat, 0, 1.78, 0) }
  return p }
function stars(g, n, y0, y1, z) { for (let i = 0; i < n; i++) spark(g, "#dfe8ff", rnd(.04, .1), rnd(-9, 9), rnd(y0, y1), z, rnd(.3, .9)) }
function moon(g, x, y, z) { ball(g, .34, glow("#f4f6ff", 1.1), x, y, z).material.fog = false; spark(g, "#aac4ff", 2.6, x, y, z, .55) }
function fir(g, x, z, h) { cyl(g, .06, .09, h * .25, M("#3a2a1c"), x, h * .1, z, 8); for (let i = 0; i < 4; i++) { const r = h * (.3 - i * .05); cyl(g, 0, r, h * .3, M("#20443c"), x, h * (.3 + i * .18), z, 12); cyl(g, 0, r * .55, h * .1, M("#e6efff"), x, h * (.4 + i * .18), z, 12) } }

// ---- eight sets. Each returns the two evidence spots (on the object) and moving parts
const SETS = {
  vorhang(g) { // theatre stairs, red carpet, chandeliers
    floor(g, planks("#4a2417", 6), { roughness: .35 }); wall(g, 14, 7, "#5a3320", 0, 3.5, -7.2)
    for (const x of [-2.4, 2.4]) { box(g, .34, 5, .34, M("#8a5a32"), x * 1.15, 2.5, -6.9); box(g, .5, .16, .5, GOLD(), x * 1.15, 4.4, -6.9) }
    for (let i = 0; i < 13; i++) { const y = .085 + i * .17, z = -1.7 - i * .34, w = 2.3 - i * .055, x = .25 - Math.sin(i / 12 * 1.5) * .15; box(g, w, .17, .36, M("#6b4326"), x, y, z); box(g, w * .56, .012, .38, M("#a4111f", { roughness: .9 }), x, y + .09, z); box(g, w * .58, .016, .016, GOLD(), x, y + .095, z + .19)
      if (i % 2 === 0) for (const s of [-1, 1]) { rod(g, V(x + s * w / 2, y, z), V(x + s * w / 2, y + .86, z), .032, GOLD()); if (i < 12) rod(g, V(x + s * w / 2, y + .86, z), V(.25 - Math.sin((i + 2) / 12 * 1.5) * .15 + s * (2.3 - (i + 2) * .055) / 2, y + 1.2, z - .68), .042, M("#4a1c10", { roughness: .25 })) } }
    person(g, .1, -5.1, 0, { y: 1.8, coat: "#0b0b12" })
    person(g, -1.35, .6, Math.PI + .25, { dress: true, coat: "#2a2233", metal: .5, bun: true }); person(g, 1.75, -.9, Math.PI - .5, { coat: "#101018" }); person(g, -2, -1.6, Math.PI + .5, { coat: "#16121a" }); person(g, 2.3, -2.4, Math.PI - .3, { dress: true, coat: "#3a0f16", bun: true })
    for (const s of [-1, 1]) { const geo = new THREE.PlaneGeometry(1.3, 5.4, 80, 1), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 26) * .09); geo.computeVertexNormals(); add(g, geo, M("#a5121f", { side: THREE.DoubleSide }), s * 3.05, 2.7, -2.6, 0, -s * .3) }
    const chand = (x, y, z, s) => { rod(g, V(x, 6, z), V(x, y, z), .012, GOLD()); for (let r = 0; r < 2; r++) { add(g, new THREE.TorusGeometry((.42 - r * .18) * s, .022, 8, 40), GOLD(), x, y + r * .24 * s, z, Math.PI / 2); for (let i = 0; i < 10 - r * 3; i++) { const a = i / (10 - r * 3) * 6.283, px = x + Math.cos(a) * (.42 - r * .18) * s, pz = z + Math.sin(a) * (.42 - r * .18) * s; cyl(g, .012, .012, .12, M("#fff4d8"), px, y + r * .24 * s + .07, pz, 8); spark(g, "#ffc46a", .2 * s, px, y + r * .24 * s + .17, pz); ball(g, .022 * s, GLASS(), px, y + r * .24 * s - .08, pz) } } lamp(g, "#ffb964", 9, x, y - .2, z) }
    chand(.75, 3.15, -3.4, 1.25); chand(1.75, 2.75, -5.6, .8)
    for (const x of [-1.6, 1.9]) candle(g, x, 1.15, -4.4, .3, 1.5)
    const y = roundCloth(g, 1.35, .9, .34, .72, "#2b1a14"); wine(g, 1.25, y, .9, "#d99a2b"); candle(g, 1.48, y, .85, .1, 1.2); flowers(g, 1.45, y + .08, 1.05, .1, ["#b0122a"], 20)
    // 1: gallery with fallen glasses, 2: the shoe with the broken heel
    for (const o of [-.12, .12]) { add(g, new THREE.TorusGeometry(.1, .012, 8, 28), STEEL(), -.55 + o, .37, -1.98, -1.2); add(g, new THREE.CircleGeometry(.095, 24), GLASS(), -.55 + o, .37, -1.98, -1.2) } box(g, .05, .012, .012, STEEL(), -.55, .39, -2); spark(g, "#fff2c0", .45, -.55, .42, -2, .6)
    const sh = new THREE.Group(); sh.position.set(.42, .02, -.55); sh.rotation.y = -.45; sh.scale.setScalar(1.7); g.add(sh); spark(g, "#ffe0b0", .5, .42, .08, -.55, .3); box(sh, .26, .055, .1, M("#15151b", { roughness: .18, metalness: .3 }), 0, .04, 0, 0, .045); box(sh, .11, .08, .095, M("#15151b", { roughness: .18, metalness: .3 }), -.08, .085, 0, 0, .035); cyl(sh, .014, .006, .09, M("#15151b"), .2, .015, .1, 8).rotation.z = 1.4
    return { spots: [V(-.55, .42, -2), V(.42, .12, -.55)], bg: sky([[0, "#2a150f"], [1, "#4a2616"]]), amb: ["#ffdcb0", "#3a1c12", 1.15] }
  },
  yacht(g) { // deck at night, moon, sea, set table
    const deck = floor(g, planks("#9a6438", 6), { roughness: .4 }); deck.scale.x = .56; deck.position.x = 6.68; const sea = floor(g, speckle("#0f2a4a", ["#1d4670", "#2a5c8c", "#0a1e38"], 9), { roughness: .2, metalness: .55 }, -.02); sea.position.x = -16.75; sea.position.z = -8
    moon(g, -2.1, 3.9, -12); stars(g, 70, 2.6, 7, -13); for (let i = 0; i < 46; i++) spark(g, "#ffd28a", rnd(.12, .26), rnd(-9, .5), rnd(.55, .85), -12, .85)
    for (let i = 0; i < 90; i++) spark(g, "#cfe0ff", rnd(.05, .16), -2.4 + rnd(-.35, .35) - i * .012, .03, -rnd(1.5, 11), rnd(.25, .8))
    for (let i = -9; i <= 14; i++) { const z = -i * .65; if (z > 2.5) continue; rod(g, V(-1.7, 0, z), V(-1.7, 1.0, z), .024, STEEL()); if (i % 2 === 0) { ball(g, .03, glow("#ffe2a0", 3), -1.66, .1, z); spark(g, "#ffb95a", .3, -1.66, .1, z) } }
    for (const [y, r] of [[1.02, .045], [.66, .016], [.34, .016]]) rod(g, V(-1.7, y, 2.6), V(-1.7, y, -9), r, y > 1 ? M("#8a4a24", { roughness: .2 }) : STEEL())
    const cabin = M("#eef1f6", { roughness: .3 }); box(g, .2, 2.5, 7, cabin, 3, 1.25, -3.2); box(g, 1.1, .18, 7.4, cabin, 2.6, 2.6, -3.2, 0, .09); box(g, .04, 1.5, 4.6, glow("#ffc873", .75), 2.88, 1.15, -3); for (let i = 0; i < 7; i++) box(g, .07, 1.6, .06, M("#2a2018"), 2.85, 1.15, -5.2 + i * .75); box(g, 1.1, .1, 4, cabin, 2.7, 3.5, -5, 0, .05)
    const y = cloth(g, .75, -.5, 1.15, 2, .74, "#f7f3ea"); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { plate(g, .75 + s * .36, y, .15 - i * .62, .12); flute(g, .75 + s * .18, y, .02 - i * .62); fork(g, .75 + s * .52, y, .15 - i * .62, s * 1.57) }
    flowers(g, .75, y + .2, -.75, .2, ["#fdfaf2", "#f1ede0"], 40); cyl(g, .05, .07, .18, GLASS(), .75, y + .09, -.75); candle(g, .66, y, -.25, .1, 1.4); candle(g, .86, y, -1.25, .1, 1.2); candle(g, .72, y, .32, .1, 1)
    for (let i = 0; i < 3; i++) { chair(g, -.12, .1 - i * .66, Math.PI / 2, "#8a6a48", "#3a2818"); chair(g, 1.65, .1 - i * .66, -Math.PI / 2, "#8a6a48", "#3a2818") } chair(g, .7, 1.05, Math.PI, "#8a6a48", "#3a2818"); box(g, .5, .35, .08, M("#e9e4d8"), .7, .82, 1.28)
    // 1: life ring on the railing, 2: soaked logbook on the table
    const ring = new THREE.Group(); ring.position.set(-1.63, .66, -.9); ring.rotation.y = Math.PI / 2; g.add(ring); add(ring, new THREE.TorusGeometry(.27, .075, 14, 48), M("#f4f1ea", { roughness: .4 })); for (let i = 0; i < 4; i++) add(ring, new THREE.TorusGeometry(.27, .079, 14, 10, .4), M("#d0261f"), 0, 0, 0, 0, 0, i * Math.PI / 2 + .6); rod(g, V(-1.64, .4, -.9), V(-1.62, .02, -.55), .012, M("#e8e0c8"))
    for (const s of [-1, 1]) box(g, .17, .02, .24, M("#d8c8a0"), .42 + s * .088, y + .016, .4, .12); box(g, .37, .012, .26, M("#4a2414"), .42, y + .006, .4, .12); rod(g, V(.3, y + .035, .52), V(.56, y + .035, .46), .008, M("#111"))
    return { spots: [V(-1.6, .66, -.9), V(.42, y + .06, .4)], bg: sky([[0, "#0a1630"], [.55, "#1b3158"], [.75, "#2a4470"], [1, "#0c1c34"]]), amb: ["#c4d8ff", "#4a3424", 1.35] }
  },
  dorffest(g) { // shooting stall with rifle and target, ferris wheel behind
    floor(g, speckle("#4a3a28", ["#6a5538", "#38301f", "#55684a"], 8)); stars(g, 40, 3.5, 7, -13)
    const fw = new THREE.Group(); fw.position.set(-2.3, 2.5, -8); g.add(fw); for (const r of [1.55, 1.3]) add(fw, new THREE.TorusGeometry(r, .022, 8, 72), glow("#ffe6a8", 1.4)); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; rod(fw, V(0, 0, 0), V(Math.cos(a) * 1.55, Math.sin(a) * 1.55, 0), .012, glow("#ffd27a", 1)); box(fw, .2, .16, .14, glow(["#ff6a5a", "#5ab0ff", "#ffd24a"][i % 3], .9), Math.cos(a) * 1.55, Math.sin(a) * 1.55 - .1, 0); spark(fw, "#ffd27a", .28, Math.cos(a) * 1.3, Math.sin(a) * 1.3, 0) } for (const s of [-1, 1]) rod(g, V(-2.3, 2.5, -8), V(-2.3 + s, 0, -8), .05, STEEL())
    for (let i = 0; i < 12; i++) box(g, .3, .9, .06, M(i % 2 ? "#f6f1e6" : "#b5222c"), -.3 + i * .3, 2.45, -6.4); cyl(g, 0, 2.2, .8, M("#b5222c"), 1.35, 3.3, -6.6, 24)
    for (let i = 0; i < 9; i++) person(g, -3 + i * .62 + rnd(-.15, .15), -5 - rnd(0, 1.2), rnd(-3, 3), { coat: ["#2b3a2a", "#3a2a20", "#1f2a44", "#6a2028"][i % 4], dress: i % 3 === 1, bun: i % 3 === 1, hat: i % 4 === 0 })
    const lights = (a, b, n, sag) => { for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); p.y -= Math.sin(i / n * Math.PI) * sag; ball(g, .03, glow("#ffdc8a", 3), p.x, p.y, p.z); spark(g, "#ffb347", .22, p.x, p.y, p.z) } }
    lights(V(-4, 3, -5), V(3, 3, -5), 22, .4); lights(V(-1.9, 2.35, -.3), V(1.9, 2.35, -.3), 16, .14); lamp(g, "#ffbe6a", 7, 0, 2.2, -.2); lamp(g, "#ffbe6a", 6, -2, 2.6, -5)
    const wood = M("#5a3018", { roughness: .55 }); for (const x of [-1.95, 1.95]) box(g, .14, 2.6, .14, wood, x, 1.3, -.3); box(g, 4.1, .16, .2, wood, 0, 2.5, -.3); box(g, 1.1, 2.3, .1, M("#7a2a22"), 1.45, 1.35, -.95)
    for (let i = 0; i < 14; i++) add(g, new THREE.CircleGeometry(.11, 4), M(i % 2 ? "#3a6ab8" : "#f4f4ee"), -1.7 + i * .26, 2.34, -.2)
    const check = tex(256, 256, (c) => { c.fillStyle = "#f4f2ea"; c.fillRect(0, 0, 256, 256); c.fillStyle = "#3f6db5"; for (let i = -8; i < 16; i++) for (let j = 0; j < 8; j++) if (j % 2 === 0) { c.save(); c.translate(i * 64 + j * 16, j * 32); c.beginPath(); c.moveTo(0, 32); c.lineTo(16, 0); c.lineTo(32, 32); c.lineTo(16, 64); c.fill(); c.restore() } }, 2)
    box(g, 3.3, .1, .9, M("#6a5a4a"), 0, .92, .25); box(g, 3.3, .85, .08, wood, 0, .44, .66); add(g, new THREE.PlaneGeometry(.8, 1), new THREE.MeshStandardMaterial({ map: check }), -.95, .5, .71)
    const rf = new THREE.Group(); rf.position.set(-.35, 1.03, .35); rf.rotation.y = .42; g.add(rf); box(rf, .42, .1, .055, M("#7a4420", { roughness: .3 }), -.42, -.01, 0, 0, .03); box(rf, .3, .07, .05, M("#7a4420", { roughness: .3 }), -.08, .015, 0, 0, .02); rod(rf, V(0, .045, 0), V(.82, .045, 0), .019, M("#3a3f46", { metalness: .8, roughness: .3 })); rod(rf, V(.05, .02, 0), V(.5, .02, 0), .022, M("#7a4420"))
    cyl(g, .1, .1, .045, STEEL(), .42, .99, .3); for (let i = 0; i < 9; i++) cyl(g, .011, .011, .03, GOLD(), .18 + rnd(-.1, .1), .985, .45 + rnd(-.07, .07), 8)
    // 1: the target disc with one hit, 2: tipped beer mug
    for (let i = 0; i < 6; i++) add(g, new THREE.CircleGeometry(.4 - i * .065, 48), M(i % 2 ? "#1c1c1c" : "#f1e9d4"), 1.25, 1.65, -.89 + i * .003); add(g, new THREE.CircleGeometry(.025, 16), M("#c4201a", { emissive: "#7a0a08" }), 1.33, 1.71, -.86); box(g, .2, .25, .008, M("#e8d9a8"), .8, 1.9, -.89, 0, 0).rotation.z = .1
    const mug = new THREE.Group(); mug.position.set(1.0, 1.06, .35); mug.rotation.set(0, -.5, Math.PI / 2); g.add(mug); cyl(mug, .09, .09, .24, M("#d9d2bd", { roughness: .35 }), 0, 0, 0); for (const y of [-.07, .07]) add(mug, new THREE.TorusGeometry(.092, .008, 8, 32), M("#2a4f95"), 0, y, 0, Math.PI / 2); add(mug, new THREE.TorusGeometry(.065, .018, 10, 24), M("#d9d2bd"), -.1, 0, 0)
    const spill = add(g, new THREE.CircleGeometry(.2, 32), M("#d99a1f", { roughness: .05, transparent: true, opacity: .75 }), .78, .976, .46, -Math.PI / 2); spill.scale.set(1.3, .8, 1)
    return { spots: [V(1.25, 1.66, -.85), V(1, 1.1, .38)], bg: sky([[0, "#0c1230"], [.6, "#27305c"], [1, "#4a2c2a"]]), amb: ["#ffe2bc", "#3a2a1c", 1.3], wheel: fw }
  },
  hochzeit(g) { // villa garden at night with the wedding table
    floor(g, speckle("#6a5e50", ["#857868", "#4f463a", "#9a8c78"], 7)); moon(g, -2.6, 4.2, -12); stars(g, 50, 3.6, 7, -13)
    const stone = M("#a8977c", { roughness: .95 }); box(g, 4.6, 3.3, .4, stone, 1.3, 1.65, -8); box(g, 4.9, .22, .6, M("#c2b094"), 1.3, 3.4, -8); box(g, 1.2, .9, .4, stone, 2.7, 3.9, -8); for (const x of [-.6, .5, 2, 3.1]) { box(g, .46, .8, .06, glow("#ffc468", 1.1), x, 2.35, -7.78); add(g, new THREE.CircleGeometry(.23, 24, 0, Math.PI), glow("#ffc468", 1.1), x, 2.75, -7.74); box(g, .03, 1, .02, M("#3a2a18"), x, 2.4, -7.72) } for (const x of [-.1, 1.3, 2.7]) { box(g, .56, 1.1, .06, glow("#ffb04a", .9), x, .75, -7.78); add(g, new THREE.CircleGeometry(.28, 24, 0, Math.PI), glow("#ffb04a", .9), x, 1.3, -7.74) }
    for (let i = 0; i < 420; i++) { const x = rnd(-1, 3.6), y = rnd(0, 3.3); if (Math.abs(x - 1.3) < 1.6 && rnd() > .25 && y < 3) continue; ball(g, rnd(.06, .14), M(["#2e4a26", "#3c5c2e", "#24391f"][i % 3]), x, y, -7.72).scale.z = .35 }
    for (let i = 0; i < 4; i++) box(g, 2.2 - i * .2, .14, .4, M("#b0a088"), 1.3, .07 + i * .14, -6.5 - i * .35)
    for (let i = 0; i < 150; i++) ball(g, rnd(.07, .13), M(["#44692f", "#2f4d22"][i % 2]), -3.1 + rnd(-.1, 1.3), 3.55 - rnd(0, 1.1) * rnd(), -2.4 + rnd(-.2, .2)).scale.set(1.2, .5, .8); rod(g, V(-3.2, 0, -2.6), V(-2.8, 3.5, -2.5), .1, M("#3a2c20"))
    for (const [x, z] of [[-1.9, -4.2], [-.8, -5.3]]) { const yy = roundCloth(g, x, z, .55, .74, "#e8e2d4"); candle(g, x, yy, z, .2, 1.4); wine(g, x + .25, yy, z, null); chair(g, x - .75, z, Math.PI / 2, "#e8d9b8", "#b08a45", { metal: .5 }); chair(g, x + .75, z, -Math.PI / 2, "#e8d9b8", "#b08a45", { metal: .5 }) }
    const y = roundCloth(g, .55, -.2, .62, .76, "#f7f2e7"); for (const r of [.625, .68]) add(g, new THREE.TorusGeometry(r, .006, 6, 64), M("#fff"), .55, r > .65 ? .28 : .55, -.2, Math.PI / 2)
    wine(g, .2, y, .1, "#e6c274"); wine(g, .36, y, .02, "#e6c274"); plate(g, .35, y, .24, .13); candle(g, .66, y, -.55, .26, 1.8); candle(g, .5, y, -.62, .18, .8)
    const v = new THREE.PlaneGeometry(.9, 1.5, 60, 30), p = v.attributes.position; for (let i = 0; i < p.count; i++) { const t = .5 - p.getY(i) / 1.5; p.setX(i, p.getX(i) * (.45 + t * .9)); p.setZ(i, Math.sin(p.getX(i) * 22) * .05 * t + t * t * .35) } v.computeVertexNormals()
    chair(g, -.55, .2, Math.PI / 2 + .5, "#e8d9b8", "#b08a45", { metal: .5 }); add(g, v, M("#ffffff", { transparent: true, opacity: .62, side: THREE.DoubleSide, depthWrite: false, emissive: "#30343c" }), -.72, .76, .28, 0, -.7)
    for (const [x, yy] of [[1.2, .7], [1.24, .52], [1.18, .36]]) flowers(g, x, yy, .12, .15, ["#fdfaf2", "#eee8d8"], 22)
    cyl(g, .09, .14, .24, stone, 1.55, .12, -1.1); cyl(g, .05, .05, .7, stone, 1.55, .55, -1.1); lathe(g, [[.06, 0], [.2, .12], [.22, .18]], stone, 1.55, .9, -1.1); flowers(g, 1.55, 1.12, -1.1, .27, ["#fdfaf2", "#f4efe0"], 50)
    // 1: the cake already cut, 2: the guest book
    const cx = .85, cz = -.25; lathe(g, [[0, 0], [.1, .005], [.025, .03], [.02, .08], [.24, .1], [.24, .11], [0, .11]], GOLD(), cx, y, cz); [[.2, .14, .11], [.145, .12, .25], [.09, .1, .37]].forEach(([r, h, o], i) => { const a = i === 0 ? .8 : 0; add(g, new THREE.CylinderGeometry(r, r, h, 40, 1, false, a + 1.2, 6.283 - a), M("#fdf4e4", { roughness: .55, side: THREE.DoubleSide }), cx, y + o + h / 2, cz); if (a) add(g, new THREE.CylinderGeometry(r * .96, r * .96, h * .3, 40), M("#b0122a"), cx, y + o + h / 2, cz) }); flowers(g, cx, y + .49, cz, .08, ["#fff", "#c4303f"], 16)
    for (const s of [-1, 1]) box(g, .15, .018, .21, M("#efe6cc"), .06 + s * .078, y + .016, .32, -.15); box(g, .33, .012, .23, M("#6a1c28"), .06, y + .006, .32, -.15); rod(g, V(-.05, y + .035, .42), V(.2, y + .035, .36), .008, GOLD())
    return { spots: [V(cx + .06, y + .2, cz + .18), V(.06, y + .05, .32)], bg: sky([[0, "#101d3c"], [.6, "#2c4266"], [1, "#4a4a55"]]), amb: ["#d6e2ff", "#5a4632", 1.35] }
  },
  skihuette(g) { // snow field, footprints, a figure walking to the hut
    floor(g, speckle("#b9cdea", ["#d8e6fa", "#a4bbdd", "#eef5ff"], 9), { roughness: .55 }); moon(g, -3, 4.6, -13); stars(g, 40, 3.8, 7, -14)
    for (const [x, h, r, z] of [[-3.6, 3.6, 4, -13], [1, 4.4, 4.2, -14], [5, 3, 3.6, -12.5]]) { cyl(g, 0, r, h, M("#3f5478", { flatShading: true }), x, h / 2 - .1, z, 9); cyl(g, 0, r * .42, h * .42, M("#e4edfc", { flatShading: true }), x, h * .79 - .08, z + .12, 9) }
    for (const [x, z, h] of [[-3.2, -5, 2.6], [-4, -7.5, 3], [-2.4, -8.5, 2], [4, -7, 2.4], [3, -3.5, 1.6], [-2.6, -2.2, 1.4]]) fir(g, x, z, h)
    const hut = new THREE.Group(); hut.position.set(1.55, 0, -6.4); hut.rotation.y = -.28; g.add(hut); const wood = M("#6a3e22"); box(hut, 2.5, 1.45, 1.4, wood, 0, .72, 0); for (let i = 0; i < 9; i++) box(hut, 2.54, .02, 1.44, M("#3f2414"), 0, .1 + i * .16, 0); const roof = new THREE.Shape(); roof.moveTo(-1.5, 0); roof.lineTo(0, .75); roof.lineTo(1.5, 0); roof.lineTo(1.5, .14); roof.lineTo(0, .9); roof.lineTo(-1.5, .14); add(hut, new THREE.ExtrudeGeometry(roof, { depth: 1.8, bevelEnabled: false }), M("#f0f6ff"), 0, 1.38, -.9); const gab = new THREE.Shape(); gab.moveTo(-1.25, 0); gab.lineTo(0, .66); gab.lineTo(1.25, 0); add(hut, new THREE.ShapeGeometry(gab), wood, 0, 1.45, .71)
    for (const x of [-.85, -.35, .45, .95]) for (const y of [.55, 1.15]) { box(hut, .26, .3, .02, glow("#ffc25a", 1.8), x, y, .72); box(hut, .02, .3, .02, M("#2a180c"), x, y, .74); spark(hut, "#ffa63a", .55, x, y, .85, .45) } box(hut, .3, .5, .02, glow("#ffb14a", 1.2), .05, .28, .72); box(hut, .2, .6, .2, M("#8a8078"), .75, 2.1, 0); for (let i = 0; i < 7; i++) spark(hut, "#aebbd0", .3 + i * .1, .75 + i * .09, 2.5 + i * .25, 0, .16)
    lamp(g, "#ff9d3a", 14, 1.3, 1, -5)
    person(g, -.55, -2.7, Math.PI - .35, { coat: "#1c2434", hat: true })
    for (let i = 0; i < 18; i++) { const t = i / 18, f = add(g, new THREE.CircleGeometry(.075, 18), M("#5a74a0"), -.55 + (i % 2 ? .12 : -.12) + Math.sin(t * 3) * .18, .006, -2.5 + i * .25, -Math.PI / 2); f.scale.y = 1.6 }
    for (let i = 0; i < 26; i++) { const x = rnd(1.4, 3) * (i % 2 ? 1 : -1); ball(g, rnd(.12, .3), M("#e2ecfc"), x, .02, rnd(-4, 1.6)).scale.y = .55 }
    const flakes = []; for (let i = 0; i < 320; i++) flakes.push(spark(g, "#ffffff", rnd(.02, .06), rnd(-5, 5), rnd(0, 4.5), rnd(-6, 2.5), rnd(.5, 1)))
    // 1: blood stained ski pole, 2: radio with cut cable
    rod(g, V(.15, .05, .55), V(1.05, .12, -.05), .02, M("#1a1a20", { metalness: .7, roughness: .3 })); add(g, new THREE.TorusGeometry(.075, .012, 8, 28), M("#111"), .28, .065, .46, -1.4); box(g, .15, .055, .05, M("#c4201a"), 1.08, .12, -.07, .6)
    for (let i = 0; i < 16; i++) add(g, new THREE.CircleGeometry(rnd(.012, .06), 14), M("#a50d18", { roughness: .2 }), .45 + rnd(-.25, .3), .008 + i * .0002, .45 + rnd(-.2, .22), -Math.PI / 2)
    cyl(g, .16, .18, .42, M("#5a3a22"), -1.0, .21, .1); cyl(g, .165, .165, .02, M("#f0f6ff"), -1, .43, .1); box(g, .13, .25, .07, M("#14161c", { roughness: .3 }), -1, .57, .1, .3); rod(g, V(-1.03, .69, .09), V(-1.05, .88, .08), .012, M("#111")); box(g, .08, .06, .008, glow("#7fd0a0", .7), -.99, .6, .14, .3); rod(g, V(-.94, .48, .14), V(-.74, .02, .35), .008, M("#111")); rod(g, V(-.68, .02, .4), V(-.48, .02, .48), .008, M("#111"))
    return { spots: [V(.55, .1, .32), V(-1, .66, .12)], bg: sky([[0, "#0d1b38"], [.55, "#2b4570"], [1, "#6a85b0"]]), amb: ["#cfe0ff", "#5a6c90", 1.5], flakes }
  },
  startup(g) { // rooftop bar over Berlin, woman at the small table
    floor(g, planks("#4a4650", 6), { roughness: .3 }); moon(g, 2.8, 4.4, -14); stars(g, 40, 3.5, 7, -14)
    for (let i = 0; i < 44; i++) { const x = -8 + i * .38 + rnd(-.1, .1), h = rnd(.5, 1.5), z = -10 - rnd(0, 2); box(g, rnd(.3, .55), h, .3, M(["#232c4a", "#2b3454", "#1c2440"][i % 3]), x, h / 2, z); for (let k = 0; k < h * 9; k++) box(g, .045, .05, .02, glow(rnd() > .2 ? "#ffd58a" : "#cfe4ff", 1.6), x + rnd(-.14, .14), rnd(.15, h - .05), z + .17) }
    cyl(g, .05, .12, 2.7, M("#8a93a8"), .35, 1.35, -9, 16); ball(g, .27, M("#c8d2e4", { metalness: .8, roughness: .25, flatShading: true }), .35, 2.8, -9); cyl(g, .07, .09, .3, M("#8a93a8"), .35, 3.15, -9); for (let i = 0; i < 8; i++) { cyl(g, .025, .025, .12, M(i % 2 ? "#e8e8ee" : "#c4302a"), .35, 3.35 + i * .12, -9, 10) } spark(g, "#ff4a3a", .4, .35, 4.3, -9); for (let i = 0; i < 14; i++) spark(g, "#ffe0a0", .09, .35 + Math.cos(i * .45) * .27, 2.8, -9 + Math.sin(i * .45) * .27)
    box(g, 1.3, .9, .5, M("#6a6478"), -2.2, .7, -9.4); ball(g, .55, M("#4f7a74", { roughness: .4 }), -2.2, 1.3, -9.4).scale.y = 1.15; cyl(g, .05, .1, .35, GOLD(), -2.2, 2.05, -9.4)
    box(g, 9, .06, .08, M("#d8c090", { metalness: .7 }), 0, 1.0, -3); add(g, new THREE.PlaneGeometry(9, .9), GLASS(), 0, .5, -3); for (let i = -6; i <= 6; i++) rod(g, V(i * .7, 0, -3), V(i * .7, 1, -3), .02, STEEL())
    for (let i = -5; i <= 5; i++) { ball(g, .03, glow("#ffd88a", 3), i * .55, 2.75 - Math.cos(i * .28) * .1, -1.6); spark(g, "#ffb347", .25, i * .55, 2.75 - Math.cos(i * .28) * .1, -1.6) }
    cyl(g, .55, .55, .04, M("#2a2428", { roughness: .18, metalness: .5 }), 0, .76, .1, 48); cyl(g, .035, .035, .74, STEEL(), 0, .38, .1); cyl(g, .28, .3, .03, STEEL(), 0, .02, .1); const y = .782
    flute(g, -.05, y, -.12); candle(g, -.42, y, .02, .07, 1.6); cyl(g, .045, .035, .16, GOLD(), -.34, y + .08, -.24); flowers(g, -.34, y + .24, -.24, .11, ["#b0122a", "#8a0c1f"], 26); box(g, .22, .045, .11, M("#e8c870", { metalness: .9, roughness: .25 }), -.22, y + .025, .42, .25)
    chair(g, .72, .15, -Math.PI / 2 - .25, "#2a2428", "#c8b27a", { metal: .8, plain: true })
    const w = new THREE.Group(); w.position.set(.72, 0, .15); w.rotation.y = -Math.PI / 2 - .25; g.add(w); const dress = M("#d9b56a", { metalness: .75, roughness: .34, flatShading: true }), skin = M("#c48a68"), hair = M("#1c0f0a", { roughness: .4 }); lathe(w, [[.14, 0], [.15, .2], [.13, .42], [.165, .6], [.06, .68]], dress, 0, .52, .02).rotation.x = .16; for (const s of [-.09, .09]) { rod(w, V(s, .54, 0), V(s, .52, .34), .085, dress); rod(w, V(s, .52, .34), V(s, .06, .42), .055, dress) } cyl(w, .04, .05, .12, skin, 0, 1.24, .12); const hd = ball(w, .1, skin, 0, 1.37, .15); hd.scale.set(.9, 1.12, .95); const h1 = ball(w, .115, hair, 0, 1.42, .11); h1.scale.set(1.05, .95, 1.05); const h2 = ball(w, .11, hair, 0, 1.22, .04); h2.scale.set(1.25, 1.75, .75); rod(w, V(-.15, 1.1, .1), V(-.16, .84, .26), .038, dress); rod(w, V(-.16, .84, .26), V(-.03, 1.24, .25), .03, dress); ball(w, .035, skin, -.02, 1.27, .24); rod(w, V(.15, 1.1, .1), V(.17, .83, .3), .038, dress); rod(w, V(.17, .83, .3), V(.02, .81, .5), .03, dress)
    lamp(g, "#ffc47a", 5, -.9, 1.7, 1); lamp(g, "#7aa0ff", 5, 1.6, 2, -.6)
    // 1: the locked laptop, 2: the term sheet
    const lap = new THREE.Group(); lap.position.set(.05, y, .17); lap.rotation.y = .85; g.add(lap); box(lap, .34, .016, .24, M("#b8bec8", { metalness: .85, roughness: .25 }), 0, .008, 0); const lid = new THREE.Group(); lid.position.set(0, .016, -.12); lid.rotation.x = -.28; lap.add(lid); box(lid, .34, .23, .012, M("#b8bec8", { metalness: .85, roughness: .25 }), 0, .115, 0); add(lid, new THREE.PlaneGeometry(.31, .2), new THREE.MeshBasicMaterial({ map: tex(512, 330, (c) => { c.fillStyle = "#141c34"; c.fillRect(0, 0, 512, 330); c.strokeStyle = "#ffd25a"; c.lineWidth = 16; c.beginPath(); c.arc(256, 120, 42, Math.PI, 0); c.stroke(); c.fillStyle = "#ffd25a"; c.fillRect(196, 118, 120, 92); c.fillStyle = "#fff"; for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(160 + i * 32, 268, 8, 0, 7); c.fill() } }) }), 0, .115, .0075); for (let r = 0; r < 4; r++) for (let k = 0; k < 11; k++) box(lap, .024, .004, .024, M("#2a2e38"), -.14 + k * .028, .018, -.075 + r * .032)
    const sheet = add(g, new THREE.PlaneGeometry(.21, .29), new THREE.MeshStandardMaterial({ map: tex(420, 580, (c) => { c.fillStyle = "#f4ecd8"; c.fillRect(0, 0, 420, 580); c.fillStyle = "#4a4438"; for (let i = 0; i < 16; i++) c.fillRect(44, 70 + i * 28, 260 + (i % 4) * 22, 7); c.fillStyle = "#222"; c.font = "bold 48px serif"; c.fillText("4.800.000", 92, 530); c.fillStyle = "#c4201a"; c.fillRect(80, 508, 260, 12) }) }), .33, y + .004, .36, -Math.PI / 2, 0, -.35)
    return { spots: [V(.05, y + .14, .12), V(.33, y + .03, .36)], bg: sky([[0, "#0f1a3c"], [.55, "#2a3566"], [.8, "#5a4a78"], [1, "#2a2440"]]), amb: ["#dce4ff", "#4a3450", 1.3] }
  },
  dinner(g) { // table for two, candle and rose, a shadow behind the pane
    floor(g, planks("#3f2012", 6), { roughness: .4 }); wall(g, 14, 7, "#4a261a", 0, 3.5, -5)
    for (let i = -6; i <= 6; i++) box(g, .06, 3.4, .05, M("#2a1309", { roughness: .35 }), i * .7, 1.7, -4.95)
    box(g, 1.5, 2.3, .1, M("#2c160c", { roughness: .3 }), 1.55, 1.45, -1.9); add(g, new THREE.PlaneGeometry(1.22, 1.95), glow("#5a7290", .75), 1.55, 1.5, -1.84)
    const sil = M("#0a1018", { transparent: true, opacity: .82 }); const sh = ball(g, .16, sil, 1.65, 1.72, -1.82); sh.scale.set(1, 1.2, .08); const bd = ball(g, .34, sil, 1.65, 1.18, -1.82); bd.scale.set(1.1, 1.35, .05)
    const drops = []; for (let i = 0; i < 130; i++) drops.push(box(g, .006, rnd(.02, .07), .004, glow("#d8e8ff", .55), 1.55 + rnd(-.58, .58), rnd(.55, 2.45), -1.795))
    box(g, .06, 1.95, .05, M("#2c160c"), 1.55, 1.5, -1.78)
    for (const [x, z] of [[-1.9, -3.6], [-.5, -4.3]]) { const yy = cloth(g, x, z, .9, .9, .74, "#cfc2b0"); candle(g, x, yy, z, .2, 1.6); wine(g, x - .2, yy, z, null); wine(g, x + .22, yy, z + .1, null); chair(g, x - .75, z, Math.PI / 2, "#5a1a20", "#2a1208") }
    for (let i = 0; i < 22; i++) spark(g, "#ffbe66", rnd(.07, .2), rnd(-3.5, 1), rnd(1.3, 2.4), -4.85, .6)
    const y = cloth(g, 0, 0, 1.3, 1.05, .76, "#ece0d0")
    for (const s of [-1, 1]) { plate(g, s * .3, y, s * .06 + .1); fork(g, s * .3 - .21, y, s * .06 + .12, .1 * s); fork(g, s * .3 + .21, y, s * .06 + .12, .1 * s) }
    cyl(g, .035, .045, .17, GLASS(), -.04, y + .085, -.2); rod(g, V(-.04, y + .02, -.2), V(-.02, y + .33, -.2), .006, M("#3a6a2a")); const rose = V(-.02, y + .35, -.2); for (let i = 0; i < 12; i++) ball(g, .026, M("#c0102a", { emissive: "#40000a" }), rose.x + rnd(-.03, .03), rose.y + rnd(-.02, .025), rose.z + rnd(-.03, .03)); ball(g, .03, M("#4a7a32"), .02, y + .2, -.2).scale.set(1.5, .25, .7)
    const c1 = candle(g, .17, y, -.16, .2, 2.6)
    box(g, .26, .025, .14, M("#8a0c1c"), .52, y + .012, -.04, .35); lamp(g, "#ffb060", 3.5, -.6, 1.8, .9)
    chair(g, -.95, .05, Math.PI / 2, "#5a1a20", "#2a1208"); chair(g, .95, .05, -Math.PI / 2, "#5a1a20", "#2a1208")
    // 1: wine glass with lipstick, 2: menu card with notes
    const gl = wine(g, -.42, y, -.12, "#8a0c20", 1.25); const lip = ball(gl, .014, M("#e0203a", { emissive: "#60000c" }), .016, .222, .036); lip.scale.set(1.5, .6, .4); wine(g, .44, y, -.22, "#8a0c20", 1.15)
    add(g, new THREE.PlaneGeometry(.19, .27), new THREE.MeshStandardMaterial({ map: tex(380, 540, (c) => { c.fillStyle = "#f8efd6"; c.fillRect(0, 0, 380, 540); c.strokeStyle = "#b08a3a"; c.lineWidth = 8; c.strokeRect(18, 18, 344, 504); c.fillStyle = "#3a2a18"; c.textAlign = "center"; c.font = "italic 52px serif"; c.fillText("Menü", 190, 90); c.font = "34px serif"; ["Vorspeise", "Hauptgang", "Dessert"].forEach((t, i) => c.fillText(t, 190, 180 + i * 80)); c.fillStyle = "#b0121c"; c.font = "bold 40px sans-serif"; c.fillText("21:15 Garten!", 190, 470) }) }), .06, y + .004, .34, -Math.PI / 2, 0, -.18)
    return { spots: [V(-.42, y + .24, -.12), V(.06, y + .03, .34)], bg: sky([[0, "#24110c"], [1, "#4a2418"]]), amb: ["#ffdcb8", "#3a1e14", 1.2], drops, flame: c1 }
  },
  klassentreffen(g) { // gym after the party: balloons, tinsel, the school chair and desk
    floor(g, planks("#c58a4a", 5), { roughness: .2, metalness: .1 }); wall(g, 16, 7, "#4a4272", 0, 3.5, -7)
    for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) box(g, .5, .55, .02, glow("#5a7ab8", .55), -4.6 + i * .56, 2.6 + k * .62, -6.97)
    box(g, 6, .12, .5, M("#a83a52"), 1.2, 2.25, -6.7); for (let i = 0; i < 26; i++) rod(g, V(-1.7 + i * .23, 2.3, -6.5), V(-1.7 + i * .23, 2.8, -6.5), .014, M("#d8506a")); rod(g, V(-1.8, 2.82, -6.5), V(4.2, 2.82, -6.5), .03, M("#d8506a"))
    for (let i = 0; i < 150; i++) box(g, .022, rnd(1.4, 1.8), .008, M("#f5c93a", { metalness: .9, roughness: .2, emissive: "#8a6400", emissiveIntensity: .8 }), -.7 + i * .018, rnd(.9, 1.0), -6 + rnd(-.06, .06), rnd(-.5, .5))
    lamp(g, "#ffd23a", 30, .7, 1.1, -5.4); lamp(g, "#ff4ac0", 18, 3, 2.2, -3); lamp(g, "#4a9aff", 16, -3, 2.6, -3.5)
    const bunt = (a, b, n) => { for (let i = 0; i < n; i++) { const p = a.clone().lerp(b, i / (n - 1)); p.y -= Math.sin(i / (n - 1) * Math.PI) * .3; add(g, new THREE.ConeGeometry(.09, .2, 3), M(["#ff5d8f", "#f4f4f8", "#5ac8fa"][i % 3]), p.x, p.y, p.z, Math.PI) } }; bunt(V(-3, 2.6, -5), V(3.4, 2.5, -5), 30)
    for (let i = 0; i < 46; i++) box(g, .025, rnd(.8, 2), .004, M(["#f8a8d0", "#ffffff", "#c8a8ff"][i % 3], { emissive: "#503050" }), rnd(1.1, 2.9), rnd(2.6, 3.4), rnd(-3.4, -2.6), rnd(-1, 1))
    const balloons = new THREE.Group(); g.add(balloons); const bc = ["#ff7ab8", "#6ab0ff", "#ffd86a", "#c08aff", "#ff9ad0"]; for (let i = 0; i < 16; i++) { const p = V(-1.05 + rnd(-.45, .45), 2.15 + rnd(-.35, .45), -1.1 + rnd(-.25, .25)); const b = ball(balloons, .17, M(bc[i % 5], { roughness: .15, metalness: .25, emissive: bc[i % 5], emissiveIntensity: .18 }), p.x, p.y, p.z); b.scale.y = 1.22; rod(balloons, p.clone().add(V(0, -.2, 0)), V(-.62, .52, -.45), .002, M("#ddd")) }
    for (const [x, y, z] of [[2.2, 2.4, -5.5], [-2.9, 1.9, -5.8]]) for (let i = 0; i < 8; i++) ball(g, .13, glow(bc[(i + 1) % 5], .5), x + rnd(-.3, .3), y + rnd(-.3, .3), z + rnd(-.15, .15))
    for (const [x, z, c] of [[-1.9, -2.2, "#6ab0ff"], [-1.55, -1.9, "#ff7ab8"]]) ball(g, .15, M(c, { roughness: .2 }), x, .15, z)
    chair(g, -.45, -.3, .35, "#b05a28", "#2a2c34", { metal: .85 })
    const desk = new THREE.Group(); desk.position.set(.72, 0, -.35); desk.rotation.y = -.25; g.add(desk); const fr = M("#2a2c34", { metalness: .85, roughness: .3 }); box(desk, .6, .045, .44, M("#c87838", { roughness: .25 }), 0, .74, 0); box(desk, .56, .025, .4, fr, 0, .63, 0); for (const sx of [-.27, .27]) for (const sz of [-.19, .19]) rod(desk, V(sx * 1.07, 0, sz * 1.07), V(sx, .73, sz), .018, fr); rod(desk, V(-.28, .25, -.2), V(.28, .25, -.2), .014, fr)
    for (let i = 0; i < 500; i++) add(g, new THREE.PlaneGeometry(.04, .025), M(bc[i % 5], { side: THREE.DoubleSide }), rnd(-3, 3), .004 + i * .000004, rnd(-4, 2), -Math.PI / 2, 0, rnd(0, 3))
    // 1: the yearbook on the desk, 2: torn name tag next to a sneaker
    for (const s of [-1, 1]) box(desk, .2, .022, .28, M("#efe8d4"), s * .103, .78, 0); box(desk, .43, .012, .3, M("#1f3a6a"), 0, .768, 0); const ph = add(desk, new THREE.PlaneGeometry(.17, .2), new THREE.MeshStandardMaterial({ map: tex(340, 400, (c) => { c.fillStyle = "#c9c2b0"; c.fillRect(0, 0, 340, 400); c.fillStyle = "#4a463e"; for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(50 + k * 80, 80 + r * 105, 26, 0, 7); c.fill(); c.fillRect(24 + k * 80, 108 + r * 105, 52, 52) } c.strokeStyle = "#e03040"; c.lineWidth = 9; for (let i = 0; i < 14; i++) { c.beginPath(); c.moveTo(100 + rnd(0, 60), 150 + rnd(0, 70)); c.lineTo(100 + rnd(0, 60), 150 + rnd(0, 70)); c.stroke() } }) }), .103, .793, 0, -Math.PI / 2)
    const tag = add(g, new THREE.PlaneGeometry(.26, .16), new THREE.MeshStandardMaterial({ map: tex(400, 250, (c) => { c.fillStyle = "#fbf7ee"; c.fillRect(0, 0, 400, 250); c.fillStyle = "#d0222c"; c.fillRect(0, 0, 400, 66); c.fillStyle = "#fff"; c.font = "bold 40px sans-serif"; c.textAlign = "center"; c.fillText("HALLO, ICH BIN", 200, 47); c.fillStyle = "#22306a"; c.font = "italic 80px serif"; c.fillText("Quir…", 180, 175) }) }), -.55, .008, .65, -Math.PI / 2, 0, .3)
    const sn = new THREE.Group(); sn.position.set(-.9, 0, .5); sn.rotation.y = .6; g.add(sn); box(sn, .3, .045, .12, M("#f4f4f4"), 0, .025, 0, 0, .02); box(sn, .26, .07, .11, M("#d8d4cc"), -.01, .08, 0, 0, .035); box(sn, .11, .07, .105, M("#d8d4cc"), -.08, .12, 0, 0, .03); for (let i = 0; i < 4; i++) box(sn, .012, .006, .09, M("#fff"), .0 + i * .03, .118, 0)
    return { spots: [V(.72, .82, -.35), V(-.55, .05, .65)], bg: sky([[0, "#1c1840"], [1, "#4a3a72"]]), amb: ["#e8dcff", "#6a4a60", 1.3], balloons }
  },
}
// where the visitor stands: eye point and what they look at
const CAM = { vorhang: [V(.1, 1.75, 4.2), V(.15, 1.45, -2)], yacht: [V(.05, 1.75, 3.9), V(0, .75, -1.2)], dorffest: [V(.05, 1.75, 3.9), V(.05, 1.35, -.8)], hochzeit: [V(.15, 1.7, 3.6), V(.25, 1.0, -1.2)], skihuette: [V(.05, 1.8, 4.1), V(.1, .85, -1.6)], startup: [V(-.15, 1.62, 3.1), V(.15, 1.15, -.8)], dinner: [V(0, 1.75, 2.75), V(.12, 1.0, -.4)], klassentreffen: [V(.05, 1.6, 3.6), V(0, 1.05, -.8)] }

window.Scene3D = function (host, onSpot) {
  let ren; try { ren = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }) } catch { return null }
  ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFShadowMap; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.2; host.appendChild(ren.domElement)
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .05, 100), pos = V(0, 1.7, 4), look = V(0, 1, 0), wantPos = pos.clone(), wantLook = look.clone(), v = V(0, 0, 0)
  let group, set, id, focus = -1, yaw = 0, pitch = 0, drag = null, touched = false
  const spots = [0, 1].map((k) => { const b = document.createElement("button"); b.className = "hsp"; b.textContent = k + 1; b.onclick = () => onSpot(focus === k ? -1 : k); b.onpointerdown = (e) => e.stopPropagation(); host.appendChild(b); return b })
  function aim() { const [e, t] = CAM[id]; if (focus < 0) { wantPos.copy(e); wantLook.copy(t) } else { const s = set.spots[focus]; wantPos.copy(e).lerp(s, .55); wantPos.y = Math.max(wantPos.y, s.y + .55); wantLook.copy(s) } }
  function load(next) {
    if (group) { scene.remove(group); group.traverse((o) => { o.geometry?.dispose(); o.material?.map && o.material.map !== halo && o.material.map.dispose(); o.shadow?.map?.dispose() }) }
    id = next; focus = -1; yaw = pitch = 0; touched = false; seed = 3; group = new THREE.Group(); scene.add(group); set = SETS[id](group)
    scene.background = set.bg; const [a, b, p] = set.amb; group.add(new THREE.HemisphereLight(a, b, p))
    const sun = new THREE.DirectionalLight(a, 1.25); sun.position.set(2.5, 6, 3.5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, far: 20 }); sun.shadow.bias = -.001; group.add(sun)
    aim(); pos.copy(wantPos).add(V(0, .15, .7)); look.copy(wantLook)
  }
  const el = ren.domElement
  el.onpointerdown = (e) => { drag = [e.clientX, e.clientY, yaw, pitch]; touched = true; el.setPointerCapture(e.pointerId) }
  el.onpointermove = (e) => { if (!drag) return; yaw = Math.max(-.6, Math.min(.6, drag[2] + (e.clientX - drag[0]) * .004)); pitch = Math.max(-.12, Math.min(.35, drag[3] + (e.clientY - drag[1]) * .002)) }
  el.onpointerup = el.onpointercancel = () => (drag = null)
  const size = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; ren.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < 1.1 ? 2 * Math.atan(Math.tan(.36) / Math.min(1, w / h) ) * 180 / Math.PI : 41; cam.updateProjectionMatrix() }
  const ro = new ResizeObserver(size); ro.observe(host)
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches
  let seen = true; const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting)); io.observe(host)
  function frame(ms) {
    if (!host.isConnected) { ro.disconnect(); io.disconnect(); ren.dispose(); ren.forceContextLoss(); return }
    requestAnimationFrame(frame); if (!seen || !set) return
    const s = ms / 1000
    pos.lerp(wantPos, .06); look.lerp(wantLook, .08)
    const sway = !touched && focus < 0 && !still ? Math.sin(s * .35) * .1 : 0
    v.copy(pos).sub(look).applyAxisAngle(V(0, 1, 0), -(yaw + sway)); v.y += pitch * v.length(); cam.position.copy(look).add(v); cam.lookAt(look)
    if (!still) {
      if (set.flakes) set.flakes.forEach((f) => { f.position.y -= .006; f.position.x += Math.sin(s + f.position.y * 3) * .002; if (f.position.y < 0) f.position.y = 4.5 })
      if (set.drops) set.drops.forEach((d) => { d.position.y -= .012; if (d.position.y < .55) d.position.y = 2.45 })
      if (set.flame) set.flame.l.intensity = 2.6 + Math.sin(s * 11) * .25 + Math.sin(s * 27) * .15
      if (set.wheel) set.wheel.rotation.z = s * .08
      if (set.balloons) set.balloons.position.y = Math.sin(s * .8) * .03
    }
    ren.render(scene, cam)
    set.spots.forEach((p, k) => { v.copy(p); v.y += .12; v.project(cam); const b = spots[k]; b.style.left = (v.x + 1) / 2 * 100 + "%"; b.style.top = (1 - v.y) / 2 * 100 + "%"; b.hidden = v.z > 1 || Math.abs(v.x) > .97 || Math.abs(v.y) > .95; b.classList.toggle("on", focus === k) })
  }
  requestAnimationFrame(frame)
  return { load(n) { load(n); size() }, focus(k) { focus = k; touched = true; yaw = pitch = 0; aim() }, label(k, t) { spots[k].setAttribute("aria-label", t) } }
}
