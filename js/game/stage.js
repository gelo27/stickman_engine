// @ renderer, сцена, камера, екземпляр Sim
import * as THREE from 'three';
import { Sim } from '../sim/Sim.js';
import { buildBody } from '../view/bodyMesh.js';
import { Crowd } from '../view/Crowd.js';
import { buildScene } from '../view/scene.js';
import { vehArt } from '../view/vehicleArt.js';
import { $ } from './dom.js';
import { gs } from './state.js';



export const canvas = $('c'), phone = matchMedia('(pointer:coarse)').matches, renderer = new THREE.WebGLRenderer({ canvas, antialias: !phone, powerPreference: 'high-performance' });
export const prMax = () => Math.min(devicePixelRatio || 1, gs.lite ? 1 : phone ? 1.5 : 1.75);
gs.PR = prMax();
renderer.setPixelRatio(gs.PR);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
export const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, 0.08, 400), sim = new Sim({ auto: true }), world = sim.w, truck = sim.truck, humans = sim.humans, me = sim.me;
const S = buildScene(scene, renderer), kit = buildBody(phone ? 0.026 : 0.0165), low = buildBody(phone ? 0.042 : 0.036), va = vehArt(scene, sim.vehs, phone, o => renderer.compileAsync(o, cam, scene));
export { S, va };
export const crowd = new Crowd(scene, [kit, low], phone), puppets = [];
