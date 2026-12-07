import test from 'node:test';
import assert from 'node:assert/strict';
import { loadComponent } from '../elemental/load-component.mjs';
const { subscribeMotionPreference, readMotionPreference } = loadComponent('src/components/motion/useMotionPreference.ts');

test('motion preference responds to OS changes and removes its listener', () => {
  const previous=globalThis.window;
  const media=new EventTarget();media.matches=false;
  globalThis.window={matchMedia(query){assert.equal(query,'(prefers-reduced-motion: reduce)');return media;}};
  try {
    let notifications=0; const cleanup=subscribeMotionPreference(()=>notifications++);
    assert.equal(readMotionPreference(),false);
    media.matches=true;media.dispatchEvent(new Event('change'));
    assert.equal(notifications,1);assert.equal(readMotionPreference(),true);
    cleanup();media.matches=false;media.dispatchEvent(new Event('change'));
    assert.equal(notifications,1);
  } finally { if(previous===undefined)delete globalThis.window;else globalThis.window=previous; }
});
