import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadComponent } from '../elemental/load-component.mjs';
import { fixture } from './load-store.mjs';
const { CycleDailyCounter } = loadComponent('src/components/cycles/CycleDailyCounter.tsx');
const { subscribeMotionPreference, readMotionPreference } = loadComponent('src/components/motion/useMotionPreference.ts');
const day = new Date(2026,9,25,12);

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

test('counter exposes actual quantity beyond goal while its visual fill stays capped', () => {
  const {store}=fixture();const habit=store.getState().addHabit({title:'Ler'});
  store.getState().configureHabitDailyTracking(habit.id,{unit:'páginas',step:2,target:3});
  store.getState().recordHabitQuantity(habit.id,day);store.getState().recordHabitQuantity(habit.id,day);
  const html=renderToStaticMarkup(React.createElement(CycleDailyCounter,{habit:store.getState().habits[0],date:day,onConfigure(){},onRecord(){},onRemove(){}}));
  assert.match(html,/scaleX\(1\)/);assert.match(html,/4 de 3 páginas/);
  assert.match(html,/Somar 2 páginas a Ler/);assert.match(html,/Meta atingida/);
});
