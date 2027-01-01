// @ настрої: як радість, страх чи злість змінюють фразу
export const INTENTS = {
  auto: {
    pace: 1, comma: 1, pauseMul: 1, gain: 1, pitch: 0, range: 1,
    slopeMul: 1, stressLift: 1, crest: 0.56, end: 0, decay: 0.10,
    oqShift: 0, taShift: 0, contourStyle: 'neutral'
  },
  joyful: {
    pace: 1.07, comma: 0.82, pauseMul: 0.86, gain: 1.06, pitch: 1.0, range: 1.24,
    slopeMul: 0.65, stressLift: 1.32, crest: 0.45, end: -0.65, periodEndOverride: -1.45,
    decay: 0.06, vowelDur: 1.04, unstressedDur: 0.96, burstMul: 1.08, tiltMul: 1.14,
    oqShift: -0.04, taShift: -0.003, reaction: 'lively', contourStyle: 'bouncy'
  },
  excited: {
    pace: 1.15, comma: 0.72, pauseMul: 0.76, gain: 1.12, pitch: 1.35, range: 1.38,
    slopeMul: 0.52, stressLift: 1.48, crest: 0.38, end: -0.55, periodEndOverride: -1.25,
    decay: 0.04, vowelDur: 1.05, unstressedDur: 0.89, burstMul: 1.20, tiltMul: 1.22,
    oqShift: -0.06, taShift: -0.004, reaction: 'lively', contourStyle: 'excited'
  },
  surprised: {
    pace: 0.96, comma: 1.16, pauseMul: 1.06, gain: 1.10, pitch: 1.8, range: 1.56,
    slopeMul: 0.15, stressLift: 1.40, crest: 0.28, end: 0.95, periodEndOverride: 0.75,
    decay: 0.08, vowelDur: 1.10, unstressedDur: 0.96, burstMul: 1.18, tiltMul: 1.18,
    breathAdd: 0.025, oqShift: 0.02, taShift: -0.002, reaction: 'lively', contourStyle: 'surprised'
  },
  angry: {
    pace: 1.11, comma: 0.72, pauseMul: 0.74, gain: 1.16, pitch: 0.6, range: 1.42,
    slopeMul: 1.35, stressLift: 1.75, crest: 0.22, end: -1.25, periodEndOverride: -3.4,
    decay: 0.03, vowelDur: 0.95, unstressedDur: 0.84, burstMul: 1.45, tiltMul: 1.44,
    jitterMul: 1.75, oqShift: -0.11, taShift: -0.008, reaction: 'lively', contourStyle: 'angry'
  },
  // Страх (CREMA-D): високий, вузький, трохи тремтливий голос майже у звичному темпі, гучніший, але ледь яскравіший.
  scared: {
    pace: 1.04, comma: 0.9, pauseMul: 0.92, gain: 1.04, pitch: 2, range: 0.8,
    slopeMul: 0.7, stressLift: 1.1, crest: 0.4, end: -0.3, periodEndOverride: -0.9,
    decay: 0.06, vowelDur: 1.0, unstressedDur: 0.95, burstMul: 1.05, tiltMul: 1.05,
    breathAdd: 0.03, tremor: 0.1, jitterMul: 1.4, oqShift: 0.02, taShift: 0, reaction: 'lively', contourStyle: 'scared'
  },
  // Слова крізь сміх: повільніше, вище й з подихом, голосні розтягнуто поштовхами сміху.
  laughing: {
    pace: 0.92, comma: 1.0, pauseMul: 1.0, gain: 1.04, pitch: 1.0, range: 1.25,
    slopeMul: 0.6, stressLift: 1.3, crest: 0.45, end: -0.5, periodEndOverride: -1.3,
    decay: 0.06, vowelDur: 1.15, unstressedDur: 1.0, burstMul: 1.0, tiltMul: 1.05,
    breathAdd: 0.06, oqShift: 0.03, taShift: 0.004, reaction: 'lively', contourStyle: 'laughing'
  },
  // Слова крізь сльози: повільно, високо, тремтливо й з подихом, з довгими паузами на схлипи.
  crying: {
    pace: 0.84, comma: 1.5, pauseMul: 1.6, gain: 0.9, pitch: 1.0, range: 1.1,
    slopeMul: 1.2, stressLift: 0.9, crest: 0.55, end: -0.8, periodEndOverride: -2.4,
    decay: 0.2, vowelDur: 1.2, unstressedDur: 1.05, burstMul: 0.75, tiltMul: 0.8,
    breathAdd: 0.07, tremor: 0.2, jitterMul: 1.6, softOnset: true,
    oqShift: 0.08, taShift: 0.012, reaction: 'trailing', contourStyle: 'crying'
  },
  sad: {
    pace: 0.82, comma: 1.45, pauseMul: 1.38, gain: 0.86, pitch: -2.2, range: 0.74,
    slopeMul: 1.50, stressLift: 0.68, crest: 0.60, end: -0.90, periodEndOverride: -3.2,
    decay: 0.24, vowelDur: 1.24, unstressedDur: 1.08, burstMul: 0.72, tiltMul: 0.72,
    breathAdd: 0.065, tremor: 0.12, jitterMul: 1.35, softOnset: true,
    oqShift: 0.11, taShift: 0.014, reaction: 'trailing', contourStyle: 'sad'
  },
  tender: {
    pace: 0.90, comma: 1.22, pauseMul: 1.14, gain: 0.94, pitch: 0.5, range: 0.94,
    slopeMul: 0.78, stressLift: 1.10, crest: 0.52, end: -0.55, periodEndOverride: -1.65,
    decay: 0.13, vowelDur: 1.14, unstressedDur: 1.02, burstMul: 0.70, tiltMul: 0.80,
    breathAdd: 0.045, softOnset: true,
    oqShift: 0.08, taShift: 0.010, reaction: 'soft', contourStyle: 'tender'
  },
  confused: {
    pace: 0.86, comma: 1.65, pauseMul: 1.42, gain: 0.94, pitch: 0.3, range: 1.20,
    slopeMul: 0.10, stressLift: 0.85, crest: 0.72, end: 1.10, periodEndOverride: 1.7,
    decay: 0.08, vowelDur: 1.12, unstressedDur: 1.02, burstMul: 0.84, tiltMul: 0.88,
    breathAdd: 0.035, softOnset: true, oqShift: 0.06, taShift: 0.007, reaction: 'soft', contourStyle: 'confused'
  },
  sarcastic: {
    pace: 0.89, comma: 1.34, pauseMul: 1.18, gain: 1.02, pitch: -1.0, range: 1.35,
    slopeMul: 0.22, stressLift: 0.48, crest: 0.74, end: 0.45, periodEndOverride: -1.4,
    decay: 0.06, vowelDur: 1.26, unstressedDur: 0.92, burstMul: 1.10, tiltMul: 1.16,
    nasalAdd: 0.10, oqShift: -0.05, taShift: -0.003, reaction: 'soft', contourStyle: 'sarcastic'
  },
  quiet: {
    pace: 0.90, comma: 1.25, pauseMul: 1.18, gain: 0.56, pitch: -1.5, range: 0.62,
    slopeMul: 0.85, stressLift: 0.75, crest: 0.58, end: -0.45, periodEndOverride: -2.1,
    decay: 0.18, vowelDur: 1.06, unstressedDur: 1.0, burstMul: 0.62, tiltMul: 0.68,
    breathAdd: 0.105, voiceScale: 0.72, softOnset: true,
    oqShift: 0.13, taShift: 0.018, reaction: 'trailing', contourStyle: 'quiet'
  },
  whisper: {
    pace: 0.91, comma: 1.28, pauseMul: 1.20, gain: 0.92, pitch: 0, range: 0.42,
    slopeMul: 0.50, stressLift: 0.50, crest: 0.56, end: -0.2, periodEndOverride: -0.8,
    decay: 0.16, vowelDur: 1.08, unstressedDur: 1.0, burstMul: 0.86, tiltMul: 1.06,
    breathAdd: 0.80, voiceScale: 0.025, softOnset: true,
    oqShift: 0.22, taShift: 0.030, reaction: 'trailing', contourStyle: 'whisper'
  }
};
