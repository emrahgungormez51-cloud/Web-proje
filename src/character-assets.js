// Shared animated human asset pipeline for CITY TYCOON.
// Human GLBs are CC0 assets from Gobkit's public free library. The manifest
// is fetched once; models are cached and cloned with SkeletonUtils so every
// pedestrian owns an independent skeleton and AnimationMixer.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';

const MANIFEST_URL = 'https://gobkit.com/api/free';
const PICK_URL = 'https://gobkit.com/api/pick?n=16';
const loader = new GLTFLoader();
let cataloguePromise;
const modelPromises = new Map();

function isHuman(entry) {
  const name = String(entry?.name || entry?.id || '').toLowerCase();
  return entry?.rigged === true && !/(minion|animal|bird|fish|shark|rhino|corgi|duck|bat|whale|hippo|jelly|platypus|insect|dinosaur)/.test(name);
}

async function getCatalogue() {
  if (!cataloguePromise) cataloguePromise = (async () => {
    let manifest;
    try {
      const response = await fetch(MANIFEST_URL, { mode: 'cors', cache: 'force-cache' });
      if (!response.ok) throw new Error('Gobkit manifest HTTP ' + response.status);
      manifest = await response.json();
    } catch (error) {
      console.warn('[CITY TYCOON] Human model catalogue unavailable:', error);
      return [];
    }
    const entries = [];
    for (const pack of manifest.packs || []) {
      for (const model of pack.models || []) {
        if (isHuman(model)) entries.push({ ...model, fps: model.fps || pack.fps || 30 });
      }
    }
    for (const model of manifest.characters || []) {
      if (isHuman(model)) entries.push(model);
    }
    if (!entries.length) {
      try {
        const response = await fetch(PICK_URL, { mode: 'cors', cache: 'force-cache' });
        if (response.ok) {
          const picked = await response.json();
          for (const item of (Array.isArray(picked) ? picked : picked.models || [])) {
            if (isHuman(item)) entries.push(item);
          }
        }
      } catch (error) {
        console.warn('[CITY TYCOON] Character fallback catalogue unavailable:', error);
      }
    }
    return entries.filter((entry, index, all) => entry.url && all.findIndex(x => x.url === entry.url) === index);
  })();
  return cataloguePromise;
}

function getModel(entry) {
  if (!modelPromises.has(entry.url)) {
    modelPromises.set(entry.url, new Promise((resolve, reject) => {
      loader.load(entry.url, resolve, undefined, reject);
    }));
  }
  return modelPromises.get(entry.url);
}

function buildClips(gltf, entry) {
  const source = gltf.animations || [];
  if (source.length > 1) return source;
  if (!source.length) return [];
  const timeline = source[0];
  const ranges = entry.animations || entry.animation?.clips || entry.animation?.ranges || [];
  if (ranges.length && typeof ranges[0] === 'object') {
    return ranges.map(range => THREE.AnimationUtils.subclip(
      timeline, range.name, range.from, range.to + 1, entry.fps || entry.animation?.fps || 30
    ));
  }
  return source;
}

export async function createAnimatedHuman(variant = 0, height = 1.78) {
  const catalogue = await getCatalogue();
  if (!catalogue.length) return null;
  const entry = catalogue[Math.abs(variant) % catalogue.length];
  const gltf = await getModel(entry);
  const root = cloneSkeleton(gltf.scene);
  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(root);
  const size = bounds.getSize(new THREE.Vector3());
  const scale = height / Math.max(size.y, 0.001);
  root.scale.setScalar(scale);
  root.position.y -= bounds.min.y * scale;
  root.traverse(object => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
    if (object.material) {
      object.material = Array.isArray(object.material)
        ? object.material.map(material => material.clone())
        : object.material.clone();
    }
  });
  const mixer = new THREE.AnimationMixer(root);
  const clips = buildClips(gltf, entry);
  const actions = new Map();
  for (const clip of clips) actions.set(clip.name.toLowerCase(), mixer.clipAction(clip));
  const idle = actions.get('idle') || actions.values().next().value;
  idle?.reset().play();
  return {
    root, mixer, actions, current: idle,
    play(name, fade = 0.18) {
      const next = actions.get(String(name).toLowerCase()) || idle;
      if (!next || next === this.current) return;
      next.reset().fadeIn(fade).play();
      this.current?.fadeOut(fade);
      this.current = next;
    },
    update(dt) { mixer.update(dt); },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
    }
  };
}
