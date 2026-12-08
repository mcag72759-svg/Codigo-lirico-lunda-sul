import Link from "next/link";

export default function RecoverAccessPage() {
  const subject = encodeURIComponent("Pedido de recuperação de conta — Código Lírico");
  const body = encodeURIComponent("Olá, equipa do Código Lírico.\n\nPretendo recuperar o acesso à minha conta.\nTelefone ou e-mail associado: \nNome do perfil: \n\nPosso confirmar a titularidade da conta por um meio seguro.\n");
  return (
    <main className="artist-studio-page">
      <Link className="admin-back-link" href="/">← Voltar à página inicial</Link>
      <header className="artist-studio-heading">
        <span className="section-kicker">SEGURANÇA DA CONTA · CÓDIGO LÍRICO</span>
        <h1>Recupera o teu<br /><em>acesso.</em></h1>
        <p>Para proteger as contas, a palavra-passe só pode ser alterada depois de confirmar que és o titular.</p>
      </header>
      <section className="admin-publish-form">
        <h2>Como recuperar a conta</h2>
        <p>O sistema ainda não tem um serviço automático de envio de códigos por SMS ou e-mail. Por isso, a recuperação é feita com um código único emitido pela administração depois da verificação da conta.</p>
        <p>Envia o telefone ou e-mail associado e o nome do teu perfil. Nunca envies a tua palavra-passe a ninguém.</p>
        <a className="button button-light admin-submit" href={`mailto:mcag72759@gmail.com?subject=${subject}&body=${body}`}>Pedir código de recuperação ↗</a>
        <p className="admin-security-note">Depois de receberes o código privado, abre a opção abaixo para definir uma nova palavra-passe.</p>
        <Link className="underlined-link" href="/artista/cadastro#ativacao-antiga">Já tenho o código — actualizar palavra-passe ↗</Link>
      </section>
    </main>
  );
}
