// @ шлях дорогою для перехожих машин
import { hyp, wrapPi } from '../core/math.js';
import { LEVEL } from './config.js';

// ---- перехожі: куля пройшла поруч — сміливіші й вправніші йдуть перекатом убік, із-під гранати — геть від неї
// ============================================================================
//  ПЕРЕХОЖІ ЗА КЕРМОМ: їздять кільцем, пригальмовують у поворотах і перед людьми, сигналять, об'їжджають, тікають.
//  Здалеку водій і машина їдуть за дорогою без фізики («привид»: рухоме тіло, як пікап), зблизька — усе справжнє;
//  перехід тієї ж миті, з тією самою позою й швидкістю.
// ============================================================================
// v — спокійна швидкість, side — наскільки правіше середини їде, bk — як різко гальмує заздалегідь; lat — бічне прискорення в повороті [спокійно, тікає]
// far/near — де переходить на спрощений розрахунок і назад; honk — коли й як часто сигналить; bolt — як часто газує, коли до нього лізуть; round — скільки чекає, перш ніж об'їхати; mad — скільки терпить гарячий водій, перш ніж вийти розбиратися
export const TRAF = { suv: { v: 7.8, side: 0, bk: 3.4, lat: [3.0, 6.0] }, pickup: { v: 7.6, side: 0, bk: 3.4, lat: [3.0, 6.0] }, sport: { v: 10, side: 0, bk: 4.2, lat: [4.0, 8.0] }, drift: { v: 9.4, side: 0, bk: 4.2, lat: [4.0, 7.5] }, volt: { v: 9, side: 0, bk: 3.8, lat: [3.4, 6.8] }, scooter: { v: 6.6, side: 1.5, bk: 3, lat: [2.8, 4.8] }, car: { v: 8.2, side: 0, bk: 3.6, lat: [3.2, 6.5] }, bike: { v: 5.2, side: 1.7, bk: 2.6, lat: [2.6, 4.2] }, kick: { v: 5.0, side: 1.9, bk: 2.6, lat: [2.2, 3.4] }, far: 18, near: 14.5, honk: [0.7, 1.7], round: 2.6, mad: 7, flee: 1.8, own: 16, react: { dumb: 0.55, plain: 0.38, smart: 0.24 }, bolt: { bold: 0.15, timid: 0.45, hot: 0.2, calm: 0.2 } };
let RD_ = null;
const RA_ = [0, 0, 0, 1, 0], RT_ = [0, 0];
function road_() { const P = LEVEL.road; if (RD_ !== null && RD_.P === P) return RD_; const S = [0], n = P.length; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; S.push(S[i] + hyp(b[0] - a[0], b[1] - a[1])); } return RD_ = { P, S, n, L: S[n] }; }
function roadPt(s, o) { const R = road_(), S = R.S; s = ((s % R.L) + R.L) % R.L; let a = 0, b = R.n; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } const p = R.P[a], q = R.P[(a + 1) % R.n], t = (s - S[a]) / (S[a + 1] - S[a]); o[0] = p[0] + (q[0] - p[0]) * t; o[1] = p[1] + (q[1] - p[1]) * t; return o; }
export function roadAt(s, side, o = RA_) { // точка смуги, напрям і кривина: вліво — додатна
  const T = RT_; let x = 0, z = 0; roadPt(s, T); x += T[0] * 0.5; z += T[1] * 0.5; roadPt(s - 1.3, T); const ax = T[0], az = T[1]; roadPt(s + 1.3, T); const bx = T[0], bz = T[1]; x += (ax + bx) * 0.25; z += (az + bz) * 0.25; roadPt(s + 3, T); const h1 = Math.atan2(T[0] - ax, T[1] - az); roadPt(s - 3, T); const h0 = Math.atan2(bx - T[0], bz - T[1]), h = h0 + wrapPi(h1 - h0) / 2; o[2] = Math.sin(h); o[3] = Math.cos(h); o[4] = wrapPi(h1 - h0) / 1.7 / Math.max(1, 1); o[0] = x - o[3] * side; o[1] = z + o[2] * side; o[4] = wrapPi(h1 - h0) / 2; return o;
}
export function roadNear(x, z, s0, side) { // де він зараз на кільці: поруч із попереднім місцем або скрізь
  const L = road_().L; let b = 1e9, bs = 0; const g = (a, e, k) => { for (let s = a; s <= e; s += k) { const q = roadAt(s, side), d = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (d < b) { b = d; bs = s; } } }; if (s0 !== null) g(s0 - 2, s0 + 5, 0.5); if (s0 === null || b > 64) { b = 1e9; g(0, L, 1.5); } const c = bs; g(c - 0.4, c + 0.4, 0.2); return [bs, Math.sqrt(b)];
}
