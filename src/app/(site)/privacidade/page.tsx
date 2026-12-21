import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Política de Privacidade",
  description: "Como o Código Lírico Lunda Sul utiliza e protege dados da conta.",
};

const sections = [
  ["1. Dados que tratamos", "Podemos tratar o nome apresentado, nome de utilizador, contacto de acesso, tipo de conta, localidade, géneros ou áreas criativas, biografia, fotografias, publicações, reacções, comentários, contactos de suporte e registos técnicos necessários para manter a plataforma segura."],
  ["2. Para que usamos os dados", "Os dados são usados para criar e proteger a conta, apresentar o perfil e as publicações, permitir pesquisa e recomendações, enviar notificações, gerir mensagens e oportunidades, prevenir abuso, responder a denúncias e melhorar o funcionamento do serviço."],
  ["3. Conteúdo público", "O nome público, identificador, perfil e conteúdos que publicas podem ser vistos por visitantes e partilhados fora da plataforma. Não publiques números de telefone, moradas privadas, documentos ou informação sensível no texto público."],
  ["4. Segurança", "As palavras-passe são guardadas como hashes, as sessões utilizam cookies protegidos e os ficheiros passam por validações de tipo e tamanho. Nenhum sistema é completamente infalível; comunica à equipa qualquer actividade suspeita."],
  ["5. Serviços e fornecedores", "A plataforma utiliza fornecedores técnicos para alojamento, base de dados, armazenamento de ficheiros e entrega de conteúdos. Esses fornecedores podem processar dados estritamente necessários para disponibilizar o serviço, sujeitos às respectivas condições."],
  ["6. Conservação", "Conservamos dados enquanto a conta e as funcionalidades relacionadas estiverem activas ou durante o tempo necessário para segurança, prevenção de fraude, resolução de denúncias e obrigações aplicáveis. A eliminação de uma publicação pode não remover cópias já partilhadas por terceiros."],
  ["7. Cookies e sessão", "O Código Lírico utiliza um cookie de sessão para manter a autenticação. A aplicação pode utilizar armazenamento local técnico para funcionamento da PWA e recursos essenciais. Não deve guardar palavras-passe no armazenamento do navegador."],
  ["8. Partilha e controlo", "Não vendemos os teus dados pessoais. Os dados podem ser partilhados com fornecedores técnicos necessários ou quando tal for exigido para proteger pessoas, a plataforma ou cumprir obrigações legais. As publicações públicas são disponibilizadas a quem visita o site."],
  ["9. Os teus pedidos", "Podes pedir correcção de dados de perfil, apoio para recuperar ou encerrar a conta e esclarecimentos sobre informação associada à tua conta através dos canais de suporte disponibilizados na plataforma. Podemos pedir confirmação da identidade antes de executar um pedido."],
  ["10. Alterações", "Esta política pode ser actualizada para reflectir novas funcionalidades, fornecedores ou medidas de segurança. A versão mais recente ficará disponível nesta página."],
];

export default function PrivacidadePage() {
  return (
    <article className="card legal-page stack">
      <p className="register-eyebrow">CÓDIGO LÍRICO LUNDA SUL</p>
      <h1>Política de Privacidade</h1>
      <p className="muted small">Versão inicial · 21 de Dezembro de 2026</p>
      <p>Esta página resume os dados usados pela plataforma e os controlos disponíveis para a tua conta.</p>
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
