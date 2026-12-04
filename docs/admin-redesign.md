# Reestruturação administrativa — revisão local

Implementação restrita ao admin. Sem deploy, alterações em APIs, ações de persistência,
schemas, banco, variáveis de ambiente ou componentes públicos.

## Navegação

- `/admin`: indicadores obtidos de consultas reais e atalhos.
- `/admin/lancamentos`: cards, busca, filtro e escolha de criação manual/PDF.
- `/admin/lancamentos/novo`: editor de criação.
- `/admin/lancamentos/[id]/editar`: editor dedicado; URLs antigas `?editar=` redirecionam.
- `/admin/banners`: banners manuais e automáticos separados.
- `/admin/conteudo`: responsabilidade do Sanity; URL do Studio pendente de confirmação.
- `/admin/configuracoes`: usuários e diagnóstico (somente administradores).
- `/admin/configuracoes/diagnostico`: apresentação do endpoint existente, sem credenciais.

## Estado e campos

As cinco abas mantêm seus campos montados. Arquivos permanecem no estado do editor
e são recolocados no FormData após falhas de validação. A importação permanece
montada mesmo quando recolhida ou em outra aba. Seu estado de processamento bloqueia
os campos dependentes e o salvamento até aplicar as imagens.

1. Dados gerais: importação, nome, slug, bairro, cidade, estado, status, construtora,
   entrega, faixa, metragens, unidades, endereço, latitude e longitude.
2. Hero: origem da imagem, alinhamento, cor, posições desktop/mobile e sobreposição.
3. Conteúdo: descrições, diferenciais, subtítulo, tipologias, observações, áreas
   comuns, localização e perguntas. Editores estruturados serializam o contrato existente.
4. Mídia: logo, capa, galeria, arquivos existentes/novos e enquadramentos.
5. Revisão: vínculo Kenlo/imóvel, origem do book, notas, situação e confirmação editorial.

O hero reutiliza `LancamentoHero` em iframe com viewport independente. A prévia
completa reutiliza `LancamentoLanding` com `preview=true`, usa URLs locais de arquivos
selecionados e não salva nem permite envio de leads.

## Decisões preservadas

- “Retirar do ar” descreve a antiga ação “Excluir”, que apenas marca o registro inativo.
- Salvar rascunho de uma LP publicada exige confirmação de retirada do ar.
- Publicação pelo editor e publicação de cadastro salvo continuam com suas validações próprias.
- Banners automáticos só mudam pelo lançamento correspondente.
- Banners manuais mantêm ordem numérica; não foi criada persistência em lote.
- Usuários mantêm o mecanismo existente de convite/atualização de papel.
- Importação mantém limites e serviços atuais; não foi criado um novo extrator de imagens.
- Preview mantém bloqueios de escrita e serviços externos. Consultas administrativas
  de banners usam o mesmo derivador público sobre a conexão restrita do ambiente.

## Validação

- TypeScript e build offline isolado.
- Testes existentes de autenticação, sessão, publicação, extração/normalização,
  hero, banners e política de ambientes.
- `npm run test:admin-ui`: Chrome local, servidor temporário, ações substituídas
  apenas no bundle de testes e tráfego externo bloqueado. Verifica todos os nomes
  de campos, troca de abas, arquivos em repetição de salvamento, valores independentes
  do hero, prévia completa, confirmação ao sair e ausência de overflow mobile.
- Capturas locais em `tmp/cms-review/`; não constituem ambiente publicado.

Não houve publicação real de LP, envio de e-mail/lead, upload de teste ou escrita
nos serviços de produção. Validação integrada dessas operações exige ambiente de
testes autorizado; as proteções atuais não foram flexibilizadas.
