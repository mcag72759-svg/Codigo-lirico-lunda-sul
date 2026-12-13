# Notificações, som e recuperação de conta

## Estado implementado

- Notificações internas guardadas na PostgreSQL.
- Contagem de notificações e mensagens não lidas na navegação.
- Ordenação das notificações por importância e actualidade.
- Preferências individuais: notificações internas, som e SMS.
- Som Web Audio curto, só depois de a pessoa o ativar manualmente no navegador.
- Pedido explícito de permissão para notificações do navegador.
- Notificações do Service Worker enquanto a aplicação/PWA continua aberta e o navegador mantém o contexto activo.
- Verificação de telemóvel por OTP do fornecedor Interweb.
- Recuperação de palavra-passe por OTP de telemóvel previamente verificado.
- Código de utilização única, validade devolvida pelo fornecedor, limite local de cinco tentativas e limites de envio por número/IP.
- Após recuperar a palavra-passe, as sessões existentes são revogadas.

## Limites importantes

O som e as notificações do navegador dependem das permissões, do volume e das políticas do dispositivo. A consulta periódica usa a página aberta; não é uma garantia de entrega quando a aplicação está totalmente fechada ou suspensa pelo sistema operativo.

A tabela `push_subscriptions` prepara o armazenamento das subscrições, mas o envio Web Push com VAPID e a gestão de subscrições ainda não estão ligados a um dispatcher de servidor. Não anunciar notificações push em segundo plano como concluídas até esse trabalho e os respectivos testes serem feitos.

A recuperação por e-mail não está ligada a um fornecedor de e-mail. A recuperação já disponível no código é por SMS e apenas para um telemóvel previamente verificado. Nunca enviar uma palavra-passe existente por mensagem.

## Configuração SMS

1. Obter uma chave API autorizada no fornecedor escolhido, com a permissão de escrita SMS/OTP.
2. Guardar a chave como variável cifrada `INTERWEB_API_KEY` na Vercel; não colocar em commits, publicações ou mensagens.
3. Começar com `INTERWEB_API_MODE=sandbox`. O fornecedor deve confirmar que a chave e o modo coincidem.
4. Só mudar para `production` quando a conta e a autorização de envio estiverem verificadas e houver consentimento para os custos de SMS.
5. Configurar limites de OTP no painel do fornecedor, além dos limites locais desta aplicação.

A API usada é a documentação oficial da Interweb: `https://docs.interweb.ao/sms/`. O endpoint OTP recebe número, comprimento, validade e tentativas; o código nunca é guardado em claro pela aplicação. O pedido de verificação é confirmado pelo endpoint de validação do fornecedor.

## Segurança

- A resposta pública do pedido de recuperação é genérica para não revelar se um número está registado.
- Os contadores de SMS são separados dos contadores de login.
- Limites locais: até três códigos por número por hora e doze pedidos por IP por hora, por finalidade.
- O SMS normal está limitado a alertas de maior importância; reacções e comentários não disparam SMS.
- O fornecedor recebe apenas o número necessário para enviar/validar o código ou a mensagem autorizada.
- O código OTP e a palavra-passe não são gravados em logs nem no registo de notificações.
