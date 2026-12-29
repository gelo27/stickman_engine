// Плавання: кроль із правильним креном (вгору йде плече руки, що проноситься), високим ліктем, шестиударною роботою ніг і вдихом убік
export default rep => {
rep("roll = Math.sin(f) * 0.42 * G, pit = lerp(0.14, 1.36, G)", "roll = -Math.sin(f + 0.35) * 0.50 * G, pit = lerp(0.14, 1.40, G)");
rep("qmul(qX(lerp(0.1, 1.44, G)), qY(roll * 0.6))", "qmul(qX(lerp(0.1, 1.46, G)), qY(roll * 0.55))");
rep("P.force(V(0, clamp((W - 0.14 - P.p[1]) * 700", "P.force(V(0, clamp((W - 0.17 - P.p[1]) * 700");
rep("a = f + (i ? Math.PI : 0), up = qrot(C.q, UP)", "a0 = wrapPi(f + (i ? Math.PI : 0)), a = a0 + 0.32 * Math.sin(a0) * G, up = qrot(C.q, UP)"); // під водою рука йде повільніше, над водою — швидше
rep("add(mul(up, 0.50 * c), add(mul(ft, n > 0 ? 0.42 * n : 0.22 * n), mul(lf, 0.04 + (n < 0 ? 0.14 * -n : 0))))", "add(mul(up, c > 0 ? 0.53 * c : 0.40 * c), add(mul(ft, n > 0 ? 0.40 * n : 0.17 * n), mul(lf, n < 0 ? 0.02 + 0.20 * -n : 0.02 - 0.10 * n * (1 - Math.abs(c)))))");
rep("norm(add(mul(lf, 0.8), mul(ft, G > 0.5 ? -0.5 : 0)))", "norm(add(mul(lf, n < 0 ? 0.55 : 0.9), add(mul(ft, G > 0.5 ? (n < 0 ? -1 : -0.35) : 0), mul(up, 0.25 * G))))");
rep("const kk = Math.sin(f * 2.2 + (i ? Math.PI : 0)),", "const kp = f * 3 + (i ? Math.PI : 0), kk = Math.sin(kp), kv = 1 + 0.35 * fast,");
rep("qX(0.02 + 0.26 * kk), G), 0.4, 0.7)", "qmul(qZ(-s * 0.02), qX(-0.03 - 0.17 * kv * kk)), G), 0.7, 0.8)"); // удар іде від стегна, коліно й гомілка відстають, як батіг
rep("0.28 - 0.22 * Math.cos(f * 2.2 + (i ? Math.PI : 0)), G)), 0.4, 0.7)", "0.20 + 0.20 * kv * Math.max(-0.6, Math.sin(kp - 1.15)), G)), 0.6, 0.8)");
rep("this.set(J_NECK, qmul(qX(-0.6 * G), qY(roll * 1.2)), 1, 1)", "{ const br = smooth(0.2, 0.9, -Math.sin(f)) * (Math.floor(f / 12.566) % 2 ? 1 : 0); this.set(J_NECK, qmul(qX(-0.42 * G), qY((-roll * 0.9 + 0.75 * br) * G)), 1, 1); }"); // обличчя вниз-уперед, вдих через раз
};
