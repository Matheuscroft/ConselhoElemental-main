/** "sáb., 26 de dez., 20:00", no fuso de quem lê. Com o ano só quando não é o corrente. */
export const quandoEm = (instante: string) => {
  const data = new Date(instante);
  return data.toLocaleString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', ...(data.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) });
};
