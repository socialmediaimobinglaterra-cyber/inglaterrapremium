# Landing pages de lançamentos — modelo aprovado The View

## Fluxo implementado

1. Admin → Lançamentos → selecionar book PDF (até 100 MB / 120 páginas).
2. PDF.js lê o documento no navegador; o PDF original não é armazenado. Apenas o texto segue para a extração estruturada com a integração OpenAI existente.
3. A geometria identifica candidatas de página inteira (97% em ambas as dimensões). Uma análise visual em lotes de até 8 miniaturas distingue fotos/perspectivas de plantas, mapas, colagens e páginas gráficas. Fotos são pré-selecionadas (até 20), a primeira fachada selecionada é sugerida como capa e legendas da própria página preenchem o ambiente. Sem legenda, o campo fica vazio e o texto alternativo usa uma descrição genérica com a página. A ausência de texto selecionável exige cadastro manual nesta versão; não há OCR.
4. A seleção sugerida é enviada automaticamente e permanece editável. Cada JPEG é enviado separadamente, limitado a 3 MB, para o Blob privado já utilizado pelo projeto. Isso evita enviar um PDF de 60 MB ou toda a galeria em uma Server Action.
5. O formulário recebe o rascunho assim que a extração textual termina. A seleção inicial de imagens é aplicada automaticamente. Se o editor mudar imagens, ambientes ou capa, usa Aplicar seleção de imagens; textos já editados são preservados e o formulário aguarda essa aplicação antes de salvar. Nome, bairro/cidade, metragens, tipologias, total de unidades do projeto, áreas comuns, perguntas e notas internas são editáveis. Preço e disponibilidade comercial não são inferidos do book.
6. Salvar sem marcar publicação mantém o cadastro fora da página pública, menu e sitemap. A lista oferece prévia privada autenticada. Para publicar são obrigatórios revisão explícita, nome/slug, bairro, descrição e capa.
7. Os novos cadastros usam a tabela `lancamento_lps`, criada na primeira visita autenticada ao admin. `ativo` determina visibilidade; campos editoriais são persistidos em `raw` JSONB. O catálogo atual do Sanity permanece disponível. Menu e sitemap combinam as duas fontes; para o mesmo slug, a LP publicada no admin prevalece.

## Página pública

Rota `/lancamentos/[slug]`, com Header/Footer existentes, paleta e fonte da marca, template baseado no HTML aprovado, capa sem recorte, resumo factual, tipologias, áreas comuns, galeria ampliável, localização, FAQ e contato. Campos ausentes são omitidos. O mapa só recebe link quando existem coordenadas cadastradas; não se usa endereço do showroom como endereço do empreendimento.

O contato reutiliza DevelopmentContact da versão atual de produção, mantendo WhatsApp e links de preferências existentes. A prévia privada desativa envio de contatos. SEO inclui canonical, metadados sociais, sitemap, conteúdo no servidor e JSON-LD escapado para impedir quebra da tag script. Não há promessa de indexação/ranking ou de citações por IA.

## Limites de ambiente e operação

- OPENAI_API_KEY e BLOB_READ_WRITE_TOKEN existentes são usados no servidor. Nenhuma chave é exposta ao cliente.
- As proteções existentes continuam bloqueando integrações fora de Production e banco local/Preview permanece somente leitura. Não foram alteradas variáveis ou configurações da Vercel.
- A publicação do código deve seguir exclusivamente o fluxo GitHub/main do projeto. Nenhum comando de deploy Vercel foi utilizado.
- Uploads interrompidos podem deixar imagens órfãs no Blob; o editor reaproveita URLs já enviadas durante a mesma sessão. Limpeza automática de órfãos e armazenamento do PDF original não fazem parte desta versão.
- Salve o rascunho antes de fechar a aba. PDF e dados ainda não salvos ficam somente na sessão aberta.

## Validação

Testes de contrato editorial, autenticação e revisão antes da publicação, limites de API, bloqueio de Preview, upload por imagem e escape de JSON-LD em `tests/lancamento-*.test.ts`. O PDF The View de 39 páginas foi processado com PDF.js; a capa aprovada (página 1) e as imagens de página inteira foram identificadas.

Compilação de produção e TypeScript verificados. A confirmação integrada com banco/Blob/OpenAI reais depende de ambiente autorizado para escrita e de sessão administrativa; serviços reais não foram acionados nos testes. Há falhas anteriores nos testes BTS/RD, fora dos arquivos deste trabalho, registradas na entrega.

Referências de implementação: https://github.com/mozilla/pdf.js/blob/master/examples/webpack/main.mjs e https://developers.openai.com/api/docs/guides/structured-outputs?api-mode=chat.

Validação da release sobre main d665c9b: build offline e TypeScript passaram. A suíte executou 135 testes (131 passaram, 4 falhas BTS/RD reproduzidas também com os arquivos originais de main). Teste adicional cobre acesso anônimo às imagens de LPs publicadas e bloqueio das não publicadas.

## Hero configurável
O componente padrão usa a capa cadastrada em largura total e altura da primeira dobra descontando a altura medida do menu. Exibe somente status, nome, bairro/cidade, construtora, CTA Receber informações para #contato e seta para a próxima seção. DM Sans, títulos leves e CTA #A6402A conforme aprovação específica. O admin salva raw.hero: alignment, desktopX/Y, mobileX/Y, textColor e overlay (0–60%). Padrões: direita, foco central, texto escuro, sem sobreposição. A prévia usa as mesmas configurações; metadados e integrações não foram alterados. A legibilidade e o enquadramento devem ser conferidos com a foto escolhida em desktop e mobile.

## Conversão nas LPs e fachada The View
CTAs comerciais do hero, unidades, localização, contato e barra mobile abrem um dialog com nome, telefone, e-mail e autorização de contato. Após confirmação 200 do RD, navega para wa.me/5543967271660; resposta incerta/erro não é tratada como sucesso. Reutiliza site-premium-interesse-compra e a política/ledger existentes, sem novo evento ou campo RD: cf_empreendimento_de_interesse, cf_url_imovel, cf_mensagem_do_interessado, tags lp:slug e cta:posição, mais source/medium/campaign. Requer as configurações RD existentes ativas e evento compra confirmado. A prévia não envia leads; não foi criado lead real de teste.
A fachada oficial sem textos do The View/Londrina foi extraída diretamente do objeto JPEG da página 8 do book (3840x1944), sem reconstrução. public/lancamentos/the-view-fachada.jpg é usada por padrão somente nesse empreendimento. hero.imageSource=cover permite usar novamente a capa cadastrada. Outras LPs mantêm suas capas.
