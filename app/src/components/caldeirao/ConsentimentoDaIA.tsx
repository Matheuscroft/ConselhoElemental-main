/** O aviso antes de qualquer envio para a IA. */
export function ConsentimentoDaIA({ oQue, marcado, aoMudar }: { oQue: string; marcado: boolean; aoMudar: (valor: boolean) => void }) {
  return <label className="caldeirao-consentimento">
    <input type="checkbox" checked={marcado} onChange={event => aoMudar(event.target.checked)} />
    <span>Concordo em enviar {oQue} para o Google (Gemini) ler. O app não guarda; o Google trata o envio pelas regras dele e,
      no plano gratuito, pode usá-lo para melhorar os serviços.</span>
  </label>;
}
