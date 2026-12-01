# Contrato técnico do RD Station para a Inglaterra Premium

Referência para o Codex responsável pelo site. Cadastro e estratégia consultados em 30/11/2026; pendências executadas e verificadas em **01/12/2026**, na conta corporativa compartilhada do Grupo Inglaterra. Foram salvas as inclusões Premium nas duas segmentações de entrada e publicado o adaptador de marca nas quatro landing pages do RD. Nenhuma conversão real, build, push ou deploy do site foi realizado.

**Compra e Locação incorporadas após consulta histórica retornar zero contatos para cada evento Premium. As quatro landing pages selecionam a marca pelo parâmetro validado. BTS confirmado literalmente como `Inglaterra Premium - [DV][FORMS][BTS]`. Newsletter confirmada pelo responsável como `inglaterra-premium-newsletter` e alinhada no código local.**

As informações abaixo distinguem configurações observadas no painel, definições fornecidas na estratégia e pendências de homologação. Este contrato complementa `docs/rd-station-marketing.md`; os exemplos estruturais daquele arquivo não comprovam tipos ou opções da conta.

## Conta e autenticação

| Item | Configuração |
|---|---|
| Nome exibido no RD | Imobiliária Inglaterra |
| ID exibido da conta | `122211-0000` |
| Site cadastrado | `http://www.imobiliariainglaterra.com.br` |
| Fuso da conta | Brasília, GMT-03 |
| Uso definido pela estratégia | Base corporativa compartilhada por Matriz e Premium |
| API de conversões | API 2.0, `POST https://api.rd.services/platform/conversions` |
| Autenticação da integração | API Key no parâmetro de query `api_key` |
| Variável no servidor | `RD_STATION_API_KEY` |
| Envelope | `event_type: "CONVERSION"`, `event_family: "CDP"`, campos dentro de `payload` |

Fontes: [configurações da conta](https://app.rdstation.com.br/configuracoes) e [documentação oficial de conversão](https://developers.rdstation.com/reference/conversao).

A identificação da conta foi conferida no painel. A validade e o vínculo da chave instalada no projeto não foram testados. A documentação da implementação local registra ausência da chave nos arquivos locais; a configuração na Vercel permanece pendente de confirmação pelo responsável no painel web do projeto correto, em Production. Reutilizar a chave corporativa existente; não gerar, revogar, substituir ou solicitar seu envio em chat. Não usar variável pública nem registrar URL autenticada em logs.

## Identificadores de conversão

| Uso | Identificador ou nome observado | Situação |
|---|---|---|
| Interesse Premium em compra | `site-premium-interesse-compra` | Incorporado em 01/12/2026 por igualdade exata, como sexto grupo OU da ENTRADA Compra; atende à AUTO-002 pela lista existente. Entrega real pela API não testada. |
| Interesse Premium em locação | `site-premium-interesse-locacao` | Incorporado em 01/12/2026 por igualdade exata, como sexto grupo OU da ENTRADA Locação; atende à AUTO-003 pela lista existente. Entrega real pela API não testada. |
| Newsletter Premium existente | `inglaterra-premium-newsletter` | Evento selecionado na segmentação existente Newsletter Premium, confirmado pelo responsável e adotado no código local. |
| Newsletter anteriormente proposta | `site-premium-newsletter` | Substituída no código pelo evento existente acima; não enviar ambos. |
| Preferências de compra | `atualizacao-de-preferencias-compra` | Evento compartilhado presente na entrada de Compra. |
| Preferências de locação | `atualizacao-de-preferencias-locacao` | Evento compartilhado presente na entrada de Locação. |
| Preferências de investidor | `atualizar-preferencias-investidor` | Presente na entrada de Investidor e no gatilho direto da AUTO-008 ativa. |
| Preferências de proprietário | `atualizar-preferencias-proprietario` | Presente na entrada de Proprietário. |
| Captação de proprietários | `landing-page-de-captacao-de-proprietarios` | Presente na entrada de Proprietário; pode manter a jornada compartilhada com marca Premium, após homologação do envio. |
| WhatsApp | `ingwhats` | Identificador informado na estratégia anterior; compatibilidade específica com o site Premium não foi revalidada. Não duplicar a conversão de um formulário com um evento adicional de clique. |
| BTS | `Inglaterra Premium - [DV][FORMS][BTS]` | Literal confirmado por consulta histórica com Identificador igual a esse texto e pelo gatilho da automação ativa. Preservar espaços, caixa, hífen e colchetes; compatibilidade documental com API 2.0, sem POST real. |

Os identificadores `site-matriz-interesse-compra`, `site-matriz-interesse-locacao` e `site-matriz-newsletter` pertencem às regras da Matriz e não devem ser enviados pelo site Premium. A consulta das regras não constitui inventário exaustivo de todos os eventos históricos da conta.

**Decisão posterior confirmada pelo responsável:** reutilizar `inglaterra-premium-newsletter`. O código local foi atualizado; `site-premium-newsletter` não é mais enviado. Não houve alteração ou criação de segmentação de Newsletter.

## Campos personalizados e tipos

Os tipos abaixo são os tipos de apresentação exibidos no cadastro do RD. Para este conjunto, campos de texto, texto grande, escolha única e dropdown recebem uma string no payload; não enviar arrays em campos de texto nem números nos campos de faixa. “Caixa de seleção” é o nome usado pelo painel para o dropdown observado, com prévia `Selecione`.

As opções devem conservar acentos, espaços, pontuação e capitalização. Omitir campos sem valor; não preencher com string vazia, `null`, valores ilustrativos ou dados inferidos sem fonte. A confirmação de cadastro não substitui uma futura homologação de entrega pela API.

| Identificador | Tipo no painel | Opções ou formato | Cadastro |
|---|---|---|---|
| `cf_marca_de_origem` | Escolha única | `Matriz`; `Premium` | [3518811](https://app.rdstation.com.br/campos-personalizados/3518811/editar) |
| `cf_codigo_do_imovel_de_interesse` | Texto | String livre | [3518805](https://app.rdstation.com.br/campos-personalizados/3518805/editar) |
| `cf_titulo_do_imovel_de_interesse` | Texto | String livre | [3518806](https://app.rdstation.com.br/campos-personalizados/3518806/editar) |
| `cf_mensagem_do_interessado` | Texto grande | String livre | [3518807](https://app.rdstation.com.br/campos-personalizados/3518807/editar) |
| `cf_captador_do_imovel` | Texto | String livre; não presumir que captador e corretor responsável sejam a mesma pessoa | [3518808](https://app.rdstation.com.br/campos-personalizados/3518808/editar) |
| `cf_empreendimento_de_interesse` | Texto | String livre | [3518809](https://app.rdstation.com.br/campos-personalizados/3518809/editar) |
| `cf_condominio_de_interesse` | Texto | String livre | [3518810](https://app.rdstation.com.br/campos-personalizados/3518810/editar) |
| `cf_url_imovel` | Texto | URL em string | [3146955](https://app.rdstation.com.br/campos-personalizados/3146955/editar) |
| `cf_que_tipo_de_imovel_voce_procura` | Texto | String livre; não há enumeração cadastrada nesse campo | [3161270](https://app.rdstation.com.br/campos-personalizados/3161270/editar) |
| `cf_cidade_de_interesse` | Texto | String livre | [3484792](https://app.rdstation.com.br/campos-personalizados/3484792/editar) |
| `cf_regiao_de_preferencia` | Caixa de seleção | `Zona Norte`; `Zona Sul`; `Zona Leste`; `Zona Oeste` | [3027602](https://app.rdstation.com.br/campos-personalizados/3027602/editar) |
| `cf_bairros_de_interesse` | Texto | String livre, não array | [3484624](https://app.rdstation.com.br/campos-personalizados/3484624/editar) |
| `cf_faixa_de_valor_de_interesse` | Escolha única | Lista A abaixo | [3484802](https://app.rdstation.com.br/campos-personalizados/3484802/editar) |
| `cf_objetivo_do_investimento` | Escolha única | `Renda`; `Valorização`; `Renda e valorização`; `Revenda`; `Ainda estou avaliando` | [3484811](https://app.rdstation.com.br/campos-personalizados/3484811/editar) |
| `cf_prazo_para_investimento` | Escolha única | `Imediatamente`; `Até 3 meses`; `3 a 6 meses`; `6 a 12 meses`; `Mais de 12 meses`; `Ainda não defini` | [3484813](https://app.rdstation.com.br/campos-personalizados/3484813/editar) |
| `cf_cadim_vender_locar` | Escolha única | `Venda`; `Locação` | [3046331](https://app.rdstation.com.br/campos-personalizados/3046331/editar) |
| `cf_cadim_tipo_imov` | Caixa de seleção | `Casa`; `Apartamento`; `Terreno`; `Barracão`; `Sala`; `Loja`; `Sítio`; `Chácara`; `Fazenda` | [3031410](https://app.rdstation.com.br/campos-personalizados/3031410/editar) |
| `cf_cadim_cidade_prop` | Texto | String livre | [3031404](https://app.rdstation.com.br/campos-personalizados/3031404/editar) |
| `cf_cadim_bairro_prop` | Texto | String livre | [3031403](https://app.rdstation.com.br/campos-personalizados/3031403/editar) |

Lista A — `cf_faixa_de_valor_de_interesse`:

```text
Até R$ 300 mil
R$ 300 mil a R$ 500 mil
R$ 500 mil a R$ 800 mil
R$ 800 mil a R$ 1 milhão
R$ 1 milhão a R$ 1,5 milhão
R$ 1,5 milhão a R$ 2 milhões
R$ 2 milhões a R$ 3 milhões
Acima de R$ 3 milhões
Ainda estou avaliando
```

Os campos nativos definidos para a integração são `name`, `email`, `mobile_phone` e `conversion_identifier`. A aceitação de conversões somente por telefone continua sem comprovação; não inventar e-mail nem bloquear o atendimento ou o WhatsApp.

### Campos adicionais que afetam as automações atuais

Há campos semelhantes com contratos diferentes. Não trocar os identificadores apenas pela semelhança do nome.

| Identificador | Tipo no painel | Uso observado | Cadastro |
|---|---|---|---|
| `cf_faixa_de_aluguel_de_interesse` | Escolha única | Existe, mas não é o campo de faixa da regra PERFIL Locação completo consultada | [3485558](https://app.rdstation.com.br/campos-personalizados/3485558/editar) |
| `cf_faixa_de_valor_que_deseja_pagar_de_aluguel` | Escolha única | Campo efetivamente consultado pelo PERFIL Locação completo | [3027596](https://app.rdstation.com.br/campos-personalizados/3027596/editar) |
| `cf_investimento` | Caixa de seleção | Campo efetivamente consultado pelo PERFIL Investidor completo | [2757661](https://app.rdstation.com.br/campos-personalizados/2757661/editar) |
| `cf_quando_pretende_comprar` | Escolha única | Exigido pelo PERFIL Compra completo | [3467368](https://app.rdstation.com.br/campos-personalizados/3467368/editar) |
| `cf_urgencia` | Escolha única | Exigido pelo PERFIL Locação completo | [3027603](https://app.rdstation.com.br/campos-personalizados/3027603/editar) |

Opções exatas de `cf_faixa_de_aluguel_de_interesse`:

```text
Até R$ 1.500
R$ 1.501 a R$ 2.500
R$ 2.501 a R$ 4.000
R$ 4.001 a R$ 6.000
R$ 6.001 a R$ 10.000
Acima de R$ 10.000
Ainda estou avaliando
```

Opções exatas de `cf_faixa_de_valor_que_deseja_pagar_de_aluguel`:

```text
Até R$1.200
R$1.200 a R$2500
R$2500 a R$3500
R$3500 a R$5000
Acima de R$5000
```

Opções exatas de `cf_investimento`:

```text
Compra até R$250.000
Compra de R$250.001 à R$500.000
Compra de R$500.001 à R$750.000
Compra de R$750.001 à R$1.000.000
Compra de R$1.000.001 à R$2.000.000
Compra de R$2.000.001 à R$4.000.000
Compra mais de R$4.000.001
```

Opções de `cf_quando_pretende_comprar`: `Imediatamente`; `Nos próximos 3 meses`; `Nos próximos 6 a 12 meses`; `Ainda estou pesquisando`.

Opções de `cf_urgencia`: `O quanto antes!`; `Próximo 3 meses`; `Só pesquisando, por enquanto`.

## Segmentações e automações

### Avaliação de ingresso retroativo

**Impacto retroativo observado em 01/12/2026: zero contatos em Compra e zero em Locação.** Antes de salvar, foram feitas consultas temporárias no editor: somente Dados de conversão / Identificador / **é igual a** cada literal Premium, sem filtros de data, marca ou perfil. Para ambos, a prévia retornou “Nenhum Lead atende aos critérios”. As consultas foram descartadas por recarregamento, sem salvar a simulação.

| Evento isolado | Contatos históricos encontrados | Acréscimo retroativo observado |
|---|---:|---:|
| `site-premium-interesse-compra` | 0 | 0 |
| `site-premium-interesse-locacao` | 0 | 0 |

O conjunto recém-elegível é `contatos do novo evento menos contatos já na entrada`. Como o primeiro conjunto estava vazio nas duas consultas, o acréscimo observado foi zero. A estimativa inicial de aproximadamente 445 leads na entrada de Compra era o total da lista, **não** a quantidade retroativa. A medição corresponde à prévia do RD naquele momento, não a uma garantia sobre alterações futuras ou sobre atraso de indexação do serviço.

Com o risco dimensionado e sem contatos retroativos observados, foi executada a autorização anterior de prosseguir nessa condição: acrescentado somente um sexto grupo **OU**, Identificador **é igual a** o evento Premium correspondente. Os cinco grupos anteriores foram preservados integralmente. A persistência dos seis grupos e dos literais Matriz/Premium foi verificada após recarregar cada editor, com atualização em 01/12/2026. Não foram criadas segmentações, eventos de teste ou jornadas.

AUTO-002 e AUTO-003 mantêm a entrada pelas listas existentes; a ampliação das listas já incorpora os eventos Premium aos fluxos, sem editar, pausar ou reativar as automações. Conversões repetidas de um contato que permanece na lista não garantem nova execução. O aviso do RD sobre impacto em fluxos ativos permanece pertinente: uma futura ampliação com histórico não vazio exige nova medição antes de salvar.

### Alternativa por novas conversões, semelhante à AUTO-008

O editor de **ambas** as automações permite adicionar um grupo **OU** com “Leads que vão atender aos critérios” / “Converteram no evento”, mantendo intacta a entrada original por segmentação. Esse desenho preserva os critérios de URL, identificador, Finalidade e preferências da Matriz, além dos ramos, perfis completos, tags, e-mails e esperas existentes. Substituir toda a entrada por uma lista de eventos perderia caminhos atuais, especialmente mudanças de Finalidade sem nova conversão.

**Não aplicado:** as buscas exatas de `site-premium-interesse-compra` e `site-premium-interesse-locacao` retornaram seletores sem opções. Não foi possível vincular esses eventos ao gatilho direto sem primeiro disponibilizá-los no catálogo do RD; nenhuma conversão foi criada para isso. As simulações dos fluxos foram descartadas e o gatilho original foi conferido novamente.

Se a estratégia desejar reentrada por novas conversões após os eventos aparecerem naturalmente, retomar o desenho misto no mesmo fluxo, com entrada futura em cada grupo. Avaliar antes o comportamento de reentrada e a sobreposição entre ingresso na lista e conversão na mesma ação; não presumir duas execuções nem uma deduplicação não demonstrada. Não acrescentar um segundo evento ao site nem duplicar o fluxo. Essa alternativa não é necessária para a primeira entrada Premium já coberta pela lista ampliada.

### Compra

[ENTRADA Compra, 20193441](https://app.rdstation.com.br/segmentation/edit/20193441) possui seis grupos ligados por **OU**:

1. Dados de conversão, Identificador, contém `/imoveis/a-venda/`.
2. Dados de conversão, URL da Conversão, contém `/imoveis/a-venda/`.
3. Campo Finalidade, igual a `Comprar de terceiros`.
4. Converteu no evento `atualizacao-de-preferencias-compra`.
5. Dados de conversão, Identificador, contém `site-matriz-interesse-compra`.
6. Dados de conversão, Identificador, **é igual a** `site-premium-interesse-compra` — acrescentado em 01/12/2026.

[AUTO-002 — Novo Lead — Compra](https://app.rdstation.com.br/automacao-de-marketing-beta/editor/763153ab-1f72-43b9-84b7-5b0854f6ecaf) está ativa. A entrada é “Leads que vão atender aos critérios”, ao entrar na lista ENTRADA Compra. A configuração permite percorrer o fluxo mais de uma vez; em entradas por segmentação, isso depende de sair e voltar a atender aos critérios. Uma nova conversão não garante reentrada se o contato já permanece na lista.

O fluxo adiciona `JORNADA | COMPRA` e `REATIVACAO | ELEGIVEL`; separa perfil completo/incompleto, envia o e-mail correspondente e, no ramo incompleto, verifica o perfil após 3 dias. Se continuar incompleto, há espera de 87 dias e marcação de elegibilidade à reativação.

[PERFIL Compra completo, 20193713](https://app.rdstation.com.br/segmentation/edit/20193713) exige, por **E**, preenchimento de `cf_que_tipo_de_imovel_voce_procura`, `cf_faixa_de_valor_de_interesse`, `cf_regiao_de_preferencia` e `cf_quando_pretende_comprar`.

**Para Premium:** evento incorporado como alternativa explícita na entrada compartilhada. Não depender do caminho da URL nem confundir `cf_url_imovel` com o metadado “URL da Conversão”. O gatilho da AUTO-002 permanece por segmentação.

### Locação

[ENTRADA Locação, 20193796](https://app.rdstation.com.br/segmentation/edit/20193796) possui seis grupos ligados por **OU**:

1. Dados de conversão, Identificador, contém `/imoveis/para-alugar/`.
2. Dados de conversão, URL da Conversão, contém `/imoveis/para-alugar/`.
3. Campo Finalidade, igual a `Alugar`.
4. Converteu no evento `atualizacao-de-preferencias-locacao`.
5. Dados de conversão, Identificador, contém `site-matriz-interesse-locacao`.
6. Dados de conversão, Identificador, **é igual a** `site-premium-interesse-locacao` — acrescentado em 01/12/2026.

[AUTO-003 — Novo Lead — Locação](https://app.rdstation.com.br/automacao-de-marketing-beta/editor/93b33975-1340-483a-a9f7-9839373755b3) está ativa. A entrada ocorre para leads que vão atender aos critérios da ENTRADA Locação. Permite mais de uma passagem, condicionada à reentrada na lista. Adiciona `JORNADA | LOCACAO`, separa perfil completo/incompleto, envia e-mails correspondentes, verifica novamente após 3 dias no ramo incompleto e, se necessário, espera 87 dias e adiciona `REATIVACAO | ELEGIVEL`.

[PERFIL Locação completo, 20193874](https://app.rdstation.com.br/segmentation/edit/20193874) exige, por **E**, `cf_que_tipo_de_imovel_voce_procura`, `cf_faixa_de_valor_que_deseja_pagar_de_aluguel`, `cf_regiao_de_preferencia` e `cf_urgencia` preenchidos.

**Para Premium:** evento incorporado como alternativa explícita na entrada compartilhada. Preencher apenas `cf_faixa_de_aluguel_de_interesse` não satisfaz a atual condição de faixa do perfil completo.

### Investidor

[ENTRADA Investidor, 20296654](https://app.rdstation.com.br/segmentation/edit/20296654) contém uma condição: converteu no evento `atualizar-preferencias-investidor`.

[AUTO-008 | Investidor](https://app.rdstation.com.br/automacao-de-marketing-beta/editor/996cb043-aa46-4718-a380-5a0665a26164) está ativa e recebe **novas conversões diretamente nesse evento**. A entrada não está configurada pela segmentação. Adiciona `JORNADA | INVESTIDOR` e divide pelo perfil completo: o ramo completo marca oportunidade e envia à integração existente; o incompleto envia e-mail para completar informações.

[PERFIL Investidor completo, 20296673](https://app.rdstation.com.br/segmentation/edit/20296673) exige, por **E**, `cf_investimento`, `cf_objetivo_do_investimento` e `cf_prazo_para_investimento` preenchidos.

**Para Premium:** manter o evento compartilhado e enviar a marca Premium no mesmo envio. Não é necessário um evento exclusivo por marca para esse caminho. Objetivo do investimento não é obrigatório para **ingresso**, mas continua compondo a condição de **perfil completo**. Enviar `cf_faixa_de_valor_de_interesse` não preenche automaticamente `cf_investimento`. Preservar o gatilho por novas conversões, sem ingresso retroativo por mudança de segmentação.

### Proprietário

[ENTRADA Proprietário, 20198776](https://app.rdstation.com.br/segmentation/edit/20198776) contém três grupos ligados por **OU**:

1. Converteu em `landing-page-de-captacao-de-proprietarios`.
2. Objetivo do proprietário, `cf_cadim_vender_locar`, está preenchido.
3. Converteu em `atualizar-preferencias-proprietario`.

[AUTO-005 — Proprietário | Angariação](https://app.rdstation.com.br/automacao-de-marketing-beta/editor/b53b90ad-56a3-4062-9430-30872cb7b5bd) está ativa e entra pela lista ENTRADA Proprietário, para leads que vão atender aos critérios. Adiciona `JORNADA | PROPRIETARIO`, divide pelo perfil completo, marca oportunidade e envia à integração existente em ambos os ramos; o ramo incompleto também envia e-mail para completar informações.

[PERFIL Proprietário completo, 20198789](https://app.rdstation.com.br/segmentation/edit/20198789), efetivamente usado por esse fluxo, exige por **E** nome, e-mail, celular, objetivo, tipo, cidade e bairro do proprietário preenchidos. Existe outro segmento com nome semelhante e outro fluxo AUTO-005 inativo; não substituir referências somente por coincidência de nome.

**Para Premium:** os dois eventos compartilhados já estão contemplados. Não há condição de marca na entrada consultada. Não criar uma segunda jornada; homologar o payload Premium e preservar o encaminhamento comercial existente.

### Newsletter

[Newsletter Premium, 20327612](https://app.rdstation.com.br/segmentation/edit/20327612) tem uma condição: converteu em `inglaterra-premium-newsletter`. Não há filtro adicional de marca nessa regra.

[Newsletter, 11099214](https://app.rdstation.com.br/segmentation/edit/11099214) possui grupos ligados por **OU**:

1. Converteu em qualquer evento nos últimos 4 meses, até o mês passado, **OU** abriu qualquer e-mail em data igual ou posterior a 14/10/2023.
2. Tag igual a `leads_frios_c2s`.
3. Visitou qualquer página em data igual ou posterior a 01/06/2024.
4. Converteu em `pop-up-25-anos`.
5. Converteu em `site-matriz-newsletter`.

A busca de automações pelo nome `newsletter` não retornou resultados, e as duas segmentações não exibiram o aviso de uso como entrada de fluxo ativo. Isso não comprova ausência de uso em campanhas ou em fluxos com outros nomes; não há gatilho de automação de Newsletter confirmado para reproduzir no site.

**Para Premium:** divergência resolvida localmente com `inglaterra-premium-newsletter`, conforme confirmação do responsável. A regra ampla da Newsletter pode incluir contatos por outros comportamentos, mas isso não equivale a consentimento de marketing. Não instalar Lead Tracking para satisfazer a condição histórica de visita. Não alterar nem unificar essas segmentações nesta etapa.

## Marca Premium nas quatro landing pages compartilhadas

| Jornada | Landing page | Evento a preservar |
|---|---|---|
| Compra | [Atualização de preferências de compra](https://marketing.imobiliariainglaterra.com.br/atualizacao-de-preferencias-compra) | `atualizacao-de-preferencias-compra` |
| Locação | [Atualização de preferências de locação](https://marketing.imobiliariainglaterra.com.br/atualizacao-de-preferencias-locacao) | `atualizacao-de-preferencias-locacao` |
| Investidor | [Atualizar preferências de investidor](https://marketing.imobiliariainglaterra.com.br/atualizar-preferencias-investidor) | `atualizar-preferencias-investidor` |
| Proprietário | [Atualizar preferências de proprietário](https://marketing.imobiliariainglaterra.com.br/atualizar-preferencias-proprietario) | `atualizar-preferencias-proprietario` |

A homologação anterior fornecida pelo responsável validou conversões, preservação de dados de outras jornadas e SSL em 30/11/2026, com marca Matriz. Foi reaproveitada sem repetir conversões. Em **01/12/2026**, o receptor Premium foi implementado e publicado nas quatro páginas, com validação dos controles antes da submissão.

Correção da inspeção anterior: havia código `SITE-MATRIZ` no JavaScript em HEAD; o editor carrega esse conteúdo de forma assíncrona e o estado inicialmente vazio não representava a configuração final. O conteúdo completo foi copiado pelo próprio editor e preservado integralmente. O adaptador `PREMIUM-LP-BRAND v1` foi acrescentado ao final, sem substituir scripts existentes. O HEAD de Proprietário contém também o tratamento da página de preferências e foi preservado em sua versão específica.

| Página no RD | ID | Resultado |
|---|---|---|
| [Compra](https://app.rdstation.com.br/landing-pages/9424376) | `9424376` | Publicada e validada |
| [Locação](https://app.rdstation.com.br/landing-pages/9425937) | `9425937` | Publicada e validada |
| [Investidor](https://app.rdstation.com.br/landing-pages/9471360) | `9471360` | Publicada e validada |
| [Proprietário](https://app.rdstation.com.br/landing-pages/9426744) | `9426744` | Publicada e validada |

### Contrato de transmissão implementado

Usar o parâmetro **`origem_marca`**, com valores exatos `Premium` e `Matriz`, nas quatro páginas existentes. O parâmetro é metadado de origem, não autenticação nem autorização de marketing.

| Situação na URL | Comportamento da página |
|---|---|
| Um único `origem_marca=Premium` | Registrar `Premium` no campo existente `cf_marca_de_origem` da mesma submissão. |
| Um único `origem_marca=Matriz` | Registrar `Matriz` no mesmo campo. |
| Parâmetro ausente, inválido ou repetido | Preservar o comportamento Matriz já homologado; nunca inferir Premium do referrer, de cookies ou do valor anterior do contato. |

Exemplos de links do site Premium:

```text
https://marketing.imobiliariainglaterra.com.br/atualizacao-de-preferencias-compra?origem_marca=Premium
https://marketing.imobiliariainglaterra.com.br/atualizacao-de-preferencias-locacao?origem_marca=Premium
https://marketing.imobiliariainglaterra.com.br/atualizar-preferencias-investidor?origem_marca=Premium
https://marketing.imobiliariainglaterra.com.br/atualizar-preferencias-proprietario?origem_marca=Premium
```

Construir os links com `URL`/`URLSearchParams`, preservando as UTMs existentes e substituindo somente `origem_marca`. Não manter a marca em armazenamento persistente entre visitas: um acesso Premium não pode contaminar um acesso posterior da Matriz.

O DOM publicado das quatro páginas confirmou controles `input[type=radio]` com `name="cf_marca_de_origem"`, opções literais `Matriz` e `Premium`. O adaptador atua nesses controles existentes, somente nos quatro caminhos e nos formulários cuja ação é `https://cta-redirect.rdstation.com/v2/conversions`. Não cria campos, eventos, formulários ou requisições.

Para um parâmetro válido, protege a marca com `data-always-visible="true"` antes do processamento do formulário inteligente, seleciona o rádio correspondente e dispara os eventos locais `input`/`change` quando necessário. Reaplica a seleção no carregamento, em inserções do DOM, em `pageshow`, após reset e na fase de captura de clique em botões e de `submit`, antes dos manipuladores nativos. Não chama `submit()`, não instala tracking e não modifica consentimentos, UTMs ou os demais campos. A implementação publicada está versionada em [rd-station-landing-pages-marca.js](rd-station-landing-pages-marca.js), para inserir dentro de um elemento `script` em HEAD, **uma única vez**.

Sem parâmetro válido, o adaptador retorna sem interferir no código existente da Matriz. Valores com caixa diferente, vazios, desconhecidos ou repetidos não são promovidos a Premium. A seleção padrão global não foi alterada. A persistência de marca entre visitas não foi implementada.

### Validação sem conversão — 01/12/2026

Após a confirmação “Sua Landing Page está pronta!”, foram visitadas as URLs publicadas, aguardado o carregamento e inspecionados apenas os controles de marca. Os mesmos cinco cenários passaram nas quatro páginas (**20 verificações**):

| Query | Marca selecionada e habilitada nas quatro páginas |
|---|---|
| Ausente | `Matriz` |
| `origem_marca=Premium` | `Premium` |
| `origem_marca=Matriz` | `Matriz` |
| `origem_marca=Invalida` | `Matriz` |
| `origem_marca=Premium&origem_marca=Matriz` | `Matriz` |

Em cada cenário havia somente um rádio de marca selecionado, habilitado e com o nome correto para a serialização nativa. A navegação alternada Premium → Matriz não manteve a escolha anterior. O marcador da versão publicada foi confirmado nas quatro páginas. Nenhum botão de submissão foi acionado, nenhum CAPTCHA foi resolvido e nenhum contato ou conversão foi criado.

**Limite da validação:** comprova o preenchimento antes da submissão e a presença do controle no formulário publicado; não comprova recebimento no RD, execução da automação ou todos os estados possíveis de contatos conhecidos. Essa homologação de ponta a ponta permanece para uma etapa expressamente autorizada. O transporte nativo, eventos de preferências e scripts da Matriz foram preservados. O Codex do site ainda deve garantir que seus links emitam o parâmetro, preservando UTMs; esta etapa alterou as landing pages, não os componentes de navegação do site.

Como o campo é de escolha única no contato, ele não representa simultaneamente várias origens. Para preservar histórico entre marcas, manter eventos por ação e jornada e não tratar o valor atual do campo como histórico completo. A política de primeira versus última origem precisa ser respeitada pela estratégia; o contrato solicitado para novas conversões deste site é enviar Premium.

## BTS

**Sim, já existe um evento destinado ao BTS.** O [fluxo ativo de BTS](https://app.rdstation.com.br/automacao-de-marketing-beta/editor/c653c08f-2fe1-403e-a9e8-e3f0eef79ee9), chamado `[DV][AUTM][FLUXO][LEAD][BTS][2026]`, tem entrada por novas conversões no evento exibido como `Inglaterra Premium - [DV][FORMS][BTS]`. O fluxo adiciona a tag `BTS` e encaminha leads à integração existente.

**Identificador literal confirmado em 01/12/2026:** `Inglaterra Premium - [DV][FORMS][BTS]`.

A confirmação não se limitou ao rótulo da automação: uma consulta temporária isolada por **Dados de conversão / Identificador / é igual a** esse texto encontrou registros históricos, com estimativa de aproximadamente **2 leads**. A simulação foi descartada por recarregamento; a segmentação de Locação voltou aos seis grupos salvos, sem qualquer critério BTS. O seletor também contém outros eventos com BTS no nome; eles não são equivalentes ao literal usado por esse fluxo.

**Compatibilidade documental com a API 2.0:** a [documentação oficial](https://developers.rdstation.com/reference/conversao) define `payload.conversion_identifier` como identificador da conversão e apresenta inclusive um exemplo com espaços e acento (`Conversão exemplo`). Usar o literal confirmado como string JSON, sem criar slug, remover colchetes ou codificar o valor como URL:

```json
{
  "event_type": "CONVERSION",
  "event_family": "CDP",
  "payload": {
    "conversion_identifier": "Inglaterra Premium - [DV][FORMS][BTS]",
    "cf_marca_de_origem": "Premium"
  }
}
```

O trecho demonstra somente os campos de roteamento; não é uma requisição completa para envio e não contém dados de contato ou credenciais. Não foi executado POST, nem comprovado o acionamento da automação por uma nova chamada de API. O literal e o contrato documental estão confirmados; a entrega de ponta a ponta continua sem teste real por determinação do responsável.

O site possui BTS corporativo e mantém integração de atendimento por Resend, conforme o registro local. O próximo Codex deve preservar essa integração e evitar duplicar encaminhamentos comerciais ao conectar o fluxo RD, que já encaminha leads. Não associar BTS automaticamente às jornadas de comprador residencial ou proprietário comum.

## Pendências para execução pelo Codex do site

| Pendência | Resolução necessária |
|---|---|
| Compra e Locação Premium | Resolvido: consulta histórica isolada retornou zero por evento; grupos OU salvos e verificados, com entrada nas automações pelas listas existentes. Gatilho direto futuro avaliado, mas eventos ainda indisponíveis nos seletores; nenhuma automação foi salva nesta etapa. |
| Newsletter | Resolvido localmente: somente `inglaterra-premium-newsletter`, com consentimento de marketing separado. Integração continua desativada. |
| Schema local | Resolvido localmente: strings escalares, bairro como texto, opções exatas versionadas e dropdown do tipo do proprietário. Campos desconhecidos ou incompatíveis são recusados. |
| Perfis completos | Decidir se os formulários vão coletar os campos adicionais usados nas regras atuais. Não preencher informações apenas para forçar perfil completo nem trocar campos existentes por aproximação. |
| Landing pages | Receptor publicado e preenchimento pré-submissão validado em 20 cenários. Links preparados junto aos formulários locais, com Premium e preservação de atribuição. Recebimento da conversão não testado, conforme proibição de conversões reais. |
| BTS | Literal confirmado: `Inglaterra Premium - [DV][FORMS][BTS]`, compatível documentalmente com `conversion_identifier`. Conciliar encaminhamentos Resend/RD antes de integrar; entrega real não testada. |
| Credencial | Existência confirmada via metadados Vercel em 01/12/2026: projeto `inglaterrapremium`, time Inglaterra Premium, variável sensível em Production e também Preview. Valor não consultado. Nenhuma alteração de configuração. |
| Consentimento | Manter separadas solicitação de atendimento e autorização para comunicações. Revisar o ingresso nos fluxos que enviam e-mail para que o evento comercial não seja tratado, por si só, como autorização de marketing. |

Manter bloqueio de conversões reais em desenvolvimento e Preview; usar mocks nos testes. Preservar deduplicação, UTMs disponíveis, histórico de jornadas, WhatsApp e atendimento mesmo com falha do RD. Não instalar script de Lead Tracking nem rastreamento SPA. Não criar campos, contatos duplicados, jornadas ou segmentações por marca.

Na etapa remota anterior, o código da integração do site não foi modificado. Foram alteradas apenas as duas segmentações e o JavaScript em HEAD das quatro landing pages, conforme autorização e medição descritas acima. Não foram alterados campos, perfis completos, consentimentos, automações, integrações comerciais ou credenciais. Este documento não autoriza conversões reais nem deploy do site.


### Atualização local posterior — 01/12/2026

Eventos, contrato de campos, captação BTS e links junto aos formulários foram atualizados conforme confirmação do responsável. O registro BTS depende de sucesso do Resend, consentimento de atendimento e e-mail válido, e é agendado sem bloquear a resposta comercial. As proteções de ambiente, allowlist, deduplicação e desligamento permanecem. Migração e reversão foram apenas preparadas/revisadas, sem execução. Ver [implementação local](rd-station-marketing.md) e [revisão da deduplicação](rd-station-deduplicacao-revisao.md). Nenhuma nova alteração no RD foi realizada nessa tarefa local.


### Fechamento das três pendências — 01/12/2026

1. **Vercel:** `RD_STATION_API_KEY` existe como variável sensível em Production no projeto correto (`prj_oAkRMtS7SYS1ie2PMBHnjcujCPGA`). Também está associada a Preview; o bloqueio de ambiente permanece. A leitura foi exclusivamente de metadados, sem descriptografar ou testar a chave. `RD_STATION_ENABLED` e `RD_STATION_CONFIRMED_EVENTS` não constavam na listagem do projeto; nenhum flag foi habilitado.
2. **Migração:** permissões/RLS, oito reservas concorrentes e reversão/restauração aprovadas em branch Neon isolado. Uma reserva na concorrência; duas linhas sintéticas preservadas no rollback. Ver [evidências e limites](rd-station-deduplicacao-revisao.md). Nada aplicado em produção.
3. **BTS:** inspeção somente leitura confirmou que a automação existente encaminha para `atendimento.imobiliariainglaterra.com.br`. O endereço autenticado completo não foi registrado. Não foi possível confirmar se esse destino também notifica os destinatários do Resend ou se possui idempotência compartilhada. O site mantém **Resend como único encaminhamento comercial**; `rdEnabled("bts")` agora retorna falso mesmo com flags gerais e evento na allowlist. O literal, parser e payload BTS permanecem preparados, mas não há envio BTS ao RD. A automação remota foi preservada para suas origens existentes.

Impedimento BTS: para liberar o registro RD do formulário local, confirmar o comportamento do destino externo e implementar uma única responsabilidade de notificação ou deduplicação compartilhada, sem alterar outros ingressos BTS. Não usar falha/timeout do RD como motivo de segundo encaminhamento: o resultado pode ser ambíguo. A trava evita duplicidade **entre os dois canais**, mas não promete idempotência de reenvios independentes no Resend.

Validação desta alteração: três testes focados (trava geral e BTS, todos com mocks) aprovados e TypeScript sem erros. A suíte anterior de 16 testes não foi repetida integralmente. Integração desativada; sem conversão real, migração em produção, build, push ou deploy. Este fechamento substitui as pendências de credencial e ensaio SQL mencionadas nos registros anteriores.


### Atualização final de preparação — 01/12/2026

`RD_STATION_API_KEY` removida exclusivamente do target Preview na Vercel; Production preservado no mesmo registro sensível, sem enviar/alterar o valor. Leitura posterior confirmou target somente Production. Deployments antigos não são modificados por essa configuração; nenhum deploy foi feito.

BTS mantido exclusivamente pelo Resend, com bloqueio de envio RD independente das flags gerais, até homologação dos encaminhamentos externos. Não houve alteração do fluxo RD remoto.

Compatibilidade com pooling transacional revisada no código (um client por transação, SET LOCAL, advisory lock transacional). **Homologação da role/pooler efetivos de Production permanece impedida:** DATABASE_URL sensível não revelou host/role/banco pelo conector, e não há configuração local equivalente disponível. Os testes isolados anteriores não comprovam essa identidade. Não foi realizado SQL em produção nem repetidos testes aprovados.

Procedimento completo de pré-validação, migração, publicação desativada, ativação, homologação real futura e reversão: [rd-station-publicacao.md](rd-station-publicacao.md). Diagnóstico somente leitura: `db/rd-station.preflight.sql`. Confirmação segura de host, banco e role (sem senha/URL autenticada) é necessária para concluir a homologação de conexão antes da ativação. Esta atualização substitui o registro anterior de chave também em Preview.


## Conciliação final com Production — 01/12/2026

Esta seção prevalece sobre descrições anteriores de implementação local. O candidato está no worktree `.publish-map`, baseado em Production `457b72664577d7078340601f4c34393be2c92ae3`. Procedimento completo: `docs/rd-station-publicacao-definitiva.md` desse worktree.

- Contato existente produz uma única conversão de compra ou locação, de acordo com o foco explícito, com marca Premium. Newsletter mantém `inglaterra-premium-newsletter`. Busca salva preserva o evento preexistente `inglaterra-premium-salva-busca` e seus critérios/consentimento; nenhuma jornada nova foi criada.
- Todas as rotas RD existentes convergem no transporte e política comuns, incluindo verificação final antes da reserva/envio. Flag única `RD_STATION_ENABLED`, ambiente Production e allowlist obrigatórios. Nenhuma variável Production foi alterada.
- BTS exclusivamente Resend. O identificador documentado `Inglaterra Premium - [DV][FORMS][BTS]` permanece sem envio pela aplicação até homologação dos encaminhamentos externos; a allowlist não consegue habilitá-lo.
- Links das quatro páginas compartilhadas junto aos formulários preservam UTMs e incluem `origem_marca=Premium`. Isso não substitui o preenchimento/homologação do campo no RD.
- Campos enviados passam pela validação dos identificadores/opções do contrato; vazios são omitidos. Atendimento não concede marketing. Contato sem e-mail continua via WhatsApp sem conversão RD.
- Históricos legados mantidos; reserva comum transacional adicionada. Removida criação automática de schema dos caminhos RD. A migração de compatibilidade legada é apenas preparada e não aplicada.
- Diagnóstico administrativo somente leitura implementado; execução na conexão real depende de publicação staged autorizada. Reversão para o deployment antigo não desliga RD; fallback seguro preparado em patch exige build próprio.
