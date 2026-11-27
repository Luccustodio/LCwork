import AdminLayout from "./layouts/admin/AdminLayout";
import { useEffect, useState } from "react";
import {
  Clock3, Users, ChartNoAxesCombined,
  Mail, LockKeyhole, Eye, EyeOff,
  Moon, Sun, ArrowRight,
  LoaderCircle
} from "lucide-react";

import { onAuthStateChanged } from "firebase/auth";
import { centralAuth } from "./config/firebase";

import {
  entrar,
  sair,
  recuperarSenha,
  verificarAdministrador,
  mensagemDeErro
} from "./services/auth";

import "./App.css";

function App() {
  const [dark, setDark] = useState(() => {
    const tema = localStorage.getItem("lcwork-tema");
    return tema
      ? tema === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [manterConectado, setManterConectado] = useState(false);
  const [message, setMessage] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [verificando, setVerificando] = useState(true);
  const [autorizado, setAutorizado] = useState(false);
  const [nome, setNome] = useState("");

  useEffect(() => {
    localStorage.setItem("lcwork-tema", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    let ativo = true;
    let versao = 0;

    const cancelar = onAuthStateChanged(centralAuth, async (usuario) => {
      const atual = ++versao;

      setAutorizado(false);
      setVerificando(true);

      try {
        if (usuario) {
          const dados = await verificarAdministrador(usuario.uid);

          if (
            ativo &&
            atual === versao &&
            centralAuth.currentUser?.uid === usuario.uid
          ) {
            setNome(String(dados.nome || "Administrador"));
            setAutorizado(true);
          }
        }
      } catch (erro) {
        if (ativo && atual === versao) {
          setMessage(mensagemDeErro(erro));
          await sair();
        }
      } finally {
        if (ativo && atual === versao) {
          setVerificando(false);
        }
      }
    });

    return () => {
      ativo = false;
      cancelar();
    };
  }, []);

  async function realizarLogin() {
    setMessage("");
    setCarregando(true);

    try {
      await entrar(email, senha, manterConectado);
      setSenha("");
    } catch (erro) {
      setMessage(mensagemDeErro(erro));
    } finally {
      setCarregando(false);
    }
  }

  async function solicitarRecuperacao() {
    setMessage("");

    if (!email.trim()) {
      setMessage("Informe seu e-mail para recuperar a senha.");
      return;
    }

    setCarregando(true);

    try {
      await recuperarSenha(email);
      setMessage(
        "Se houver uma conta vinculada a este e-mail, você receberá as instruções de recuperação."
      );
    } catch (erro) {
      if (
        typeof erro === "object" &&
        erro !== null &&
        "code" in erro &&
        erro.code === "auth/user-not-found"
      ) {
        setMessage(
          "Se houver uma conta vinculada a este e-mail, você receberá as instruções de recuperação."
        );
      } else {
        setMessage(mensagemDeErro(erro));
      }
    } finally {
      setCarregando(false);
    }
  }

  if (verificando) {
    return (
      <main className={`session-screen ${dark ? "dark" : ""}`}>
        <LoaderCircle className="spinner" size={32} />
        <p>Verificando sessão...</p>
      </main>
    );
  }

  if (autorizado) {
    return (
      <AdminLayout
        nome={nome}
        dark={dark}
        alternarTema={() => setDark((anterior) => !anterior)}
        sair={sair}
      />
    );
  }

  return (
    <main className={`login-page ${dark ? "dark" : ""}`}>
      <section className="brand-panel">
        <div className="brand">
          <div className="brand-symbol">LC</div>
          <span>LCwork</span>
        </div>

        <div className="brand-content">
          <span className="brand-tag">GESTÃO INTELIGENTE</span>

          <h1>Pessoas, tempo<br />e resultados.</h1>

          <p>
            Uma nova experiência em gestão de pessoas,
            jornadas e desempenho.
          </p>

          <div className="brand-features">
            <div><Users /> Gestão de pessoas</div>
            <div><Clock3 /> Controle de jornadas</div>
            <div><ChartNoAxesCombined /> Gestão de desempenho</div>
          </div>
        </div>

        <footer>Uma solução LC Solutions</footer>
      </section>

      <section className="login-panel">
        <button
          className="theme-button"
          type="button"
          aria-label="Alternar tema"
          onClick={() => setDark(!dark)}
        >
          {dark ? <Sun size={21} /> : <Moon size={21} />}
        </button>

        <div className="login-content">
          <div className="mobile-brand">LCwork</div>

          <span className="login-tag">PORTAL ADMINISTRATIVO</span>

          <h2>Bem-vindo!</h2>
          <p className="subtitle">
            Acesse sua conta para continuar.
          </p>

          <form onSubmit={(event) => {
            event.preventDefault();
            void realizarLogin();
          }}>
            <label htmlFor="email">E-mail</label>

            <div className="input-wrapper">
              <Mail size={19} />
              <input
                id="email"
                type="email"
                placeholder="Digite seu e-mail"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={carregando}
                required
              />
            </div>

            <label htmlFor="password">Senha</label>

            <div className="input-wrapper">
              <LockKeyhole size={19} />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Digite sua senha"
                autoComplete="current-password"
                value={senha}
                onChange={(event) => setSenha(event.target.value)}
                disabled={carregando}
                required
              />
              <button
                type="button"
                className="password-button"
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>

            <div className="form-options">
              <label className="remember">
                <input
                  type="checkbox"
                  checked={manterConectado}
                  onChange={(event) =>
                    setManterConectado(event.target.checked)
                  }
                  disabled={carregando}
                />
                Manter-me conectado
              </label>

              <button
                type="button"
                className="forgot-password"
                disabled={carregando}
                onClick={solicitarRecuperacao}
              >
                Esqueci a senha
              </button>
            </div>

            <button
              className="login-button"
              type="submit"
              disabled={carregando}
            >
              {carregando ? (
                <>
                  <LoaderCircle className="spinner" size={19} />
                  Aguarde...
                </>
              ) : (
                <>Entrar <ArrowRight size={19} /></>
              )}
            </button>

            {message && (
              <p className="form-message" role="status">{message}</p>
            )}
          </form>

          <div className="restricted-access">
            <LockKeyhole size={14} />
            Ambiente de acesso restrito
          </div>
        </div>

        <footer className="login-footer">
          © 2026 LC Solutions. Todos os direitos reservados.
        </footer>
      </section>
    </main>
  );
}

export default App;
