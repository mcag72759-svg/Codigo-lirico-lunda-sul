# Referências de desenho

Este documento regista **padrões de interface e de navegação** usados como referência para a nova arquitectura.
Não copia nomes de pessoas, fotografias, números, marcas nem textos protegidos de outras aplicações.

## Padrões adoptados e onde vivem

| Padrão observado | Onde está no projecto |
| --- | --- |
| Gaveta de menu com perfil no topo e lista de atalhos | `components/drawer-menu.tsx` |
| Navegação inferior com seis separadores e contador de avisos | `components/bottom-nav.tsx` |
| Cabeçalho fixo com pesquisa, mensagens e menu | `components/app-header.tsx` |
| Caixa de nova publicação no topo do feed, com tipos em chips | `components/composer.tsx` |
| Cartão de publicação com autor, tipo, média, contagens e acções | `components/post-card.tsx` |
| Menu ⋯ por publicação (guardar, copiar ligação, denunciar, apagar) | `components/post-menu.tsx` |
| Selector de reacções com animação (seis tipos) | `components/reaction-button.tsx` |
| Comentários com gosto, resposta e denúncia | `components/comments-thread.tsx` |
| Vídeos em ecrã inteiro com deslize vertical | `app/(site)/videos/page.tsx` |
| Perfil com capa, avatar, estatísticas e acções | `app/(site)/perfil/[username]/page.tsx` |
| Painel do criador com cartões de totais | `app/(site)/painel/page.tsx` |
| Notificações em "Novas" e "Anteriores" | `app/(site)/notificacoes/page.tsx` |
| Caixas de conversas com separadores e não lidas | `app/(site)/mensagens/page.tsx` |
| Sugestões de pessoas a seguir | `app/(site)/pessoas/page.tsx`, `components/people-list.tsx` |
| Esqueletos de carregamento | `app/(site)/loading.tsx` |

## Mudanças de nomenclatura (intencionais)

| Termo comum noutras apps | Termo no Código Lírico |
| --- | --- |
| Reels | Vídeos |
| Marketplace | Oportunidades |
| Amigos | Pessoas (seguidores e a seguir) |
| Messenger | Mensagens |
| Conversas em grupo sem contexto | Conversas directas e negociações (com assunto) |

## Reacções

O projecto usa seis reacções próprias, com nomes em português de Angola:
gostei, adoro, apoio, haha, uau, triste. Os emojis são os definidos em `src/lib/constants.ts`.

## O que ficou de fora (e porquê)

- Histórias, Memórias, Avatares, Achados, Jogos, Grupos, Páginas, Eventos genéricos: não fazem parte do pedido de uma rede para artistas nesta fase.
- Centro de anúncios, encomendas e pagamentos, histórico de ligações, pedidos de dispositivos: funcionalidades de grande plataforma sem correspondência no projecto.
- Assistente de IA integrado: fora do âmbito desta reconstrução.
- Modo escuro como opção: o desenho é sempre escuro (preto e prata), por identidade visual.

## Princípios aplicados

- Acções secundárias escondidas no menu ⋯, para que o cartão fique limpo.
- Sem textos supérfluos nas publicações; só contagens essenciais.
- Gestos e animações curtas (selector de reacções, toque nos ícones), sem animações longas.
- Ecrã pensado primeiro para telemóvel; largura máxima de 680 px em computadores.
