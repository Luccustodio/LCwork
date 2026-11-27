import { useState } from "react";
import type { FormEvent } from "react";

import {
  Building2,
  MapPin,
  Clock,
  Navigation,
  Save,
  X
} from "lucide-react";

import {
  novaUnidade,
  diasSemana
} from "../../../types/unidade";

import type {
  DadosUnidade,
  Unidade,
  DiaSemana,
  HorarioUnidade
} from "../../../types/unidade";

import { salvarUnidade } from "../../../services/unidades";

interface Props {
  empresaCodigo: string;
  empresaNome: string;
  unidade?: Unidade;
  fechar: () => void;
  aoSalvar: () => void;
}

export default function UnidadeFormulario({
  empresaCodigo,
  empresaNome,
  unidade,
  fechar,
  aoSalvar
}: Props) {
  const [dados, setDados] = useState<DadosUnidade>(() => {
    if (!unidade) return novaUnidade(empresaCodigo);

    return {
      empresaCodigo: unidade.empresaCodigo,
      codigo: unidade.codigo,
      nome: unidade.nome,
      cnpj: unidade.cnpj,
      shopping: unidade.shopping,
      numeroLoja: unidade.numeroLoja,
      telefone: unidade.telefone,
      ativo: unidade.ativo,
      endereco: { ...unidade.endereco },
      localizacao: { ...unidade.localizacao },
      ponto: { ...unidade.ponto },
      funcionamento: { ...unidade.funcionamento }
    };
  });

  const [aba, setAba] = useState("dados");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  const [latitude, setLatitude] = useState(
    unidade ? String(unidade.localizacao.latitude) : ""
  );

  const [longitude, setLongitude] = useState(
    unidade ? String(unidade.localizacao.longitude) : ""
  );

  const abas = [
    { id: "dados", nome: "Dados gerais", icone: Building2 },
    { id: "localizacao", nome: "Localização", icone: MapPin },
    { id: "ponto", nome: "Registro de ponto", icone: Navigation },
    { id: "horarios", nome: "Funcionamento", icone: Clock }
  ];

  function atualizar<K extends keyof DadosUnidade>(
    campo: K,
    valor: DadosUnidade[K]
  ) {
    setDados((anterior) => ({
      ...anterior,
      [campo]: valor
    }));
  }

  function atualizarHorario(
    dia: DiaSemana,
    alteracao: Partial<HorarioUnidade>
  ) {
    setDados((anterior) => ({
      ...anterior,
      funcionamento: {
        ...anterior.funcionamento,
        [dia]: {
          ...anterior.funcionamento[dia],
          ...alteracao
        }
      }
    }));
  }

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (salvando) return;

    setErro("");

    if (!dados.nome.trim()) {
      setAba("dados");
      setErro("Informe o nome da unidade.");
      return;
    }

    if (!/^[A-Z0-9-]{2,30}$/.test(dados.codigo)) {
      setAba("dados");
      setErro("Informe um código válido.");
      return;
    }

    const lat = Number(latitude.replace(",", "."));
    const lng = Number(longitude.replace(",", "."));

    if (
      !latitude.trim() ||
      !longitude.trim() ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180 ||
      (lat === 0 && lng === 0)
    ) {
      setAba("localizacao");
      setErro("Informe coordenadas GPS válidas.");
      return;
    }

    if (
      !Number.isInteger(dados.ponto.raioMetros) ||
      dados.ponto.raioMetros < 25 ||
      dados.ponto.raioMetros > 5000
    ) {
      setAba("ponto");
      setErro("Informe um raio entre 25 e 5000 metros.");
      return;
    }

    const horarioInvalido = diasSemana.some(({ id }) => {
      const horario = dados.funcionamento[id];

      return horario.aberto && (
        !horario.abertura ||
        !horario.fechamento ||
        horario.abertura === horario.fechamento
      );
    });

    if (horarioInvalido) {
      setAba("horarios");
      setErro("Confira os horários de funcionamento.");
      return;
    }

    setSalvando(true);

    try {
      await salvarUnidade({
        ...dados,
        localizacao: {
          latitude: lat,
          longitude: lng
        }
      }, Boolean(unidade));

      aoSalvar();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar a unidade."
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="empresa-form-overlay">
      <section
        className="empresa-form-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="unidade-form-titulo"
      >
        <header className="empresa-form-header">
          <div>
            <span className="admin-eyebrow">
              {empresaNome}
            </span>

            <h2 id="unidade-form-titulo">
              {unidade ? "Editar unidade" : "Nova unidade"}
            </h2>
          </div>

          <button
            type="button"
            className="admin-icon-button"
            aria-label="Fechar"
            disabled={salvando}
            onClick={fechar}
          >
            <X size={22} />
          </button>
        </header>

        <div className="empresa-form-tabs">
          {abas.map(({ id, nome, icone: Icone }) => (
            <button
              type="button"
              key={id}
              className={aba === id ? "active" : ""}
              onClick={() => setAba(id)}
            >
              <Icone size={17} />
              {nome}
            </button>
          ))}
        </div>

        <form onSubmit={salvar}>
          <div className="empresa-form-body">

            {aba === "dados" && (
              <div className="empresa-form-grid">

                <label className="empresa-full">
                  Empresa contratante
                  <input value={empresaNome} disabled />
                </label>

                <label>
                  Nome da unidade *
                  <input
                    maxLength={150}
                    value={dados.nome}
                    onChange={(e) =>
                      atualizar("nome", e.target.value)
                    }
                  />
                </label>

                <label>
                  Código da unidade *
                  <input
                    value={dados.codigo}
                    disabled={Boolean(unidade)}
                    maxLength={30}
                    placeholder="FLY-001"
                    onChange={(e) =>
                      atualizar(
                        "codigo",
                        e.target.value
                          .toUpperCase()
                          .replace(/[^A-Z0-9-]/g, "")
                      )
                    }
                  />
                </label>

                <label>
                  CNPJ da filial
                  <input
                    value={dados.cnpj}
                    placeholder="00.000.000/0000-00"
                    onChange={(e) =>
                      atualizar("cnpj", e.target.value)
                    }
                  />
                </label>

                <label>
                  Shopping
                  <input
                    value={dados.shopping}
                    onChange={(e) =>
                      atualizar("shopping", e.target.value)
                    }
                  />
                </label>

                <label>
                  Número da loja
                  <input
                    value={dados.numeroLoja}
                    onChange={(e) =>
                      atualizar("numeroLoja", e.target.value)
                    }
                  />
                </label>

                <label>
                  Telefone
                  <input
                    type="tel"
                    value={dados.telefone}
                    onChange={(e) =>
                      atualizar("telefone", e.target.value)
                    }
                  />
                </label>

                <label>
                  Status
                  <select
                    value={dados.ativo ? "ativa" : "inativa"}
                    onChange={(e) =>
                      atualizar("ativo", e.target.value === "ativa")
                    }
                  >
                    <option value="ativa">Ativa</option>
                    <option value="inativa">Inativa</option>
                  </select>
                </label>

              </div>
            )}

            {aba === "localizacao" && (
              <div className="empresa-form-grid">

                {([
                  ["cep", "CEP"],
                  ["logradouro", "Logradouro"],
                  ["numero", "Número"],
                  ["complemento", "Complemento"],
                  ["bairro", "Bairro"],
                  ["cidade", "Cidade"],
                  ["estado", "Estado"]
                ] as const).map(([campo, titulo]) => (
                  <label key={campo}>
                    {titulo}
                    <input
                      value={dados.endereco[campo]}
                      onChange={(e) =>
                        atualizar("endereco", {
                          ...dados.endereco,
                          [campo]: e.target.value
                        })
                      }
                    />
                  </label>
                ))}

                <div className="empresa-info empresa-full">
                  Informe as coordenadas exatas da unidade.
                  Elas serão utilizadas na validação dos registros
                  de ponto.
                </div>

                <label>
                  Latitude *
                  <input
                    inputMode="decimal"
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value)}
                    placeholder="-23.550520"
                  />
                </label>

                <label>
                  Longitude *
                  <input
                    inputMode="decimal"
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value)}
                    placeholder="-46.633308"
                  />
                </label>

                <div className="empresa-full">
                  <a
                    className="unidade-map-link"
                    href="https://www.google.com/maps"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MapPin size={17} />
                    Localizar unidade no Google Maps
                  </a>
                </div>

              </div>
            )}

            {aba === "ponto" && (
              <div className="empresa-form-grid">

                <label>
                  Raio permitido em metros
                  <input
                    type="number"
                    min={25}
                    max={5000}
                    value={dados.ponto.raioMetros}
                    onChange={(e) =>
                      atualizar("ponto", {
                        ...dados.ponto,
                        raioMetros: Number(e.target.value)
                      })
                    }
                  />
                </label>

                <label>
                  Fuso horário
                  <select
                    value={dados.ponto.fusoHorario}
                    onChange={(e) =>
                      atualizar("ponto", {
                        ...dados.ponto,
                        fusoHorario: e.target.value
                      })
                    }
                  >
                    <option value="America/Sao_Paulo">
                      Brasília
                    </option>
                    <option value="America/Manaus">
                      Manaus
                    </option>
                    <option value="America/Rio_Branco">
                      Acre
                    </option>
                    <option value="America/Noronha">
                      Fernando de Noronha
                    </option>
                  </select>
                </label>

                <div className="unidade-raio-preview empresa-full">
                  <svg
                    viewBox="0 0 300 210"
                    role="img"
                    aria-label="Ilustração do raio permitido"
                  >
                    <rect
                      width="300"
                      height="210"
                      rx="12"
                      fill="#dbe5dc"
                    />

                    <path
                      d="M0 45 H300 M0 165 H300 M55 0 V210 M245 0 V210"
                      stroke="#ffffff"
                      strokeWidth="12"
                    />

                    <rect
                      x="100"
                      y="70"
                      width="100"
                      height="70"
                      rx="6"
                      fill="#94a3b8"
                    />

                    <circle
                      cx="150"
                      cy="105"
                      r={Math.min(
                        100,
                        Math.max(15, dados.ponto.raioMetros * 0.35)
                      )}
                      fill="#2563eb"
                      fillOpacity="0.18"
                      stroke="#2563eb"
                      strokeWidth="2"
                      strokeDasharray="5 4"
                    />

                    <circle
                      cx="150"
                      cy="105"
                      r="7"
                      fill="#2563eb"
                    />

                    <text
                      x="150"
                      y="125"
                      textAnchor="middle"
                      fontSize="11"
                      fill="#102438"
                    >
                      Unidade
                    </text>
                  </svg>

                  <strong>{dados.ponto.raioMetros} metros</strong>
                  <small>Representação ilustrativa, sem escala real.</small>
                </div>

                <div className="empresa-info empresa-full">
                  Registros fora do raio permitido ou sem localização
                  serão aceitos e gerarão ocorrências para análise
                  do RH e dos gestores autorizados.
                </div>

              </div>
            )}

            {aba === "horarios" && (
              <div className="unidade-horarios">

                <p>
                  Configure os horários habituais de funcionamento
                  desta unidade.
                </p>

                {diasSemana.map(({ id, nome }) => {
                  const horario = dados.funcionamento[id];

                  return (
                    <div className="unidade-horario" key={id}>
                      <label className="unidade-dia">
                        <input
                          type="checkbox"
                          checked={horario.aberto}
                          onChange={(e) =>
                            atualizarHorario(id, {
                              aberto: e.target.checked
                            })
                          }
                        />
                        {nome}
                      </label>

                      <input
                        type="time"
                        aria-label={"Abertura de " + nome}
                        disabled={!horario.aberto}
                        value={horario.abertura}
                        onChange={(e) =>
                          atualizarHorario(id, {
                            abertura: e.target.value
                          })
                        }
                      />

                      <span>até</span>

                      <input
                        type="time"
                        aria-label={"Fechamento de " + nome}
                        disabled={!horario.aberto}
                        value={horario.fechamento}
                        onChange={(e) =>
                          atualizarHorario(id, {
                            fechamento: e.target.value
                          })
                        }
                      />
                    </div>
                  );
                })}

                <div className="empresa-info">
                  Os horários da unidade não substituem as escalas
                  individuais dos funcionários.
                </div>

              </div>
            )}

            {erro && (
              <div className="empresa-erro" role="alert">
                {erro}
              </div>
            )}

          </div>

          <footer className="empresa-form-footer">
            <button
              type="button"
              className="empresa-secondary-button"
              disabled={salvando}
              onClick={fechar}
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="admin-primary-button"
              disabled={salvando}
            >
              <Save size={18} />
              {salvando ? "Salvando..." : "Salvar unidade"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
