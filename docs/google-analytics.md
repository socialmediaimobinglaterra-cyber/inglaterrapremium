# Google Analytics 4 — ativação Premium

Implementação direta, sem GTM e sem Measurement Protocol. Fluxo confirmado pelo responsável: G-45X48NSD9F, https://www.inglaterrapremium.com/. Configurações do painel confirmadas em 08/12/2026.

## Preparar o fluxo web

1. Usar propriedade corporativa da Premium, fuso America/Sao_Paulo e moeda BRL.
2. Obter o ID G-... do fluxo do domínio público confirmado.
3. Desativar **Medição otimizada** neste fluxo. O site envia page_view e os eventos explicitamente. Só send_page_view:false não impede eventos automáticos do histórico. A coleta automática de links também poderia capturar telefone/texto do WhatsApp e a busca automática poderia capturar texto livre.
4. Marcar generate_lead como evento principal. Newsletter e cliques de telefone/WhatsApp devem permanecer separados dos leads comerciais.
5. Criar dimensões de evento para journey, source, property_id, property_type, neighborhood e business_type; result_count é parâmetro numérico (pode ser cadastrado como métrica personalizada). Avaliar cardinalidade de property_id antes de incluí-lo em relatórios amplos.
6. Desativar Google Signals/personalização publicitária; revisar retenção com o responsável pela conta. Nenhum valor monetário de lead é presumido.

## Painel Vercel, somente Production

- GOOGLE_ANALYTICS_ENABLED=true
- GOOGLE_ANALYTICS_ID=ID real do fluxo
- GOOGLE_ANALYTICS_HOSTNAME=host exato do site, sem protocolo ou caminho

Configurar pelo painel web do projeto correto. Não usar CLI Vercel. Publicar exclusivamente por GitHub/main. Preview, desenvolvimento e rotas /admin, /preview e /api não recebem esta integração. Variáveis são lidas no servidor; ausência ou configuração inválida mantém GA desativado. Sem GA habilitado, a instalação anterior de Clarity permanece como estava.

## Comportamento implementado

- Aceitar inicia GA4 e o projeto Clarity existente; recusar não carrega essas tags. Preferência v1 em localStorage, revisável pelo botão no rodapé. Revogar remove cookies próprios identificados de GA/Clarity e recarrega a página para descarregar tags. Storage indisponível permite escolha apenas em memória.
- Consentimento de publicidade negado. Consentimento de atendimento e newsletter não é alterado.
- page_view na entrada e mudança de caminho, com localização sanitizada, sem fragmento/texto de busca; UTMs aceitam apenas identificadores simples de campanha. Referrer inicial limitado à origem. Título enviado é o nome da marca.
- view_property usa ID interno, bairro e tipo do catálogo renderizado, não renderizações/prefetch do servidor.
- property_search e search_no_results após resposta válida da busca interativa; carregar mais não conta como nova busca. ai_search_used após interpretação e busca bem-sucedidas. Não envia o texto digitado ou filtros livres.
- click_whatsapp e click_phone medem o clique, sem número ou mensagem. Não provam contato recebido.
- generate_lead exige HTTP 200 e ok:true no endpoint publicado /api/imoveis/contato ou sucesso no endpoint comercial BTS. Lançamentos e busca salva também geram lead somente após confirmação dos endpoints existentes. newsletter_subscribe é separado. ID da ação deduplica na memória do navegador, não é enviado ao Google. Não há reprodução retroativa dos eventos recusados ou anteriores ao consentimento.
- Vercel Analytics e eventos internos existentes permanecem independentes. Não se espera igualdade de totais com GA4.

## Aceite antes da ativação

- Confirmar domínio e propriedade, medição otimizada desligada e ausência de outra instalação GA/GTM.
- Em navegador limpo: nenhuma requisição GA/Clarity antes do aceite e após recusa.
- Aceitar: um page_view por navegação; uma view_property por ficha. Voltar/avançar continua medindo.
- Revogar e recarregar: nenhuma nova medição GA/Clarity. Validar também outra aba.
- Formulário inválido/falha não gera lead; sucesso gera uma conversão, inclusive em reenvio da mesma ação.
- Conferir requests para ausência de telefone, e-mail, mensagens e query livre.
- Conferir GA4 DebugView com Tag Assistant, Tempo real e posteriormente relatórios processados. Não habilitar debug_mode permanentemente.
- Confirmar mascaramento de dados no projeto Clarity. O aviso aponta para a política existente em /politica-de-privacidade; seu texto foi preservado. Revisar o texto corporativo para refletir consentimento explícito de Analytics, pois a política atual ainda menciona autorização por navegação.

Reversão: GOOGLE_ANALYTICS_ENABLED=false no painel e nova publicação pelo GitHub. Isso restaura a instalação anterior do Clarity; não apaga dados já recebidos pelo Google.

Referências: https://developers.google.com/analytics/devguides/collection/ga4/views e https://learn.microsoft.com/en-gb/clarity/setup-and-installation/clarity-consent-api-v2.
