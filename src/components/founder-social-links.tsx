const profiles = [
  { platform: "Facebook", name: "Aguinaldo AG Eigi", mark: "f" },
  { platform: "YouTube", name: "MC AG EIGI", mark: "▶" },
  { platform: "TikTok", name: "MC AG EIGI", mark: "♪" },
  { platform: "Instagram", name: "Aguinaldo AG mudico", mark: "◎" },
  { platform: "X / Twitter", name: "MC AG", mark: "X" },
];

export default function FounderSocialLinks() {
  return (
    <section className="founder-social-card" id="redes-oficiais" aria-labelledby="founder-social-title">
      <div className="founder-social-heading">
        <span className="social-eyebrow">PERFIS OFICIAIS</span>
        <span className="founder-social-signature">MC AG EIGI · CORAÇÃO DE PRATA</span>
      </div>
      <h2 id="founder-social-title">Acompanha o fundador nas redes sociais.</h2>
      <p>Os nomes de perfil oficiais associados ao fundador do Código Lírico.</p>
      <ul className="founder-social-list">
        {profiles.map(profile => (
          <li key={profile.platform}>
            <span className="founder-social-mark" aria-hidden="true">{profile.mark}</span>
            <span className="founder-social-copy">
              <small>{profile.platform}</small>
              <strong>{profile.name}</strong>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
