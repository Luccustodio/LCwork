import {
  Headset,
  Inbox,
  Clock,
  MessageSquare,
  CheckCircle,
  Search
} from "lucide-react";

import { useState } from "react";

export default function Suporte() {
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState("todos");
  const [categoria, setCategoria] = useState("todas");

  const indicadores = [
    { titulo: "Novas solicitações", icone: Inbox },
    { titulo: "Em atendimento", icone: Clock },
    { titulo: "Aguardando cliente", icone: MessageSquare },
    { titulo: "Resolvidas", icone: CheckCircle }
  ];

  return (
    <div className="admin-page">
      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">RELACIONAMENTO COM CLIENTES</span>
          <h1>Central de Suporte</h1>
          <p>Gerencie as solicitações das empresas contratantes.</p>
        </div>
      </div>

      <div className="admin-indicators">
        {indicadores.map(({ titulo, icone: Icone }) => (
          <article className="admin-indicator" key={titulo}>
            <div className="admin-indicator-icon">
              <Icone size={22} />
            </div>
            <span>{titulo}</span>
            <strong>—</strong>
            <small>Aguardando integração</small>
          </article>
        ))}
      </div>

      <section className="admin-card">
        <div className="admin-card-heading">
          <h2>Solicitações de suporte</h2>
        </div>

        <div className="admin-filters">
          <div className="admin-search">
            <Search size={18} />
            <input
              aria-label="Buscar chamados"
              placeholder="Buscar protocolo, empresa ou assunto..."
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
            />
          </div>

          <select
            aria-label="Status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="todos">Todos os status</option>
            <option value="novo">Novos</option>
            <option value="analise">Em análise</option>
            <option value="atendimento">Em atendimento</option>
            <option value="aguardando">Aguardando cliente</option>
            <option value="resolvido">Resolvidos</option>
            <option value="encerrado">Encerrados</option>
          </select>

          <select
            aria-label="Categoria"
            value={categoria}
            onChange={(event) => setCategoria(event.target.value)}
          >
            <option value="todas">Todas as categorias</option>
            <option value="suporte">Suporte técnico</option>
            <option value="correcao">Correção de erro</option>
            <option value="mudanca">Solicitação de mudança</option>
            <option value="funcionalidade">Nova funcionalidade</option>
            <option value="configuracao">Configuração</option>
            <option value="financeiro">Financeiro</option>
            <option value="outros">Outros</option>
          </select>
        </div>

        <div className="admin-empty">
          <Headset size={48} />
          <h3>Central de atendimento</h3>
          <p>
            A integração dos chamados com o banco de dados
            ainda será realizada.
          </p>
        </div>
      </section>
    </div>
  );
}
