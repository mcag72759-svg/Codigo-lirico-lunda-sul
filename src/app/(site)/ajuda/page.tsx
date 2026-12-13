export const metadata = { title: "Ajuda e regras" };

export default function AjudaPage() {
  return (
    <>
      <h1>Ajuda e regras</h1>

      <section className="card stack">
        <h2>Regras da comunidade</h2>
        <ul>
          <li>Publique conteúdo criativo, legal e do seu próprio trabalho ou com autorização.</li>
          <li>Respeite as pessoas. Sem discurso de ódio, ameaças, assédio ou conteúdo sexual.</li>
          <li>Não publique spam, burlas nem anúncios enganosos.</li>
          <li>Respeite os direitos de autor. Indique sempre a autoria de obras de terceiros.</li>
        </ul>
      </section>

      <section className="card stack">
        <h2>Denúncias e moderação</h2>
        <p>
          Pode denunciar qualquer publicação, comentário ou pessoa pelo menu ⋯. A equipa analisa cada denúncia.
          Uma publicação denunciada por três pessoas diferentes fica oculta automaticamente até revisão.
        </p>
      </section>

      <section className="card stack">
        <h2>Conta e segurança</h2>
        <p>
          Pode alterar a palavra-passe e terminar sessões em Definições. Se alterar a palavra-passe, as outras
          sessões são terminadas.
        </p>
      </section>

      <section className="card stack">
        <h2>Mensagens e negociações</h2>
        <p>
          As mensagens são privadas entre as pessoas envolvidas. Nas negociações, confirme os detalhes por escrito
          e nunca partilhe dados bancários ou códigos de acesso.
        </p>
      </section>

      <section className="card stack">
        <h2>Dados pessoais</h2>
        <p>
          Guardamos apenas o necessário para o funcionamento da conta. Palavras-passe são guardadas de forma cifrada
          e os endereços IP são guardados apenas em forma de código (hash).
        </p>
        <p className="small muted">
          Termos de utilização e política de privacidade completos devem ser revistos por um profissional jurídico
          antes do lançamento público.
        </p>
      </section>
    </>
  );
}
