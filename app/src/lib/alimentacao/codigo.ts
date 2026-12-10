/**
 * Código de barras → Open Food Facts (ADR-011, fase 2): base aberta (ODbL), consulta pública por código, sem chave.
 * Só o código sai do aparelho. O que vier preenche o cadastro para a pessoa conferir com o rótulo antes de salvar.
 */
import { CAMPOS_DO_ROTULO, type EntradaDeAlimento, type Nutrientes } from './alimentos';

/** EAN-8, UPC-A, EAN-13 ou GTIN-14 com o dígito verificador certo; o resto não é código de produto. */
export function codigoDeProduto(texto: string): string | null {
  const codigo = texto.replace(/[\s-]/g, '');
  if (!/^(\d{8}|\d{12,14})$/.test(codigo)) return null;
  const soma = [...codigo.slice(0, -1)].reverse().reduce((total, digito, i) => total + Number(digito) * (i % 2 ? 1 : 3), 0);
  return (10 - soma % 10) % 10 === Number(codigo.at(-1)) ? codigo : null;
}

const CAMPOS_DA_BASE: Record<keyof Nutrientes, string> = {
  kcal: 'energy-kcal_100g', carbo: 'carbohydrates_100g', acucares: 'sugars_100g', acucaresAdicionados: 'added-sugars_100g',
  proteina: 'proteins_100g', gordura: 'fat_100g', saturadas: 'saturated-fat_100g', trans: 'trans-fat_100g', fibra: 'fiber_100g', sodio: 'sodium_100g',
};

export type RascunhoDeAlimento = Partial<EntradaDeAlimento>;

const objeto = (valor: unknown): Record<string, unknown> => valor && typeof valor === 'object' ? valor as Record<string, unknown> : {};
const texto = (valor: unknown, limite: number): string => typeof valor === 'string' ? valor.trim().slice(0, limite) : '';

/** Da resposta da base para o cadastro. Dado de comunidade: o que for impossível fica em branco. */
export function daBaseAberta(resposta: unknown, codigo: string): RascunhoDeAlimento | null {
  const produto = objeto(objeto(resposta).product);
  if (!Object.keys(produto).length) return null;
  const valores = objeto(produto.nutriments);
  const nutrientes = {} as Record<keyof Nutrientes, number | null>;
  for (const { id } of CAMPOS_DO_ROTULO) {
    const bruto = Number(valores[CAMPOS_DA_BASE[id]] ?? NaN);
    // Na base o sódio vem em gramas; no rótulo (e aqui), em mg.
    const valor = id === 'sodio' ? bruto * 1000 : bruto;
    const teto = id === 'kcal' ? 900 : id === 'sodio' ? 100_000 : 100;
    nutrientes[id] = Number.isFinite(valor) && valor >= 0 && valor <= teto ? Math.round(valor * 10) / 10 : null;
  }
  const porcao = Number(produto.serving_quantity ?? NaN);
  const nomeDaPorcao = texto(produto.serving_size, 30);
  const base = /ml|\bl\b|cl/i.test(nomeDaPorcao) ? 'ml' : 'g';
  return {
    ...(nutrientes as unknown as Nutrientes), codigo, base,
    nome: texto(produto.product_name_pt, 80) || texto(produto.product_name, 80),
    marca: texto(produto.brands, 60).split(',')[0].trim(),
    medidas: Number.isFinite(porcao) && porcao > 0 && porcao <= 5000 ? [{ nome: '1 porção', quantidade: porcao }] : [],
  };
}

export type Consulta = { situacao: 'achou'; alimento: RascunhoDeAlimento } | { situacao: 'nao_achou' } | { situacao: 'falhou' };

export async function consultarCodigo(codigo: string, buscar: typeof fetch = fetch): Promise<Consulta> {
  const campos = 'product_name,product_name_pt,brands,serving_quantity,serving_size,nutriments';
  try {
    const resposta = await buscar(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(codigo)}.json?fields=${campos}`,
      { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(10_000) });
    if (resposta.status === 404) return { situacao: 'nao_achou' };
    if (!resposta.ok) return { situacao: 'falhou' };
    const alimento = daBaseAberta(await resposta.json(), codigo);
    return alimento ? { situacao: 'achou', alimento } : { situacao: 'nao_achou' };
  } catch { return { situacao: 'falhou' }; }
}
