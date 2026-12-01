import { useState } from "react";
import { Undo2, ChevronDown } from "lucide-react";

import type {
  DocumentData,
  QueryDocumentSnapshot
} from "firebase/firestore";

import type {
  EstornoDespesa
} from "../../../types/despesa";

import {
  listarEstornosDespesa
} from "../../../services/estornosDespesas";

import { formatarMoeda } from "../../../types/licenca";

interface Props {
  despesaId: string;
}

export default function HistoricoEstornosDespesa({
  despesaId
}: Props) {
  const [aberto, setAberto] = useState(false);
  const [carregado, setCarregado] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  const [estornos, setEstornos] =
    useState<EstornoDespesa[]>([]);

  const [cursor, setCursor] = useState<
    QueryDocumentSnapshot<DocumentData> | undefined
  >();

  const [possuiMais, setPossuiMais] = useState(false);

  async function carregar(mais = false) {
    if (carregando) return;

    setCarregando(true);
    setErro("");

    try {
      const resultado = await listarEstornosDespesa(
        despesaId,
        mais ? cursor : undefined
      );

      setEstornos(anteriores => {
        const registros = new Map(
          (mais ? anteriores : []).map(
            item => [item.id, item]
          )
        );

        resultado.estornos.forEach(item => {
          registros.set(item.id, item);
        });

        return Array.from(registros.values());
      });

      setCursor(resultado.cursor);
      setPossuiMais(resultado.possuiMais);
      setCarregado(true);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível consultar os estornos."
      );
    } finally {
      setCarregando(false);
    }
  }

  function alternar() {
    if (aberto) {
      setAberto(false);
      return;
    }

    setAberto(true);

    if (!carregado) {
      void carregar();
    }
  }

  return (
    <div className="despesa-estornos-listagem">
      <button
        type="button"
        className="fornecedor-secundario"
        onClick={alternar}
        disabled={carregando}
      >
        <Undo2 size={17} />
        {aberto
          ? "Ocultar histórico de estornos"
          : "Consultar histórico de estornos"}
      </button>

      {aberto && (
        <>
          <h3>Estornos registrados</h3>

          {carregando && estornos.length === 0 && (
            <p>Consultando estornos...</p>
          )}

          {carregado && estornos.length === 0 && (
            <div className="despesa-aviso">
              Nenhum estorno registrado.
            </div>
          )}

          {estornos.map(item => (
            <article
              key={item.id}
              className="despesa-historico-item despesa-estorno-item"
            >
              <div className="despesa-historico-topo">
                <div>
                  <small>Valor estornado</small>
                  <strong>
                    - {formatarMoeda(item.valorCentavos)}
                  </strong>
                </div>

                <span className="despesa-estorno-status">
                  Estorno registrado
                </span>
              </div>

              <div className="despesa-historico-dados">
                <div>
                  <small>Registrado em</small>
                  <span>
                    {item.criadoEm.toDate().toLocaleString(
                      "pt-BR",
                      { timeZone: "America/Sao_Paulo" }
                    )}
                  </span>
                </div>

                <div>
                  <small>Responsável pelo pagamento</small>
                  <span>
                    {item.responsavelPagamento === "lc"
                      ? "LC Solutions"
                      : "Cliente"}
                  </span>
                </div>
              </div>

              <div className="despesa-historico-observacoes">
                <small>Justificativa</small>
                <p>{item.justificativa}</p>
              </div>

              <div className="despesa-historico-auditoria">
                <small>
                  Identificador do estorno: {item.id}
                </small>
                <small>
                  Pagamento original: {item.pagamentoId}
                </small>
                <small>
                  Registrado por: {item.criadoPor}
                </small>
              </div>
            </article>
          ))}

          {erro && (
            <div className="fornecedor-erro" role="alert">
              {erro}
              <button
                type="button"
                className="fornecedor-secundario"
                disabled={carregando}
                onClick={() => void carregar()}
              >
                Tentar novamente
              </button>
            </div>
          )}

          {possuiMais && (
            <button
              type="button"
              className="fornecedor-secundario"
              disabled={carregando}
              onClick={() => void carregar(true)}
            >
              <ChevronDown size={16} />
              {carregando
                ? "Carregando..."
                : "Carregar mais estornos"}
            </button>
          )}
        </>
      )}
    </div>
  );
}
