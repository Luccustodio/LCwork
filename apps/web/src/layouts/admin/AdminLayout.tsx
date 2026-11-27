import FinanceiroGeral from "../../pages/admin/financeiro/FinanceiroGeral";
import Licencas from "../../pages/admin/licencas/Licencas";
import Unidades from "../../pages/admin/unidades/Unidades";
import Empresas from "../../pages/admin/empresas/Empresas";
import { useState } from "react";

import {
  PanelLeft,
  Moon,
  Sun,
  Bell,
  LogOut,
  CircleUser,
  Construction,
  X
} from "lucide-react";

import { adminMenu } from "./adminMenu";
import type { AdminPagina } from "./adminMenu";

import Dashboard from "../../pages/admin/dashboard/Dashboard";
import Suporte from "../../pages/admin/suporte/Suporte";

import "./AdminLayout.css";

interface Props {
  nome: string;
  dark: boolean;
  alternarTema: () => void;
  sair: () => Promise<void>;
}

export default function AdminLayout({
  nome,
  dark,
  alternarTema,
  sair
}: Props) {
  const [pagina, setPagina] = useState<AdminPagina>("dashboard");
  const [recolhido, setRecolhido] = useState(false);
  const [mobileAberto, setMobileAberto] = useState(false);
  const [erro, setErro] = useState("");

  function navegar(destino: AdminPagina) {
    setPagina(destino);
    setMobileAberto(false);
  }

  const titulo = adminMenu.find(
    (item) => item.id === pagina
  )?.titulo;

  async function encerrarSessao() {
    try {
      await sair();
    } catch {
      setErro("Não foi possível encerrar a sessão.");
    }
  }

  return (
    <div className={[
      "admin-layout",
      dark ? "admin-dark" : "",
      recolhido ? "admin-collapsed" : "",
      mobileAberto ? "admin-mobile-open" : ""
    ].join(" ")}>

      {mobileAberto && (
        <button
          className="admin-overlay"
          aria-label="Fechar menu"
          onClick={() => setMobileAberto(false)}
        />
      )}

      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-symbol">LC</div>
          <div className="admin-brand-text">
            <strong>LCwork</strong>
            <small>LC Solutions</small>
          </div>

          <button
            className="admin-mobile-close"
            aria-label="Fechar menu"
            onClick={() => setMobileAberto(false)}
          >
            <X size={20} />
          </button>
        </div>

        <span className="admin-menu-label">ADMINISTRAÇÃO</span>

        <nav className="admin-navigation">
          {adminMenu.map(({ id, titulo, icone: Icone }) => (
            <button
              key={id}
              title={titulo}
              aria-current={pagina === id ? "page" : undefined}
              className={
                pagina === id
                  ? "admin-nav-item active"
                  : "admin-nav-item"
              }
              onClick={() => navegar(id)}
            >
              <Icone size={20} />
              <span>{titulo}</span>
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <button
            className="admin-nav-item"
            title="Sair"
            onClick={encerrarSessao}
          >
            <LogOut size={20} />
            <span>Sair</span>
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-header">
          <div className="admin-header-left">
            <button
              className="admin-icon-button"
              aria-label="Alternar menu"
              onClick={() => {
                if (window.innerWidth <= 800) {
                  setMobileAberto(!mobileAberto);
                } else {
                  setRecolhido(!recolhido);
                }
              }}
            >
              <PanelLeft size={22} />
            </button>
            <span>{titulo}</span>
          </div>

          <div className="admin-header-actions">
            <button
              className="admin-icon-button"
              aria-label="Alternar tema"
              onClick={alternarTema}
            >
              {dark ? <Sun size={21} /> : <Moon size={21} />}
            </button>

            <button
              className="admin-icon-button"
              aria-label="Notificações"
              onClick={() => navegar("notificacoes")}
            >
              <Bell size={21} />
            </button>

            <div className="admin-user">
              <CircleUser size={32} />
              <div>
                <strong>{nome}</strong>
                <small>Superadministrador</small>
              </div>
            </div>
          </div>
        </header>

        <main className="admin-content">
          {erro && <p role="alert">{erro}</p>}

          {pagina === "dashboard" ? (
            <Dashboard nome={nome} navegar={navegar} />
          ) : pagina === "empresas" ? (
            <Empresas />
          ) : pagina === "unidades" ? (
            <Unidades />
          ) : pagina === "licencas" ? (
            <Licencas />
          ) : pagina === "financeiro" ? (
            <FinanceiroGeral />
          ) : pagina === "suporte" ? (
            <Suporte />
          ) : (
            <div className="admin-page">
              <div className="admin-page-heading">
                <div>
                  <span className="admin-eyebrow">
                    PAINEL ADMINISTRATIVO
                  </span>
                  <h1>{titulo}</h1>
                </div>
              </div>

              <section className="admin-card admin-empty">
                <Construction size={42} />
                <h3>Módulo em desenvolvimento</h3>
                <p>Esta funcionalidade será implementada em breve.</p>
              </section>
            </div>
          )}
        </main>

        <footer className="admin-footer">
          LCwork · Uma solução LC Solutions
        </footer>
      </div>
    </div>
  );
}
