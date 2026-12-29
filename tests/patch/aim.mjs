// Рух із прицілом: ноги й таз ідуть за напрямком руху, корпус скручується до цілі. Тож хода боком чи назад — та сама відточена хода, а не «довгий крок і приставити»
export default rep => {
  rep("const STR = {", "const AIMW = { hip: 1.6, tw: 0.98, turn: 0.35, back: 0.35, rate: 8 }; // як далеко таз відвертається від цілі, скільки бере на себе корпус; ціна повороту таза й ходи спиною вперед: у бік можна йти обома способами, береться той, де менше крутитись\nconst STR = {");
  rep("    if (!st) X.pit = X.dip = X.tw = X.roll = 0;", `    { let ho = 0; const v = hyp(this.vt[0], this.vt[1]), free = yawTo != null && st && !N.stag && !this.pu && !lg && !this.pick && !this.saving && !load && !body && !tk;
      if (free && v > 0.2) { const f = wrapPi(Math.atan2(this.vt[0], this.vt[1]) - yawTo), b = wrapPi(f + Math.PI), h0 = this.ho || 0, cost = x => Math.abs(x - h0) * AIMW.turn + Math.max(0, Math.abs(x) - AIMW.hip) * 3, a = cost(f) <= cost(b) + AIMW.back ? f : b; ho = clamp(a, -AIMW.hip, AIMW.hip) * smooth(0.2, 0.7, v); }
      this.ho = (this.ho || 0) + clamp(ho - (this.ho || 0), -AIMW.rate * dt, AIMW.rate * dt); this.twa = free ? 1 : 0; if (free) { X.tw += clamp(wrapPi(yawTo - this.yaw), -AIMW.tw, AIMW.tw); yawTo += this.ho; } }
    if (!st) X.pit = X.dip = X.tw = X.roll = 0;`);
  rep("clamp(wl > 0.1 ? wrapPi(Math.atan2(this.want[0], this.want[1]) - this.yaw) * 0.4 : 0, -0.32, 0.32)", "clamp(wl > 0.1 && !this.twa ? wrapPi(Math.atan2(this.want[0], this.want[1]) - this.yaw) * 0.4 : 0, -0.32, 0.32)");
};
