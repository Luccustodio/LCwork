export type CategoriaComponente =
  | "servico"
  | "bancoDados"
  | "hospedagem"
  | "dominio"
  | "armazenamento"
  | "api"
  | "outros";

export type ResponsavelPagamento = "lc" | "cliente";

export type TipoDesconto = "fixo" | "percentual";

export interface ComponenteFinanceiro {
  id: string;
  descricao: string;
  categoria: CategoriaComponente;
  fornecedor: string;
  valorCobradoCentavos: number;
  custoEstimadoCentavos: number;
  responsavelPagamento: ResponsavelPagamento;
}

export interface DescontoFinanceiro {
  id: string;
  descricao: string;
  justificativa: string;
  tipo: TipoDesconto;
  valor: number;
  inicioVigencia: string;
  fimVigencia: string;
  ativo: boolean;
}

export interface ComposicaoFinanceira {
  versao: 1;
  componentes: ComponenteFinanceiro[];
  descontos: DescontoFinanceiro[];
}

export const categoriasComponentes: Record<CategoriaComponente, string> = {
  servico: "Licença e prestação de serviço",
  bancoDados: "Banco de dados",
  hospedagem: "Hospedagem",
  dominio: "Domínio",
  armazenamento: "Armazenamento",
  api: "API e integração",
  outros: "Outros serviços"
};

export const responsaveisPagamento: Record<ResponsavelPagamento, string> = {
  lc: "LC Solutions",
  cliente: "Cliente diretamente ao fornecedor"
};

export function novoComponente(): ComponenteFinanceiro {
  return {
    id: crypto.randomUUID(),
    descricao: "",
    categoria: "outros",
    fornecedor: "",
    valorCobradoCentavos: 0,
    custoEstimadoCentavos: 0,
    responsavelPagamento: "lc"
  };
}

export function novoDesconto(): DescontoFinanceiro {
  return {
    id: crypto.randomUUID(),
    descricao: "",
    justificativa: "",
    tipo: "fixo",
    valor: 0,
    inicioVigencia: "",
    fimVigencia: "",
    ativo: true
  };
}

export function composicaoLegada(
  mensalidadeCentavos: number,
  descontoCentavos: number
): ComposicaoFinanceira {
  return {
    versao: 1,
    componentes: [
      {
        id: "servico-original",
        descricao: "Mensalidade contratual original",
        categoria: "servico",
        fornecedor: "",
        valorCobradoCentavos: mensalidadeCentavos,
        custoEstimadoCentavos: 0,
        responsavelPagamento: "lc"
      }
    ],
    descontos: descontoCentavos > 0
      ? [
          {
            id: "desconto-original",
            descricao: "Desconto contratual original",
            justificativa: "Importado do contrato anterior.",
            tipo: "fixo",
            valor: descontoCentavos,
            inicioVigencia: "",
            fimVigencia: "",
            ativo: true
          }
        ]
      : []
  };
}

export function calcularComposicao(
  composicao: ComposicaoFinanceira,
  data: string
) {
  const componentesLC = composicao.componentes.filter(
    item => item.responsavelPagamento === "lc"
  );

  const componentesCliente = composicao.componentes.filter(
    item => item.responsavelPagamento === "cliente"
  );

  const valorBrutoCentavos = composicao.componentes.reduce(
    (total, item) => total + item.valorCobradoCentavos, 0
  );

  const valorDiretoCentavos = componentesCliente.reduce(
    (total, item) => total + item.valorCobradoCentavos, 0
  );

  const valorCobradoCentavos = componentesLC.reduce(
    (total, item) => total + item.valorCobradoCentavos, 0
  );

  const custoEstimadoCentavos = componentesLC.reduce(
    (total, item) => total + item.custoEstimadoCentavos, 0
  );

  const descontosAplicados = composicao.descontos
    .filter(item =>
      item.ativo &&
      (!item.inicioVigencia || item.inicioVigencia <= data) &&
      (!item.fimVigencia || item.fimVigencia >= data)
    )
    .map(item => ({
      ...item,
      valorCalculadoCentavos: item.tipo === "fixo"
        ? item.valor
        : Math.round(valorCobradoCentavos * item.valor / 10000)
    }));

  const descontoCentavos = descontosAplicados.reduce(
    (total, item) => total + item.valorCalculadoCentavos, 0
  );

  const mensalidadeLiquidaCentavos =
    valorCobradoCentavos - descontoCentavos;

  const resultadoEstimadoCentavos =
    mensalidadeLiquidaCentavos - custoEstimadoCentavos;

  const margemPercentual = mensalidadeLiquidaCentavos > 0
    ? resultadoEstimadoCentavos / mensalidadeLiquidaCentavos * 100
    : null;

  return {
    valorBrutoCentavos,
    valorDiretoCentavos,
    valorCobradoCentavos,
    custoEstimadoCentavos,
    descontoCentavos,
    mensalidadeLiquidaCentavos,
    resultadoEstimadoCentavos,
    margemPercentual,
    descontosAplicados,
    valido: descontoCentavos <= valorCobradoCentavos
  };
}

export function validarComposicao(
  composicao: ComposicaoFinanceira,
  data: string
) {
  const valorValido = (valor: number) =>
    Number.isSafeInteger(valor) &&
    valor >= 0 &&
    valor <= 99999999999;

  const dataValida = (valor: string) => {
    if (!valor) return true;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;

    const data = new Date(valor + "T00:00:00Z");

    return !Number.isNaN(data.getTime()) &&
      data.toISOString().slice(0, 10) === valor;
  };

  if (
    composicao.versao !== 1 ||
    !Array.isArray(composicao.componentes) ||
    !Array.isArray(composicao.descontos)
  ) {
    throw new Error("Composição financeira inválida.");
  }

  if (
    composicao.componentes.length > 100 ||
    composicao.descontos.length > 100
  ) {
    throw new Error("Limite de 100 componentes e 100 descontos.");
  }

  const ids = new Set<string>();

  for (const item of composicao.componentes) {
    if (!item.id || ids.has(item.id)) {
      throw new Error("Identificador de componente inválido.");
    }

    ids.add(item.id);

    if (!item.descricao.trim() || item.descricao.length > 150) {
      throw new Error("Informe a descrição de todos os componentes.");
    }

    if (
      !Object.hasOwn(categoriasComponentes, item.categoria) ||
      !Object.hasOwn(responsaveisPagamento, item.responsavelPagamento)
    ) {
      throw new Error("Categoria ou responsável inválido.");
    }

    if (item.fornecedor.length > 150) {
      throw new Error("Nome do fornecedor muito longo.");
    }

    if (
      !valorValido(item.valorCobradoCentavos) ||
      !valorValido(item.custoEstimadoCentavos)
    ) {
      throw new Error("Informe valores válidos nos componentes.");
    }
  }

  ids.clear();

  for (const item of composicao.descontos) {
    if (!item.id || ids.has(item.id)) {
      throw new Error("Identificador de desconto inválido.");
    }

    ids.add(item.id);

    if (!item.descricao.trim() || item.descricao.length > 150) {
      throw new Error("Informe a descrição de todos os descontos.");
    }

    if (
      item.justificativa.length > 2000
    ) {
      throw new Error("A justificativa do desconto deve ter ate 2000 caracteres.");
    }

    if (
      !["fixo", "percentual"].includes(item.tipo) ||
      !valorValido(item.valor) ||
      typeof item.ativo !== "boolean"
    ) {
      throw new Error("Desconto inválido.");
    }

    if (item.tipo === "percentual" && item.valor > 10000) {
      throw new Error("O percentual não pode superar 100%.");
    }

    if (
      !dataValida(item.inicioVigencia) ||
      !dataValida(item.fimVigencia) ||
      (
        item.inicioVigencia &&
        item.fimVigencia &&
        item.fimVigencia < item.inicioVigencia
      )
    ) {
      throw new Error("Vigência de desconto inválida.");
    }
  }

  const resumo = calcularComposicao(composicao, data);

  if (
    !valorValido(resumo.valorBrutoCentavos) ||
    !valorValido(resumo.custoEstimadoCentavos) ||
    !valorValido(resumo.descontoCentavos) ||
    !resumo.valido
  ) {
    throw new Error("Os totais da composição financeira são inválidos.");
  }

  return resumo;
}
