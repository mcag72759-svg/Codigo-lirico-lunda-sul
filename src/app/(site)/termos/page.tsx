import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Termos de Utilização",
  description: "Regras de utilização da plataforma Código Lírico Lunda Sul.",
};

const sections = [
  ["1. Sobre o serviço", "O Código Lírico Lunda Sul é uma plataforma comunitária para descobrir, publicar e partilhar música, vídeos, poesia, fotografias, eventos, oportunidades e parcerias criativas. O serviço pode ser actualizado, limitado ou temporariamente suspenso para manutenção e segurança."],
  ["2. Conta e segurança", "Cada pessoa deve fornecer informação verdadeira, manter o contacto actualizado e proteger a sua palavra-passe. Não partilhes credenciais nem uses a conta de outra pessoa. A equipa pode pedir confirmação adicional quando existirem sinais de abuso ou risco para a conta."],
  ["3. Conteúdo publicado", "Continuas a ser responsável pelos textos, gravações, imagens, vídeos e ligações que publicas. Só deves carregar material que criaste ou para o qual tens autorização. Ao publicar, autorizas o Código Lírico a alojar, converter tecnicamente, apresentar e distribuir esse conteúdo dentro das funcionalidades da plataforma, sem adquirir a propriedade da tua obra."],
  ["4. Conduta", "Não são permitidos conteúdos ilegais, ameaças, assédio, discurso de ódio, exploração sexual, fraude, spam, malware, violação de privacidade, falsificação de identidade ou utilização não autorizada de obras protegidas. Não uses a plataforma para prejudicar outras pessoas ou sistemas."],
  ["5. Moderação e denúncias", "As publicações podem aparecer sem aprovação prévia. A equipa pode analisar denúncias, limitar a distribuição, ocultar ou remover conteúdo e suspender contas quando necessário para proteger a comunidade. Sempre que possível, a medida será registada e comunicada ao utilizador."],
  ["6. Direitos de autor", "Se acreditas que uma publicação utiliza a tua obra sem autorização, envia uma denúncia com a ligação do conteúdo e informação que permita verificar a titularidade. O envio de uma denúncia não garante remoção automática."],
  ["7. Serviços externos", "Algumas funcionalidades dependem de serviços externos, como alojamento de ficheiros, reprodução de vídeo ou ligações para outros sites. Esses serviços têm termos e políticas próprios. O Código Lírico não controla a disponibilidade ou o conteúdo de sites externos."],
  ["8. Disponibilidade", "A plataforma é disponibilizada conforme a capacidade técnica existente. Podem ocorrer interrupções, manutenção ou alterações de funcionalidades. Não publiques a única cópia de uma obra importante; mantém sempre uma cópia própria dos teus ficheiros."],
  ["9. Encerramento da conta", "Podes deixar de utilizar a plataforma e pedir apoio à equipa através dos canais disponíveis dentro do serviço. Conteúdo necessário para resolver denúncias, abusos, segurança ou obrigações legais pode ser conservado durante o período adequado."],
  ["10. Actualizações", "Estes termos podem ser revistos quando o serviço ou as suas regras mudarem. A versão em vigor será publicada nesta página. A continuação da utilização após a publicação das alterações significa que tomaste conhecimento da nova versão."],
];

export default function TermosPage() {
  return (
    <article className="card legal-page stack">
      <p className="register-eyebrow">CÓDIGO LÍRICO LUNDA SUL</p>
      <h1>Termos de Utilização</h1>
      <p className="muted small">Versão inicial · 21 de Dezembro de 2026</p>
      <p>Estes termos explicam as regras básicas para utilizar a plataforma. Lê-os antes de criares uma conta ou publicares conteúdo.</p>
      {sections.map(([title, body]) => (
        <section key={title} className="stack legal-section">
          <h2>{title}</h2>
          <p>{body}</p>
        </section>
      ))}
      <p className="muted small">Esta é uma versão operacional inicial e deve ser revista por assessoria jurídica em Angola antes de ser tratada como aconselhamento ou garantia de conformidade legal.</p>
    </article>
  );
}
