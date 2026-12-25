const CONSENSO = { nome: 'Consenso AASM/SRS, 2015', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4434546/' };
const NHLBI = { nome: 'NHLBI (EUA), How Sleep Affects Your Health', url: 'https://www.nhlbi.nih.gov/health/sleep-deprivation/health-effects' };
const CDC = { nome: 'CDC (EUA), About Sleep', url: 'https://www.cdc.gov/sleep/about/index.html' };

const EFEITOS: ReadonlyArray<readonly [string, string]> = [
  ['Atenção e reação', 'A reação fica mais lenta, fica mais difícil se concentrar e os erros aumentam.'],
  ['Memória e aprendizado', 'É dormindo que o cérebro firma o que aprendeu; com pouco sono, aprender e lembrar custa mais.'],
  ['Humor', 'Lidar com as emoções fica mais difícil, e o sono curto frequente está associado a depressão.'],
  ['Fome', 'O hormônio da fome sobe e o da saciedade cai, e dá mais vontade de comer.'],
  ['Imunidade', 'A defesa do corpo responde pior e pode ficar mais difícil enfrentar infecções comuns.'],
  ['Direção', 'O risco de acidente aumenta. Com sono ao volante, o certo é parar.'],
  ['Acúmulo', 'Várias noites perdendo uma ou duas horas se somam e o desempenho cai bem mais do que parece.'],
];

/** O que o sono curto faz, em geral (decisão 5 do ADR-010): informativo, sem falar da pessoa e sem diagnóstico. */
export function SonoCurto({ aoDispensar }: { aoDispensar: () => void }) {
  return <aside className="repouso-aviso" aria-labelledby="repouso-sono-curto">
    <h3 id="repouso-sono-curto">O que o sono curto faz</h3>
    <p>Deslize para ver os sete efeitos.</p>
    <dl tabIndex={0} aria-label="Efeitos do sono curto">{EFEITOS.map(([titulo, texto]) => <div key={titulo}><dt>{titulo}</dt><dd>{texto}</dd></div>)}</dl>
    <p className="repouso-fontes">Fontes: {[CONSENSO, NHLBI, CDC].map((fonte, i) => <span key={fonte.url}>{i > 0 && ' · '}<a href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}</a></span>)}. O consenso trata de adultos que dormem menos de 7 h com frequência.</p>
    <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoDispensar}>Fechar</button>
  </aside>;
}
