export type AutomationEffect = "recommendation" | "notification" | "review" | "maintenance";
export type AutomationOperator = "gte" | "gt" | "lte" | "lt" | "eq";
export type AutomationRule = {
  id: number; slug: string; name: string; event: string; metric: string;
  operator: AutomationOperator; threshold: number | string | boolean;
  effect: AutomationEffect; category: "ranking" | "discovery" | "safety" | "maintenance";
  purpose: string; action: string;
};

const RULE_ROWS: Array<[string,string,string,AutomationOperator,number|string|boolean,AutomationEffect,string,string,string]> = [
  ["Primeiro lançamento","post.created","accountAgeDays","lte",14,"recommendation","discovery","Descoberta inicial para novos artistas.","Incluir na faixa de novos talentos."],
  ["Media pesada","post.created","uploadBytes","gte",52428800,"recommendation","maintenance","Detectar ficheiros pesados para ligações lentas.","Sugerir compressão."],
  ["Hashtags em excesso","post.created","hashtagCount","gt",12,"recommendation","discovery","Reduzir ruído de etiquetas.","Sugerir hashtags relevantes."],
  ["Publicação sem contexto","post.created","textLength","lt",25,"recommendation","discovery","Encontrar publicações que beneficiam de legenda.","Sugerir contexto."],
  ["Duplicado provável","post.created","duplicateSimilarity","gte",0.92,"review","safety","Sinalizar duplicação para análise humana.","Abrir sinal de revisão."],
  ["Vídeo de upload elevado","post.created","uploadBytes","gte",104857600,"recommendation","maintenance","Proteger dados móveis.","Sugerir versão leve."],
  ["Lançamento musical","post.created","kind","eq","musica","recommendation","discovery","Classificar lançamentos musicais.","Adicionar à descoberta musical."],
  ["Evento publicado","post.created","kind","eq","evento","notification","discovery","Destacar eventos futuros.","Preparar recomendação."],
  ["Evento próximo","scheduled.daily","eventHours","lte",24,"notification","maintenance","Detectar eventos nas próximas 24 horas.","Preparar lembrete."],
  ["Evento expirado","scheduled.daily","eventHours","lt",0,"maintenance","maintenance","Retirar eventos passados das recomendações.","Actualizar estado."],
  ["Comentários em rajada","comment.created","commentsPerMinute","gte",8,"review","safety","Sinalizar actividade anormal.","Revisão humana."],
  ["Comentário extenso","comment.created","textLength","gte",900,"recommendation","discovery","Melhorar leitura móvel.","Sugerir formatação."],
  ["Comentário repetido","comment.created","duplicateSimilarity","gte",0.9,"review","safety","Detectar repetição provável.","Revisão humana."],
  ["Rajada de reacções","reaction.created","reactionsPerMinute","gte",60,"review","safety","Detectar padrões fora do normal.","Análise de integridade."],
  ["Seguimentos em rajada","follow.created","followsPerMinute","gte",25,"review","safety","Sinalizar seguimentos em massa.","Análise anti-abuso."],
  ["Novo seguidor","follow.created","isNewFollow","eq",true,"notification","discovery","Registar novo seguidor.","Criar notificação idempotente."],
  ["Mensagem longa","message.created","textLength","gte",1800,"recommendation","maintenance","Melhorar leitura em ecrãs pequenos.","Sugerir divisão."],
  ["Mensagens em rajada","message.created","messagesPerMinute","gte",30,"review","safety","Detectar envio anormal.","Sinalizar spam."],
  ["História a expirar","scheduled.daily","storyHoursToExpiry","lte",1,"maintenance","maintenance","Encontrar histórias perto das 24 horas.","Agendar limpeza."],
  ["Perfil incompleto","profile.updated","profileCompleteness","lt",50,"recommendation","discovery","Ajudar artistas a completar o perfil.","Mostrar campos opcionais."],
  ["Género por definir","profile.updated","genreCount","eq",0,"recommendation","discovery","Melhorar recomendações por preferências declaradas.","Sugerir géneros."],
  ["Biografia em falta","profile.updated","bioLength","eq",0,"recommendation","discovery","Melhorar apresentação pública.","Sugerir biografia curta."],
  ["Avatar em falta","profile.updated","hasAvatar","eq",false,"recommendation","discovery","Melhorar reconhecimento do perfil.","Sugerir imagem."],
  ["Capa em falta","profile.updated","hasCover","eq",false,"recommendation","discovery","Personalizar montra artística.","Sugerir capa."],
  ["Resumo de notificações","scheduled.daily","unreadNotifications","gte",10,"notification","maintenance","Evitar excesso de alertas.","Preparar resumo."],
  ["Conversas por ler","scheduled.daily","unreadMessages","gte",5,"notification","maintenance","Destacar conversas pendentes.","Preparar lembrete discreto."],
  ["Criador de regresso","session.created","inactiveDays","gte",30,"recommendation","discovery","Redescobrir criadores que regressam.","Reactivar sugestões."],
  ["Oportunidade compatível","opportunity.created","skillAffinity","gte",0.5,"notification","discovery","Compatibilidade de competências.","Recomendar oportunidade."],
  ["Competências em falta","profile.updated","skillCount","eq",0,"recommendation","discovery","Melhorar correspondência profissional.","Sugerir competências."],
  ["Lembrete de evento","scheduled.daily","eventHours","lte",72,"notification","maintenance","Preparar lembretes de eventos.","Criar tarefa idempotente."],
  ["Conta inactiva","scheduled.daily","inactiveDays","gte",90,"maintenance","maintenance","Medir contas sem actividade.","Actualizar métricas."],
  ["Conta recente","session.created","accountAgeDays","lte",7,"recommendation","discovery","Orientar novos membros.","Mostrar guia inicial."],
  ["Falhas de autenticação","session.failed","failedAttempts","gte",5,"review","safety","Sinalizar tentativas repetidas.","Aplicar limites e revisão."],
  ["Falhas por origem","session.failed","failedAttemptsPerIp","gte",12,"review","safety","Detectar origem com padrão anormal.","Análise anti-abuso."],
  ["Automação provável","session.created","actionsPerMinute","gte",45,"review","safety","Sinalizar actividade muito rápida.","Criar alerta interno."],
  ["Denúncias independentes","report.created","distinctOpenReports","gte",3,"review","safety","Priorizar conteúdo denunciado.","Fila de moderação humana."],
  ["Duplicado de conteúdo","post.created","duplicateSimilarity","gte",0.85,"review","safety","Detectar repetição recente.","Revisão sem remoção automática."],
  ["Revisão de conta","report.created","distinctUserReports","gte",5,"review","safety","Reunir denúncias distintas.","Criar caso de revisão."],
  ["Conteúdo com reclamações","report.created","reportRate","gte",0.08,"review","safety","Contextualizar denúncias com alcance.","Sinalizar aos moderadores."],
  ["Visualizações passivas","post.metrics","viewsWithoutEngagementRate","gte",0.98,"recommendation","ranking","Não confundir vistas com interesse.","Reduzir peso de vistas isoladas."],
  ["Pico de interacção","post.metrics","engagementGrowth","gte",3,"recommendation","ranking","Detectar crescimento recente.","Reavaliar tendência."],
  ["Hashtag em crescimento","post.metrics","hashtagGrowth","gte",1.5,"recommendation","discovery","Identificar etiquetas em subida.","Actualizar descoberta."],
  ["Tendência emergente","post.metrics","engagementPerHour","gte",10,"recommendation","ranking","Actualizar tendências recentes.","Adicionar aos candidatos."],
  ["Publicação antiga","post.metrics","ageDays","gte",30,"maintenance","maintenance","Evitar domínio de publicações antigas.","Aplicar decaimento."],
  ["Histórias expiradas","scheduled.daily","expiredStories","gte",1,"maintenance","maintenance","Limpar histórias expiradas.","Executar limpeza."],
  ["Sessões expiradas","scheduled.daily","expiredSessions","gte",1,"maintenance","maintenance","Limpar sessões expiradas.","Executar limpeza."],
  ["Tentativas antigas","scheduled.daily","expiredAuthAttempts","gte",1,"maintenance","maintenance","Reduzir retenção de tentativas antigas.","Agendar limpeza."],
  ["Recuperação expirada","scheduled.daily","expiredRecoveryChallenges","gte",1,"maintenance","maintenance","Limpar desafios vencidos.","Agendar limpeza."],
  ["Actualizar tendências","scheduled.daily","refreshTrending","eq",true,"maintenance","maintenance","Manter tendências actualizadas.","Actualizar vista materializada."],
  ["Resumo de moderação","scheduled.daily","openReports","gte",1,"notification","maintenance","Preparar resumo diário de denúncias.","Enviar resumo interno."]
];

export const AUTOMATION_MANIFEST: ReadonlyArray<AutomationRule> = RULE_ROWS.map((r, i) => ({
  id: i + 31, name: r[0], slug: r[0].normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""),
  event: r[1], metric: r[2], operator: r[3], threshold: r[4], effect: r[5],
  category: r[6] as AutomationRule["category"], purpose: r[7], action: r[8]
}));

export type AutomationEventInput = { event: string; metrics: Record<string, number|string|boolean|null|undefined> };
export type AutomationDecision = Omit<AutomationRule, "metric"|"operator"|"threshold"|"category"> & { requiresHumanReview: boolean };

function matches(value: number|string|boolean|null|undefined, rule: AutomationRule): boolean {
  if (value === undefined || value === null) return false;
  if (rule.operator === "eq") return value === rule.threshold;
  const n = typeof value === "number" ? value : Number(value);
  const t = Number(rule.threshold);
  if (!Number.isFinite(n) || !Number.isFinite(t)) return false;
  if (rule.operator === "gte") return n >= t;
  if (rule.operator === "gt") return n > t;
  if (rule.operator === "lte") return n <= t;
  return n < t;
}

/** Produz decisões determinísticas. Não envia mensagens, não suspende contas nem apaga conteúdo. */
export function evaluateAutomationAlgorithms(input: AutomationEventInput): AutomationDecision[] {
  return AUTOMATION_MANIFEST.filter(r => r.event === input.event && matches(input.metrics[r.metric], r))
    .map(({metric:_m,operator:_o,threshold:_t,category:_c,...r}) => ({...r, requiresHumanReview:r.effect === "review"}));
}

export type AIRecommendationSignals = {
  ageHours?: number; reactions?: number; comments?: number; views?: number; shares?: number;
  followers?: number; profileCompleteness?: number; accountAgeDays?: number; genreAffinity?: number;
  formatAffinity?: number; locationAffinity?: number; followsAuthor?: boolean; alreadySeen?: boolean;
  negativeFeedbackRate?: number; completionRate?: number; replayRate?: number; dwellSeconds?: number;
  saves?: number; uniqueEngagers?: number; hashtagAffinity?: number; captionsPresent?: boolean;
  mediaDurationSeconds?: number; eventHours?: number; skillAffinity?: number; creatorDiversity?: number;
};

type AIDef = { id:number; slug:string; name:string; purpose:string; metric:keyof AIRecommendationSignals; mode:"ratio"|"decay"|"count"|"binary"|"inverse"|"direct" };
const AI_ROWS: Array<[string,string,string,keyof AIRecommendationSignals,AIDef["mode"]]> = [
 ["Afinidade de género","afinidade_genero_ia","Compara géneros escolhidos.", "genreAffinity","direct"],
 ["Preferência de formato","preferencia_formato_ia","Usa formatos escolhidos ou guardados.","formatAffinity","direct"],
 ["Relevância local","relevancia_local_ia","Respeita âmbito geográfico escolhido.","locationAffinity","direct"],
 ["Actualidade inteligente","actualidade_ia","Dá peso a conteúdo recente.","ageHours","decay"],
 ["Velocidade de reacções","velocidade_reaccoes_ia","Pondera reacções por idade.","reactions","count"],
 ["Densidade de conversa","densidade_conversa_ia","Compara comentários e visualizações.","comments","ratio"],
 ["Interesse por visualização","interesse_visualizacao_ia","Distingue interesse de vistas passivas.","reactions","ratio"],
 ["Potencial de guardados","potencial_guardados_ia","Valoriza utilidade guardada.","saves","count"],
 ["Partilha orgânica","partilha_organica_ia","Mede partilhas sem inflar vistas.","shares","ratio"],
 ["Conclusão de vídeo","conclusao_video_ia","Considera conclusão voluntária.","completionRate","direct"],
 ["Repetição de áudio/vídeo","repeticao_audio_ia","Detecta repetição voluntária.","replayRate","direct"],
 ["Tempo de atenção","tempo_atencao_ia","Pondera atenção com limite.","dwellSeconds","count"],
 ["Ligação por seguimento","ligacao_seguimento_ia","Respeita seguimentos escolhidos.","followsAuthor","binary"],
 ["Rede mútua","rede_mutua_ia","Usa relações mútuas de descoberta.","followers","count"],
 ["Novos artistas","novo_artista_ia","Equilibra novos perfis.","accountAgeDays","inverse"],
 ["Completude da montra","montra_artista_ia","Avalia campos públicos opcionais.","profileCompleteness","direct"],
 ["Relevância de hashtag","relevancia_hashtag_ia","Compara etiquetas e interesses.","hashtagAffinity","direct"],
 ["Acessibilidade de legenda","acessibilidade_legendas_ia","Considera presença de legendas.","captionsPresent","binary"],
 ["Qualidade de título","clareza_titulo_ia","Sinaliza contexto disponível.","profileCompleteness","direct"],
 ["Conteúdo multimédia","riqueza_media_ia","Considera formatos multimédia.","formatAffinity","direct"],
 ["Formato curto","formato_curto_ia","Ajuda a descobrir vídeos curtos.","mediaDurationSeconds","inverse"],
 ["Criador subexposto","criador_subexposto_ia","Promove diversidade de alcance.","followers","inverse"],
 ["Conteúdo não visto","conteudo_nao_visto_ia","Reduz repetição da sessão.","alreadySeen","inverse"],
 ["Feedback da comunidade","feedback_comunidade_ia","Respeita feedback negativo explícito.","negativeFeedbackRate","inverse"],
 ["Compatibilidade de oportunidade","competencias_parceria_ia","Compara competências declaradas.","skillAffinity","direct"],
 ["Urgência de evento","urgencia_evento_ia","Destaca eventos futuros.","eventHours","inverse"],
 ["Afinidade de guardados","afinidade_guardados_ia","Usa guardados como preferência.","saves","count"],
 ["Confiança contextual","confianca_contextual_ia","Encaminha sinais para revisão.","negativeFeedbackRate","inverse"],
 ["Diversidade de interagentes","diversidade_interagentes_ia","Evita depender de um grupo reduzido.","uniqueEngagers","count"],
 ["Regularidade saudável","regularidade_criador_ia","Evita incentivar publicação excessiva.","profileCompleteness","direct"],
 ["Janela de actividade","janela_horaria_ia","Considera contexto temporal disponível.","ageHours","decay"],
 ["Preferência multimédia","preferencia_media_ia","Adapta formatos escolhidos.","formatAffinity","direct"],
 ["Afinidade de perfil artístico","afinidade_tipo_conta_ia","Respeita tipo de criador escolhido.","genreAffinity","direct"],
 ["Novo lançamento","novo_lancamento_ia","Dá espaço inicial a lançamentos.","ageHours","decay"],
 ["Âmbito escolhido","ambito_escolhido_ia","Respeita alcance escolhido.","locationAffinity","direct"],
 ["Conversão para perfil","visita_perfil_ia","Pondera interesse no artista.","followsAuthor","binary"],
 ["Profundidade de conversa","profundidade_conversa_ia","Considera diálogo e respostas.","comments","count"],
 ["Alcance qualificado","alcance_qualificado_ia","Compara interagentes e vistas.","uniqueEngagers","ratio"],
 ["Leitura acessível","legibilidade_texto_ia","Usa contexto legível disponível.","profileCompleteness","direct"],
 ["Novidade do conteúdo","novidade_conteudo_ia","Reduz conteúdo repetido.","alreadySeen","inverse"],
 ["Diversidade de criadores","diversidade_criadores_ia","Equilibra autores na sessão.","creatorDiversity","direct"],
 ["Taxa de guardados","taxa_guardados_ia","Pondera guardados e vistas.","saves","ratio"],
 ["Catálogo de longa duração","catalogo_cauda_longa_ia","Mantém catálogo útil descobrível.","ageHours","decay"],
 ["Afinidade de áudio","afinidade_audio_ia","Usa preferência de formatos áudio.","formatAffinity","direct"],
 ["Compatibilidade artística","compatibilidade_artistica_ia","Combina sinais de interesse declarados.","genreAffinity","direct"],
];
export const AI_ALGORITHM_MANIFEST: ReadonlyArray<Omit<AIDef,"mode">> = AI_ROWS.map((r,i)=>({id:i+81,name:r[0],slug:r[1],purpose:r[2],metric:r[3]}));

function numberSignal(v: number|boolean|undefined): number { return typeof v === "boolean" ? (v?1:0) : (typeof v === "number" && Number.isFinite(v) ? v : 0); }
function unit(v:number): number { return Math.max(0,Math.min(1,v)); }
function scoreOne(mode:AIDef["mode"], value:number, input:AIRecommendationSignals): number {
  if(mode==="binary") return value>0?100:0;
  if(mode==="direct") return unit(value)*100;
  if(mode==="count") return Math.min(100,Math.log2(Math.max(0,value)+1)*18);
  if(mode==="ratio") return unit(value/Math.max(1,numberSignal(input.views)))*100;
  if(mode==="inverse") return Math.max(0,100-Math.max(0,value)*10);
  const age=Math.max(0,value);
  return Math.max(0,100*Math.pow(0.5,age/36));
}

/** 45 pontuações heurísticas locais, explicáveis e sem enviar dados pessoais a serviços externos. */
export function evaluateAIAlgorithms(input:AIRecommendationSignals):Record<string,number>{
  return Object.fromEntries(AI_ROWS.map((r,i)=>{
    const def: AIDef={id:i+81,name:r[0],slug:r[1],purpose:r[2],metric:r[3],mode:r[4]};
    const raw=input[def.metric];
    const value=def.mode==="inverse" && typeof raw==="boolean" ? (raw ? 0 : 100) : scoreOne(def.mode,numberSignal(raw),input);
    return [def.slug,Math.round(value*100)/100];
  }));
}
export function scoreAIRecommendation(input:AIRecommendationSignals):number{
  const values=Object.values(evaluateAIAlgorithms(input));
  return values.reduce((a,b)=>a+b,0)/Math.max(1,values.length)*0.08;
}
