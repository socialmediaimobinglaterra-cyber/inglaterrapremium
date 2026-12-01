# Publicação definitiva RD — candidato conciliado

Atualizado em 01/12/2026. Preparação local concluída; publicação, variáveis de produção, migração e conversões não executadas.

## Candidato e evidências

O candidato está no worktree `.publish-map`, baseado no commit efetivamente publicado `457b72664577d7078340601f4c34393be2c92ae3`, deployment `dpl_CbkgrWxxemacWWjWNoGhamqzvd5F`. As alterações estão sem commit. O checkout principal antigo e suas alterações preexistentes foram preservados: não publicá-lo integralmente sobre Production. Antes da publicação, confirmar que Production/main não avançou; se avançou, conciliar somente o novo delta.

Foram preservadas as páginas e integrações da versão publicada, inclusive Central, Resend, Sanity e buscas salvas. As rotas existentes de contato, newsletter e busca salva usam agora `rd-policy.ts` e um único transporte HTTP, `rd-delivery.ts`. A rota genérica de conversão do checkout antigo não foi importada, evitando dois envios para o mesmo formulário. Histórico e fingerprints dos registros legados foram preservados; a reserva compartilhada nova acrescenta supressão concorrente por dez minutos. Não há promessa de entrega exatamente uma vez nem repetição automática de resultados incertos.

Todos os envios RD exigem ambiente Production, `RD_STATION_ENABLED=true`, chave e evento na allowlist `RD_STATION_CONFIRMED_EVENTS`. O exemplo local permanece desligado. Isso passa a controlar os caminhos antigos apenas quando o candidato for publicado: o deployment anterior continua independente dessa flag.

BTS usa exclusivamente Resend, inclusive quando seu evento constar indevidamente da allowlist. Lead Tracking permanece ausente. WhatsApp abre antes da resposta RD; contato somente por telefone não gera e-mail fictício nem envio RD. Consentimento de atendimento não gera autorização de marketing. As quatro landing pages recebem `origem_marca=Premium` e preservam atribuição nos links junto aos formulários; a aplicação do parâmetro dentro das páginas compartilhadas depende da homologação externa registrada no contrato.

## Diagnóstico implementado

`GET /admin/diagnostico-conexao` exige a autenticação administrativa existente e role admin. Usa o mesmo `getPool()` da aplicação, transação `BEGIN READ ONLY`, timeout e `ROLLBACK`, sem SQL fornecido pelo usuário, DDL ou dados de contatos. Retorna somente deployment/commit, hostname, tipo de conexão, banco, role, versão, permissões e metadados das tabelas. Respostas sem cache, sem indexação e com erros genéricos. Não retorna URL de conexão, senha ou tokens.

Comparar no candidato com host `ep-ancient-bread-acdbtczu-pooler.sa-east-1.aws.neon.tech`, banco `neondb`, role `neondb_owner`. O indicador TLS de `pg_stat_ssl` descreve o trecho backend; não prova isoladamente o TLS entre aplicação e pooler. A opção de verificação de certificado é informada separadamente.

O diagnóstico ainda não está em produção. Sua execução autenticada no candidato constitui a evidência pendente de correspondência da conexão real. Não repetir o preflight anterior ou os ensaios isolados sem mudança que os invalide.

## Procedimento autorizado somente em etapa futura

1. Confirmar no painel correto da Vercel: Settings → Environments → Production → Branch Tracking → **Auto-assign Custom Production Domains desligado**. O conector confirmou proteção SSO `all_except_custom_domains`, mas não expôs o estado da autoatribuição. A sessão de navegador encontrou login; esse estado continua não confirmado. Se ligado, obter autorização para a mudança antes de qualquer push. Confirmar proteção da URL gerada e ausência de aliases oficiais no candidato.
2. Registrar deployment anterior, commit, backup e responsável pela reversão. Inspecionar os quatro schemas legados sem apagar históricos. `db/rd-legacy-compatibility.sql` reproduz as estruturas esperadas e só deve ser aplicado, após autorização, se necessário. `IF NOT EXISTS` não valida uma tabela existente: comparar colunas, constraints, índices, proprietário e ACLs antes. A criação automática dessas tabelas foi removida dos caminhos RD; confirmar também a compatibilidade da Central.
3. Aplicar, somente com autorização, `db/rd-station.sql` na conexão confirmada e validar estrutura, índice, constraints, RLS/ACLs e acesso pela role da aplicação. Reutilizar os ensaios isolados já aprovados. Validar estado resultante é necessário; não executar migração durante esta preparação. A migração é aditiva; preservar tabelas legadas e reservas.
4. Após migração validada, autorizar configuração final de Production antes do build: flag e allowlist apenas dos eventos aprovados. Preservar a chave existente, bloqueios dev/Preview e BTS fora da integração. Busca salva mantém o evento existente `inglaterra-premium-salva-busca`; incluí-lo na allowlist quando sua entrega RD estiver autorizada. Não criar evento ou jornada novos. Nenhuma variável foi alterada nesta etapa.
5. Efetuar um único push autorizado de código conciliado na main, pelo fluxo GitHub já conectado. Não usar CLI de deploy/link. Capturar o deployment **Production Staged**, com configuração Production, sem atribuição automática aos domínios oficiais. A configuração habilitada permite efeitos RD nesse candidato mesmo protegido: limitar a validação ao diagnóstico e navegação sem submissão comercial.
6. Entrar normalmente como administrador e consultar o diagnóstico. Confirmar host/banco/role, permissões, TLS e presença das tabelas. Se divergirem, não promover nem migrar outro banco automaticamente. Verificar proteção sem autenticação. Se houver correção de código/configuração, será necessário novo build.
7. Com resultado aprovado, **Promote** do mesmo deployment Production no painel. Não promover Preview nem usar Redeploy. O artefato staged é promovido sem rebuild. Homologação comercial real exige autorização específica posterior e amostra controlada; testes locais não comprovam recebimento pelo RD ou automações externas.

## Reversão preparada

- Antes de promover: manter o domínio no deployment anterior e descartar a promoção do candidato reprovado. Isso preserva o comportamento anterior, incluindo os envios RD antigos; não equivale a desligar RD.
- Depois de promover: Instant Rollback para o deployment antigo restaura também seus envios RD independentes da flag. **Não é uma reversão segura para RD desligado.**
- `docs/rd-rollback-safe.patch` é o fallback preparado contra o commit Production acima: bloqueia RD no transporte antigo e mantém Central/Resend/WhatsApp. Aplicação em memória e comportamento foram testados. Não está publicado. Para usar esse fallback será necessário um novo build autorizado via GitHub; se for obrigatório ter reversão imediata sem RD, preparar e publicar previamente esse artefato seguro exigirá build adicional. Não prometer simultaneamente único build e fallback seguro já disponível.
- Alterar a flag no painel não muda variáveis de deployments existentes. Não revogar chave, mudar permissões ou usar a migração como mecanismo de desligamento.
- Antes de rollback SQL, retirar/proteger os deployments que ainda possam enviar, drenar requisições/callbacks e comprovar ausência de escritores. Manter histórico legado. `db/rd-station.rollback.sql` renomeia a tabela e seu índice/constraint, preservando dados; exige autorização. Para restaurar, inverter os três renames; não criar tabela vazia com o forward. Conversões já recebidas não são desfeitas.

## Validações e decisão

Testes afetados executados com rede bloqueada e mocks: política única, transporte/deduplicação concorrente simulada, falhas/timeout sem retry, consentimento/campos, contato/newsletter/busca salva, continuidade da Central, BTS somente Resend, WhatsApp antes do RD e telefone sem e-mail, diagnóstico autenticado/somente leitura e patch de fallback. Checagem de tipos aprovada. Não se repetiu a suíte geral previamente homologada. Testes com mocks não substituem a evidência da conexão real no candidato.

**Um único build é viável no caminho de sucesso**, após gates acima, seguido de promoção do mesmo artefato. Impedimentos atuais: confirmação da autoatribuição no painel, autorização e execução da migração/configuração/publicação, e validação autenticada da conexão no candidato. Reversão imediata para um artefato já publicado com RD desligado ainda não existe.

Referência oficial consultada: [Vercel — staging e promoção sem rebuild](https://vercel.com/docs/deployments/promoting-a-deployment). As regras GitHub/main do repositório prevalecem sobre exemplos CLI.


## Execução controlada autorizada — 01/12/2026

Esta sequência substitui o plano anterior de um único build. Usuário confirmou autoatribuição de domínios desligada e salva na Vercel. Primeiro candidato Production com RD_STATION_ENABLED=false; diagnóstico autenticado da conexão real; migração autorizada somente após correspondência confirmada; isolamento dos contatos de teste no RD; segundo candidato Production com flag ativa; homologação e apresentação dos resultados antes de promover. Nenhum Preview ou build antecipado de contingência.

Allowlist de eventos configurada: compra, locação, newsletter e busca salva existente. Não há allowlist de e-mails no código. O isolamento de contatos deve ser comprovado operacionalmente no RD antes dos testes; não alegar que a allowlist de eventos isola destinatários. BTS excluído. Chave preservada. Main remota confirmada na base 457b72664577d7078340601f4c34393be2c92ae3 antes do primeiro push.
