import {
  Building2,
  MapPin,
  Users,
  KeyRound,
  Headset,
  Clock,
  Plus,
  ArrowRight
} from "lucide-react";

import type { AdminPagina } from "../../../layouts/admin/adminMenu";

interface Props {
  nome: string;
  navegar: (pagina: AdminPagina) => void;
}

export default function Dashboard({ nome, navegar }: Props) {
  const indicadores = [
    { titulo: "Empresas cadastradas", icone: Building2 },
    { titulo: "Unidades ativas", icone: MapPin },
    { titulo: "Funcionários", icone: Users },
    { titulo: "Licenças ativas", icone: KeyRound },
    { titulo: "Novos chamados", icone: Headset },
    { titulo: "Chamados pendentes", icone: Clock }
  ];

  return (
    <div className="admin-page">
      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">PAINEL ADMINISTRATIVO</span>
          <h1>Visão geral</h1>
          <p>Bem-vindo, {nome}.</p>
        </div>

        <button
          className="admin-primary-button"
          onClick={() => navegar("empresas")}
        >
          <Plus size={18} />
          Gerenciar empresas
        </button>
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

      <div className="admin-dashboard-grid">
        <section className="admin-card">
          <div className="admin-card-heading">
            <h2>Empresas cadastradas</h2>
            <button
              className="admin-text-button"
              onClick={() => navegar("empresas")}
            >
              Ver todas <ArrowRight size={16} />
            </button>
          </div>

          <div className="admin-empty">
            <Building2 size={38} />
            <h3>Gerenciamento de empresas</h3>
            <p>O cadastro será integrado na próxima etapa.</p>
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card-heading">
            <h2>Central de Suporte</h2>
            <button
              className="admin-text-button"
              onClick={() => navegar("suporte")}
            >
              Ver chamados <ArrowRight size={16} />
            </button>
          </div>

          <div className="admin-empty">
            <Headset size={38} />
            <h3>Solicitações de atendimento</h3>
            <p>As solicitações das empresas serão exibidas aqui.</p>
          </div>
        </section>
      </div>

      <section className="admin-card">
        <div className="admin-card-heading">
          <h2>Atividades recentes</h2>
        </div>

        <div className="admin-empty">
          <Clock size={32} />
          <p>Histórico de atividades ainda não integrado.</p>
        </div>
      </section>
    </div>
  );
}
