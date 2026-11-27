import {
  LayoutDashboard,
  Building2,
  MapPin,
  KeyRound,
  Wallet,
  Blocks,
  Headset,
  ShieldCheck,
  Bell,
  Activity,
  ClipboardList,
  Settings
} from "lucide-react";

export const adminMenu = [
  {
    id: "dashboard",
    titulo: "Visão geral",
    icone: LayoutDashboard
  },
  {
    id: "empresas",
    titulo: "Empresas",
    icone: Building2
  },
  {
    id: "unidades",
    titulo: "Unidades",
    icone: MapPin
  },
  {
    id: "licencas",
    titulo: "Licenças",
    icone: KeyRound
  },
  {
    id: "financeiro",
    titulo: "Financeiro",
    icone: Wallet
  },
  {
    id: "modulos",
    titulo: "Módulos",
    icone: Blocks
  },
  {
    id: "suporte",
    titulo: "Central de Suporte",
    icone: Headset
  },
  {
    id: "notificacoes",
    titulo: "Notificações",
    icone: Bell
  },
  {
    id: "administradores",
    titulo: "Administradores",
    icone: ShieldCheck
  },
  {
    id: "monitoramento",
    titulo: "Monitoramento",
    icone: Activity
  },
  {
    id: "auditoria",
    titulo: "Auditoria",
    icone: ClipboardList
  },
  {
    id: "configuracoes",
    titulo: "Configurações",
    icone: Settings
  }
] as const;

export type AdminPagina = typeof adminMenu[number]["id"];
