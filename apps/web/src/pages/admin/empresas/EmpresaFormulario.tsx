import { useState } from "react";
import type { FormEvent } from "react";

import {
  Building2,
  UserRound,
  Palette,
  Blocks,
  Database,
  Save,
  X
} from "lucide-react";

import {
  novaEmpresa,
  modulosDisponiveis
} from "../../../types/empresa";

import type {
  DadosEmpresa,
  Empresa,
  StatusEmpresa
} from "../../../types/empresa";

import { salvarEmpresa } from "../../../services/empresas";

interface Props {
  empresa?: Empresa;
  fechar: () => void;
  aoSalvar: () => void;
}

export default function EmpresaFormulario({
  empresa,
  fechar,
  aoSalvar
}: Props) {
  const [dados, setDados] = useState<DadosEmpresa>(() => {
    if (!empresa) return novaEmpresa();

    return {
      codigo: empresa.codigo,
      nomeFantasia: empresa.nomeFantasia,
      razaoSocial: empresa.razaoSocial,
      cnpj: empresa.cnpj,
      endereco: empresa.endereco,
      responsavel: empresa.responsavel,
      email: empresa.email,
      telefone: empresa.telefone,
      status: empresa.status,
      identidade: { ...empresa.identidade },
      modulos: [...empresa.modulos],
      firebase: { ...empresa.firebase }
    };
  });

  const [aba, setAba] = useState("dados");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  const abas = [
    { id: "dados", nome: "Dados gerais", icone: Building2 },
    { id: "contato", nome: "Responsável", icone: UserRound },
    { id: "identidade", nome: "Identidade visual", icone: Palette },
    { id: "modulos", nome: "Módulos", icone: Blocks },
    { id: "firebase", nome: "Firebase", icone: Database }
  ];

  function atualizar<K extends keyof DadosEmpresa>(
    campo: K,
    valor: DadosEmpresa[K]
  ) {
    setDados((anterior) => ({
      ...anterior,
      [campo]: valor
    }));
  }

  function alternarModulo(id: string) {
    setDados((anterior) => ({
      ...anterior,
      modulos: anterior.modulos.includes(id)
        ? anterior.modulos.filter((item) => item !== id)
        : [...anterior.modulos, id]
    }));
  }

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (salvando) return;

    setErro("");

    if (!dados.nomeFantasia.trim()) {
      setAba("dados");
      setErro("Informe o nome fantasia.");
      return;
    }

    if (!/^[A-Z0-9-]{3,30}$/.test(dados.codigo)) {
      setAba("dados");
      setErro("Informe um código válido para a empresa.");
      return;
    }

    if (
      dados.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email)
    ) {
      setAba("contato");
      setErro("Informe um e-mail válido.");
      return;
    }

    setSalvando(true);

    try {
      await salvarEmpresa(dados, Boolean(empresa));
      aoSalvar();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar a empresa."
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
        aria-labelledby="empresa-form-titulo"
      >
        <header className="empresa-form-header">
          <div>
            <span className="admin-eyebrow">
              GERENCIAMENTO DE EMPRESAS
            </span>
            <h2 id="empresa-form-titulo">
              {empresa ? "Editar empresa" : "Nova empresa"}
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

                <label>
                  Nome fantasia *
                  <input
                    value={dados.nomeFantasia}
                    maxLength={150}
                    onChange={(e) =>
                      atualizar("nomeFantasia", e.target.value)
                    }
                  />
                </label>

                <label>
                  Razão social
                  <input
                    value={dados.razaoSocial}
                    onChange={(e) =>
                      atualizar("razaoSocial", e.target.value)
                    }
                  />
                </label>

                <label>
                  CNPJ
                  <input
                    value={dados.cnpj}
                    placeholder="00.000.000/0000-00"
                    onChange={(e) =>
                      atualizar("cnpj", e.target.value)
                    }
                  />
                </label>

                <label>
                  Código exclusivo *
                  <input
                    value={dados.codigo}
                    disabled={Boolean(empresa)}
                    maxLength={30}
                    placeholder="EXEMPLO"
                    onChange={(e) =>
                      atualizar(
                        "codigo",
                        e.target.value
                          .toUpperCase()
                          .replace(/[^A-Z0-9-]/g, "")
                      )
                    }
                  />
                  <small>
                    Identificador permanente da empresa.
                  </small>
                </label>

                <label className="empresa-full">
                  Endereço da sede
                  <input
                    value={dados.endereco}
                    onChange={(e) =>
                      atualizar("endereco", e.target.value)
                    }
                  />
                </label>

                <label>
                  Status
                  <select
                    value={dados.status}
                    onChange={(e) =>
                      atualizar(
                        "status",
                        e.target.value as StatusEmpresa
                      )
                    }
                  >
                    <option value="configuracao">
                      Em configuração
                    </option>
                    <option value="demonstracao">
                      Em demonstração
                    </option>
                    <option value="inativa">
                      Inativa
                    </option>
                  </select>
                </label>

                <div className="empresa-info">
                  A ativação definitiva será realizada após
                  a validação da infraestrutura.
                </div>

              </div>
            )}

            {aba === "contato" && (
              <div className="empresa-form-grid">

                <label className="empresa-full">
                  Nome do responsável
                  <input
                    value={dados.responsavel}
                    onChange={(e) =>
                      atualizar("responsavel", e.target.value)
                    }
                  />
                </label>

                <label>
                  E-mail comercial
                  <input
                    type="email"
                    value={dados.email}
                    onChange={(e) =>
                      atualizar("email", e.target.value)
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

              </div>
            )}

            {aba === "identidade" && (
              <div className="empresa-form-grid">

                <div className="empresa-info empresa-full">
                  O envio do logotipo será integrado posteriormente.
                </div>

                <label>
                  Cor principal
                  <input
                    type="color"
                    value={dados.identidade.corPrincipal}
                    onChange={(e) =>
                      atualizar("identidade", {
                        ...dados.identidade,
                        corPrincipal: e.target.value
                      })
                    }
                  />
                </label>

                <label>
                  Cor secundária
                  <input
                    type="color"
                    value={dados.identidade.corSecundaria}
                    onChange={(e) =>
                      atualizar("identidade", {
                        ...dados.identidade,
                        corSecundaria: e.target.value
                      })
                    }
                  />
                </label>

                <div
                  className="empresa-brand-preview empresa-full"
                  style={{
                    background: dados.identidade.corPrincipal
                  }}
                >
                  <h2>
                    {dados.nomeFantasia || "Nome da empresa"}
                  </h2>
                  <p>Portal administrativo</p>
                  <div
                    style={{
                      background: dados.identidade.corSecundaria
                    }}
                  >
                    Powered by LCwork
                  </div>
                </div>

              </div>
            )}

            {aba === "modulos" && (
              <div className="empresa-modulos">

                <p>
                  Selecione os módulos previstos para a empresa.
                </p>

                {modulosDisponiveis.map((modulo) => (
                  <label
                    className="empresa-modulo"
                    key={modulo.id}
                  >
                    <input
                      type="checkbox"
                      checked={dados.modulos.includes(modulo.id)}
                      onChange={() => alternarModulo(modulo.id)}
                    />
                    <span>{modulo.nome}</span>
                  </label>
                ))}

              </div>
            )}

            {aba === "firebase" && (
              <div className="empresa-form-grid">

                <label className="empresa-full">
                  ID do projeto Firebase
                  <input
                    value={dados.firebase.projectId}
                    placeholder="projeto-exclusivo-do-cliente"
                    onChange={(e) =>
                      atualizar("firebase", {
                        ...dados.firebase,
                        projectId: e.target.value
                      })
                    }
                  />
                </label>

                <label>
                  Ambiente
                  <select
                    value={dados.firebase.ambiente}
                    onChange={(e) =>
                      atualizar("firebase", {
                        ...dados.firebase,
                        ambiente: e.target.value as
                          "dev" | "hml" | "prod"
                      })
                    }
                  >
                    <option value="dev">Desenvolvimento</option>
                    <option value="hml">Homologação</option>
                    <option value="prod">Produção</option>
                  </select>
                </label>

                <div className="empresa-info empresa-full">
                  O cadastro do projeto não estabelece uma conexão
                  automática. A integração será validada posteriormente.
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
              {salvando ? "Salvando..." : "Salvar empresa"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
