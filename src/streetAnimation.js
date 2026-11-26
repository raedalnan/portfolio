import { AnimationClip, AnimationMixer, PropertyBinding } from 'three';

function oneCycle(clip, duration) {
  const tracks = clip.tracks.map(source => {
    const track = source.clone();
    const size = source.getValueSize();
    const first = source.times[0];
    const times = [];
    const values = [];
    for (let index = 0; index < source.times.length; index++) {
      const offset = source.times[index] - first;
      if (offset >= duration - .00001) break;
      times.push(offset);
      values.push(...source.values.subarray(index * size, (index + 1) * size));
    }
    times.push(duration);
    values.push(...source.values.subarray(0,size));
    track.times = new Float32Array(times);
    track.values = new Float32Array(values);
    return track;
  });
  return new AnimationClip(clip.name, duration, tracks, clip.blendMode);
}

export function createStreetMixers(scene, clips) {
  const cameraMixer = new AnimationMixer(scene);
  const motionMixer = new AnimationMixer(scene);
  const periods = new Map();
  const idleBones = new Set();
  scene.traverse(object => {
    if (object.userData.hoverLoopSeconds) periods.set(object.name, object.userData.hoverLoopSeconds);
    if (object.userData.idleLoopSeconds) {
      object.traverse(child => {if (child.isBone) idleBones.add(child.name);});
      periods.set('idle', object.userData.idleLoopSeconds);
    }
  });
  let cameraDuration = 0;
  for (const clip of clips) {
    if (!clip.tracks.length || !(clip.duration > 0)) continue;
    if (clip.name === 'Pedestrian view') {
      cameraMixer.clipAction(clip).play();
      cameraDuration = clip.duration;
      continue;
    }
    const target = PropertyBinding.parseTrackName(clip.tracks[0].name).nodeName;
    let period = periods.get(target);
    if (clip.tracks.some(track => idleBones.has(PropertyBinding.parseTrackName(track.name).nodeName))) {
      period = periods.get('idle');
    }
    motionMixer.clipAction(period && period <= clip.duration ? oneCycle(clip, period) : clip).play();
  }
  return {motionMixer,cameraMixer,cameraDuration};
}
