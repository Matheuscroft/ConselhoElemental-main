/**
 * Grava os desenhos das musas do Ateliê em public/atelie/musas: `<id>.svg` (o rosto, para os medalhões) e
 * `<id>-inteira.svg` (a figura de vaso). Rodar de novo só quando um desenho mudar: node scripts/desenhos/desenhar-musas.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ROSTOS, rosto } from './musas-rostos.mjs';
import { vaso } from './musas-vasos.mjs';

const pasta = fileURLToPath(new URL('../../public/atelie/musas/', import.meta.url));
mkdirSync(pasta, { recursive: true });
for (const id of Object.keys(ROSTOS)) { writeFileSync(`${pasta}${id}.svg`, `${rosto(id)}\n`); writeFileSync(`${pasta}${id}-inteira.svg`, `${vaso(id)}\n`); }
console.log(`${Object.keys(ROSTOS).length} musas desenhadas.`);
