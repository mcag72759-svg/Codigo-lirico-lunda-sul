# 100 algoritmos adicionais de inteligência algorítmica

Este catálogo acrescenta os IDs **31–130** aos 30 algoritmos sociais de base. Os 100 módulos são executados no motor TypeScript e têm pontuação equivalente no PostgreSQL através da migração `0008_algoritmos_ia_100.sql`.

## O que significa “IA” nesta implementação

É inteligência algorítmica determinística e explicável, não um modelo generativo ou uma rede neural treinada. Cada módulo transforma sinais reais da plataforma em pontuações normalizadas entre -1 e 1. O ranking aplica um peso individual de **0,015** por módulo para que nenhum dos sinais novos domine sozinho o Início.

Não exige API externa, chave paga, recolha de GPS, inferência de dados sensíveis ou perfilamento oculto. Os sinais derivam de publicações, reacções, comentários, partilhas, visualizações, relações explícitas, géneros declarados, preferências de formato, dados públicos do perfil e datas de eventos.

## Catálogo

| ID | Algoritmo | Identificador | Área | Objectivo |
|---:|---|---|---|---|
| 31 | **Frescor 6h** | `frescor_seis_horas` | ranking | Favorece publicações recentes na janela curta. |
| 32 | **Frescor diário** | `frescor_diario` | ranking | Equilibra actualidade com conteúdo ainda relevante. |
| 33 | **Cauda longa** | `cauda_longa` | ranking | Mantém conteúdo útil durante vários dias. |
| 34 | **Conversa profunda** | `conversa_profunda` | ranking | Valoriza comentários em relação a reacções superficiais. |
| 35 | **Conversão de reacções** | `conversao_reacoes` | ranking | Mede reacções em proporção às visualizações. |
| 36 | **Eficiência de interacção** | `eficiencia_interacao` | ranking | Compara interacções com a exposição recebida. |
| 37 | **Partilha natural** | `partilha_natural` | ranking | Reconhece partilhas proporcionais à audiência. |
| 38 | **Diálogo comunitário** | `dialogo_comunidade` | ranking | Distingue publicações que geram conversa. |
| 39 | **Contexto completo** | `contexto_completo` | ranking | Combina texto, título e media. |
| 40 | **Título presente** | `titulo_presente` | ranking | Valoriza títulos úteis sem os tornar obrigatórios. |
| 41 | **Riqueza textual** | `riqueza_textual` | ranking | Mede contexto textual sem avaliar opinião. |
| 42 | **Densidade de palavras** | `densidade_palavras` | ranking | Reconhece descrições com contexto suficiente. |
| 43 | **Hashtags equilibradas** | `hashtags_equilibradas` | discovery | Favorece etiquetas úteis e evita excesso. |
| 44 | **Afinidade áudio** | `afinidade_audio` | discovery | Dá sinal a publicações em formato áudio. |
| 45 | **Afinidade vídeo** | `afinidade_video` | discovery | Dá sinal a publicações em formato vídeo. |
| 46 | **Afinidade imagem** | `afinidade_imagem` | discovery | Reconhece publicações visuais estáticas. |
| 47 | **Conteúdo musical** | `conteudo_musical` | discovery | Identifica faixas, música e áudio artístico. |
| 48 | **Perfil de artista** | `perfil_artista` | discovery | Aproxima conteúdo de perfis criativos. |
| 49 | **Perfil completo** | `perfil_completo` | discovery | Usa campos públicos preenchidos pelo próprio criador. |
| 50 | **Criador verificado** | `criador_verificado` | discovery | Considera o estado de verificação confirmado. |
| 51 | **Criador activo** | `criador_ativo` | discovery | Favorece autores com actividade recente. |
| 52 | **Talento emergente** | `talento_emergente` | discovery | Dá oportunidade proporcional a contas recentes e pequenas. |
| 53 | **Criador pouco exposto** | `criador_pouco_exposto` | discovery | Reduz a concentração nos perfis de maior audiência. |
| 54 | **Rede em comum** | `rede_em_comum` | discovery | Usa ligações mútuas já existentes. |
| 55 | **Relação seguida** | `relacao_seguida` | ranking | Respeita a escolha explícita de seguir um autor. |
| 56 | **Afinidade de géneros** | `afinidade_generos` | discovery | Compara géneros declarados por pessoa e artista. |
| 57 | **Compatibilidade de competências** | `compatibilidade_competencias` | discovery | Cruza competências declaradas com oportunidades. |
| 58 | **Relevância local** | `relevancia_local` | discovery | Usa apenas a localização escolhida no perfil e âmbito escolhido. |
| 59 | **Relevância regional** | `relevancia_regional` | discovery | Ajusta conteúdos ao âmbito regional seleccionado. |
| 60 | **Relevância nacional** | `relevancia_nacional` | discovery | Considera o âmbito nacional quando seleccionado. |
| 61 | **Evento próximo** | `evento_proximo` | ranking | Dá prioridade moderada a eventos próximos. |
| 62 | **Janela de evento** | `janela_evento` | ranking | Mantém eventos futuros relevantes até à data. |
| 63 | **Momentum de hashtag** | `momentum_hashtag` | discovery | Combina densidade de hashtags na publicação e actualidade. |
| 64 | **Novidade pessoal** | `novidade_pessoal` | discovery | Favorece conteúdo que a pessoa ainda não viu. |
| 65 | **Equilíbrio de exploração** | `equilibrio_exploracao` | ranking | Respeita a proporção de descoberta definida. |
| 66 | **Formato guardado** | `formato_guardado` | discovery | Usa formatos que a pessoa decidiu guardar. |
| 67 | **Diversidade de criadores** | `diversidade_criadores` | ranking | Evita sequências do mesmo autor. |
| 68 | **Popularidade controlada** | `popularidade_controlada` | ranking | Usa popularidade com saturação limitada. |
| 69 | **Qualidade das reacções** | `qualidade_reacoes` | ranking | Pondera reacções positivas sem premiar reacções negativas. |
| 70 | **Sinal de apoio** | `sinal_apoio` | ranking | Reconhece a reacção Apoio. |
| 71 | **Sinal de afecto** | `sinal_afeto` | ranking | Reconhece a reacção Adoro. |
| 72 | **Sinal de surpresa** | `sinal_surpresa` | ranking | Reconhece a reacção Uau. |
| 73 | **Sinal de humor** | `sinal_humor` | ranking | Reconhece a reacção Haha sem sobrevalorizar polémica. |
| 74 | **Sinal de tristeza** | `sinal_tristeza` | ranking | Evita transformar reacções de tristeza em prémio de alcance. |
| 75 | **Sinergia media e texto** | `sinergia_media_texto` | ranking | Combina anexo com descrição contextual. |
| 76 | **Sinergia título e corpo** | `sinergia_titulo_corpo` | ranking | Valoriza publicações com título e explicação. |
| 77 | **Texto e etiquetas** | `sinergia_texto_etiquetas` | discovery | Liga hashtags ao contexto textual. |
| 78 | **Áudio por género** | `audio_por_genero` | discovery | Cruza áudio com género musical declarado. |
| 79 | **Vídeo com contexto** | `video_com_contexto` | ranking | Valoriza vídeo acompanhado de informação. |
| 80 | **Música por género** | `musica_por_genero` | discovery | Combina conteúdo musical com afinidade artística. |
| 81 | **Portfólio artístico** | `portfolio_artistico` | discovery | Combina perfil preenchido e identidade criativa. |
| 82 | **Disponibilidade profissional** | `disponibilidade_profissional` | discovery | Respeita a opção pública de disponibilidade. |
| 83 | **Prontidão para colaboração** | `prontidao_colaboracao` | discovery | Cruza competências e disponibilidade declarada. |
| 84 | **Ligação à comunidade** | `ligacao_comunidade` | discovery | Combina ligações mútuas e âmbito escolhido. |
| 85 | **Artista local** | `artista_local` | discovery | Dá visibilidade a artistas da comunidade seleccionada. |
| 86 | **Janela de novos talentos** | `janela_novos_talentos` | discovery | Reserva exposição inicial sem depender de seguidores. |
| 87 | **Audiência pequena** | `audiencia_pequena` | discovery | Evita que o tamanho da audiência determine tudo. |
| 88 | **Criador em crescimento** | `criador_em_crescimento` | discovery | Combina pequena audiência e actividade recente. |
| 89 | **Actividade recente** | `actividade_recente` | discovery | Considera a actividade recente do criador. |
| 90 | **Perfil estável** | `perfil_estavel` | discovery | Combina completude e verificação confirmada. |
| 91 | **Confiança de relação** | `confianca_relacao` | ranking | Usa seguir ou ligações mútuas, sem inferir intimidade. |
| 92 | **Profundidade da rede** | `profundidade_rede` | discovery | Valoriza uma rede de ligações moderada. |
| 93 | **Penalização de repetição** | `penalizacao_repeticao` | ranking | Reduz a sequência do mesmo autor no feed. |
| 94 | **Penalização de saturação** | `penalizacao_saturacao` | ranking | Limita o domínio permanente de contas muito grandes. |
| 95 | **Penalização já visto** | `penalizacao_ja_visto` | ranking | Evita repetir conteúdo já apresentado. |
| 96 | **Penalização sem media** | `penalizacao_sem_media` | ranking | Sinaliza falta de anexo em formatos musicais ou vídeo. |
| 97 | **Detalhe da publicação** | `detalhe_publicacao` | ranking | Mede contexto, título e media de forma simples. |
| 98 | **Texto conciso** | `texto_conciso` | ranking | Favorece descrições com dimensão legível. |
| 99 | **Densidade contextual** | `densidade_contextual` | ranking | Usa quantidade de palavras como sinal auxiliar. |
| 100 | **Excesso de hashtags** | `excesso_hashtags` | ranking | Reduz pontuação quando há etiquetas em excesso. |
| 101 | **Link sem contexto** | `link_sem_contexto` | ranking | Desvaloriza links sem descrição ou media. |
| 102 | **Ausência de título** | `ausencia_titulo` | ranking | Aplica apenas um pequeno ajuste por falta de título. |
| 103 | **Ausência de contexto** | `ausencia_contexto` | ranking | Reduz conteúdo vazio sem penalizar opiniões. |
| 104 | **Áudio primeiro** | `audio_primeiro` | discovery | Dá sinal combinado a áudio e género compatível. |
| 105 | **Vídeo primeiro** | `video_primeiro` | discovery | Equilibra formato vídeo e actualidade. |
| 106 | **Imagem primeiro** | `imagem_primeiro` | discovery | Combina imagem com uma descrição mínima. |
| 107 | **Formato misto** | `formato_misto` | ranking | Valoriza publicação que junta texto e media. |
| 108 | **Formato preferido** | `formato_preferido` | discovery | Respeita os formatos escolhidos pela pessoa. |
| 109 | **Música e evento** | `musica_evento` | discovery | Relaciona anúncios musicais com eventos e lançamentos. |
| 110 | **Tipo oportunidade** | `tipo_oportunidade` | discovery | Reconhece ofertas e parcerias relevantes. |
| 111 | **Timing do evento** | `timing_evento` | ranking | Reduz a pontuação de eventos distantes. |
| 112 | **Tipo de evento** | `tipo_evento` | discovery | Dá sinal temporal a publicações classificadas como evento. |
| 113 | **Competências prontas** | `competencias_prontas` | discovery | Considera compatibilidade para trabalho ou parceria. |
| 114 | **Actividade de comentários** | `actividade_comentarios` | ranking | Usa volume moderado de comentários. |
| 115 | **Actividade de reacções** | `actividade_reacoes` | ranking | Usa volume de reacções sem o tornar absoluto. |
| 116 | **Actividade de visualizações** | `actividade_visualizacoes` | ranking | Usa exposição como contexto, não como mérito isolado. |
| 117 | **Actividade de partilhas** | `actividade_partilhas` | ranking | Considera partilhas recebidas. |
| 118 | **Mistura de interacções** | `mistura_interacoes` | ranking | Considera diversidade de tipos de reacção. |
| 119 | **Profundidade de envolvimento** | `profundidade_engajamento` | ranking | Pondera comentários e partilhas acima de visualizações. |
| 120 | **Impulso inicial** | `impulso_inicial` | ranking | Compara interacções com o tempo decorrido. |
| 121 | **Frescura com interacção** | `frescura_interacao` | ranking | Combina actualidade e resposta da comunidade. |
| 122 | **Interesse da audiência** | `interesse_audiencia` | discovery | Combina afinidade e interacções positivas. |
| 123 | **Descoberta de nicho** | `descoberta_nicho` | discovery | Ajuda temas menos saturados a serem descobertos. |
| 124 | **Popularidade do tema** | `popularidade_tema` | discovery | Usa a quantidade de etiquetas presentes na publicação. |
| 125 | **Densidade de hashtags** | `densidade_hashtags` | discovery | Mede etiquetas em relação ao tamanho do texto. |
| 126 | **Tema claro** | `tema_claro` | discovery | Usa título ou hashtag para identificar o assunto. |
| 127 | **Publicação completa** | `publicacao_completa` | ranking | Combina título, texto, media e hashtags. |
| 128 | **Confiança do criador** | `confianca_criador` | discovery | Usa sinais públicos e verificáveis do perfil. |
| 129 | **Encaixe de audiência** | `encaixe_audiencia` | discovery | Combina género, seguimento e formato guardado. |
| 130 | **Bónus de descoberta** | `bonus_descoberta` | discovery | Combina novidade e oportunidade para novos criadores. |

## Integração e execução

- `src/lib/algorithms/ai-100.ts`: catálogo, cálculo dos 100 resultados e agregação com pesos.
- `src/lib/algorithms/engine.ts`: acrescenta os 100 resultados ao manifesto e ao ranking de reserva TypeScript.
- `src/lib/queries/posts.ts`: envia sinais do feed que já existem na base de dados para o ranking SQL.
- `drizzle/0008_algoritmos_ia_100.sql`: regista os 100 algoritmos no catálogo persistente e cria as funções SQL de pontuação.
- `tests/algorithms.test.ts`: valida 130 algoritmos no motor TypeScript.
- `tests/integration/postgres.test.ts`: valida 130 entradas e uma pontuação numérica por entrada no PostgreSQL.

**Importante:** a aplicação usa o motor TypeScript com os 130 algoritmos quando a base ainda não tem o catálogo completo. O ranking SQL só é usado quando os 130 registos activos estão confirmados. A migração 0008 activa o catálogo e o cálculo SQL no PostgreSQL; não foi aplicada directamente à produção nesta tarefa.

## Limites e salvaguardas

- Os algoritmos não removem contas ou publicações automaticamente.
- A localização só é considerada quando corresponde ao campo escolhido no perfil e ao âmbito seleccionado pela pessoa.
- Géneros, competências e formatos são preferências declaradas, não inferências sensíveis.
- Contas pequenas e novas recebem oportunidades de descoberta; número de seguidores não determina sozinho o alcance.
- Reacções negativas não são usadas como prémio de distribuição.
- Pesos e fórmulas são legíveis e testáveis; podem ser ajustados sem introduzir dependência externa.
