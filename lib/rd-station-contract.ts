// Values verified in docs/rd-station-contrato-premium.md. Shared with form controls.
export const ownerPropertyTypes = ["Casa", "Apartamento", "Terreno", "Barracão", "Sala", "Loja", "Sítio", "Chácara", "Fazenda"] as const;
type Field = { readonly options?: readonly string[] };
export const rdFields: Record<string, Field> = {
  cf_codigo_do_imovel_de_interesse: {}, cf_titulo_do_imovel_de_interesse: {},
  cf_mensagem_do_interessado: {}, cf_captador_do_imovel: {},
  cf_empreendimento_de_interesse: {}, cf_condominio_de_interesse: {}, cf_url_imovel: {},
  cf_que_tipo_de_imovel_voce_procura: {}, cf_cidade_de_interesse: {}, cf_bairros_de_interesse: {},
  cf_regiao_de_preferencia: { options: ["Zona Norte", "Zona Sul", "Zona Leste", "Zona Oeste"] },
  cf_faixa_de_valor_de_interesse: { options: ["Até R$ 300 mil", "R$ 300 mil a R$ 500 mil", "R$ 500 mil a R$ 800 mil", "R$ 800 mil a R$ 1 milhão", "R$ 1 milhão a R$ 1,5 milhão", "R$ 1,5 milhão a R$ 2 milhões", "R$ 2 milhões a R$ 3 milhões", "Acima de R$ 3 milhões", "Ainda estou avaliando"] },
  cf_objetivo_do_investimento: { options: ["Renda", "Valorização", "Renda e valorização", "Revenda", "Ainda estou avaliando"] },
  cf_prazo_para_investimento: { options: ["Imediatamente", "Até 3 meses", "3 a 6 meses", "6 a 12 meses", "Mais de 12 meses", "Ainda não defini"] },
  cf_cadim_vender_locar: { options: ["Venda", "Locação"] },
  cf_cadim_tipo_imov: { options: ownerPropertyTypes }, cf_cadim_cidade_prop: {}, cf_cadim_bairro_prop: {},
  cf_faixa_de_aluguel_de_interesse: { options: ["Até R$ 1.500", "R$ 1.501 a R$ 2.500", "R$ 2.501 a R$ 4.000", "R$ 4.001 a R$ 6.000", "R$ 6.001 a R$ 10.000", "Acima de R$ 10.000", "Ainda estou avaliando"] },
  cf_faixa_de_valor_que_deseja_pagar_de_aluguel: { options: ["Até R$1.200", "R$1.200 a R$2500", "R$2500 a R$3500", "R$3500 a R$5000", "Acima de R$5000"] },
  cf_investimento: { options: ["Compra até R$250.000", "Compra de R$250.001 à R$500.000", "Compra de R$500.001 à R$750.000", "Compra de R$750.001 à R$1.000.000", "Compra de R$1.000.001 à R$2.000.000", "Compra de R$2.000.001 à R$4.000.000", "Compra mais de R$4.000.001"] },
  cf_quando_pretende_comprar: { options: ["Imediatamente", "Nos próximos 3 meses", "Nos próximos 6 a 12 meses", "Ainda estou pesquisando"] },
  cf_urgencia: { options: ["O quanto antes!", "Próximo 3 meses", "Só pesquisando, por enquanto"] },
};
