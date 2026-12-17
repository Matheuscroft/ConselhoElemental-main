import test from 'node:test';import assert from 'node:assert/strict';import React from 'react';import {renderToStaticMarkup}from'react-dom/server';import{loadComponent}from'../elemental/load-component.mjs';
const{ElementalTimer}=loadComponent('src/components/elemental/ElementalTimer.tsx');
const tela=props=>renderToStaticMarkup(React.createElement(ElementalTimer,{element:'ar',running:true,title:'Atividade temporária',time:'01:24:05',elapsedSeconds:5045,onToggle(){},onComplete(){},...props}));
test('all four elemental clocks keep exact supplied time, labelled interaction and working pause/completion affordances',()=>{
 for(const element of ['fogo','agua','ar','terra'])for(const running of [true,false]){
  const html=tela({element,running});
  assert.match(html,new RegExp('data-element="'+element+'"'));assert.match(html,new RegExp('data-running="'+running+'"'));assert.match(html,/role="timer"[^>]* aria-label="Tempo decorrido: 01:24:05"/);assert.match(html,/Sentir a energia de/);assert.match(html,running?/>Pausar<\//:/>Retomar<\//);assert.match(html,/>Concluir<\//);assert.match(html,/Pode bloquear a tela/);
 }
});
test('the plan shows in the legend: how long, when it ends, when paused and once it is met',()=>{
 assert.match(tela({elapsedSeconds:60,plannedMinutes:25}),/termina às \d\d:\d\d/);
 assert.match(tela({elapsedSeconds:60,plannedMinutes:25,running:false}),/pausado/);
 const cumprido=tela({elapsedSeconds:1560,plannedMinutes:25});assert.match(cumprido,/data-meta="true"/);assert.match(cumprido,/cumpridos/);
 assert.match(tela({plannedMinutes:undefined}),/Foco livre/);
});
test('a cycle with steps uses the same screen: its name, the step, what comes next and one tap per step',()=>{
 const html=tela({title:'Meditar',etapas:{ciclo:'Rotina da manhã',atual:1,feitas:[true,false,false],proxima:'Escrever',tempoTotal:90,aoVoltar(){},aoFinalizar(){},aoCancelar(){}}});
 assert.match(html,/Rotina da manhã/);assert.match(html,/Etapa 2 de 3/);assert.match(html,/Depois: <b>Escrever<\/b>/);assert.match(html,/Concluir etapa/);assert.equal((html.match(/data-feita/g)||[]).length,1);
});
