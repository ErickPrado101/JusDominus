// API Type definitions for JuriPlus

// User and Authentication Types
export interface User {
  id: number;
  email: string;
  name: string;
  role: string;
  escritorio?: {
    nome: string;
    telefone: string;
    endereco: string;
    cnpj: string;
  };
  advogado?: {
    oab: string;
    telefone: string;
    endereco: string;
    especialidades: string;
    bio: string;
    escritorio_id: number;
  };
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  role?: string;
  oab?: string;
  telefone?: string;
  endereco?: string;
  especialidades?: string;
}

// Lead and CRM Types
export interface Lead {
  id: string;
  nome: string;
  telefone: string;
  email?: string;
  assunto: string;
  plataforma: "whatsapp" | "instagram" | "site" | "telefone" | "presencial";
  dataEntrada: string;
  status: "novo" | "contato" | "agendado" | "concluido" | "cancelado";
  observacoes?: string;
  descricao?: string;
  valor_estimado?: number;
  origem?: string;
  tags?: string[];
}

export interface LeadCreateData {
  nome: string;
  telefone: string;
  email?: string;
  assunto: string;
  plataforma: Lead['plataforma'];
  descricao?: string;
  observacoes?: string;
  valor_estimado?: number;
  origem?: string;
  tags?: string[];
}

// Client Types
export interface Cliente {
  id: string;
  nome: string;
  email?: string;
  telefone?: string;
  cpf?: string;
  cnpj?: string;
  tipo_pessoa: "fisica" | "juridica";
  endereco?: {
    cep?: string;
    logradouro?: string;
    numero?: string;
    complemento?: string;
    bairro?: string;
    cidade?: string;
    estado?: string;
  };
  data_nascimento?: string;
  profissao?: string;
  estado_civil?: string;
  observacoes?: string;
  data_cadastro: string;
  ativo: boolean;
}

export interface ClienteCreateData {
  nome: string;
  email?: string;
  telefone?: string;
  cpf?: string;
  cnpj?: string;
  tipo_pessoa: "fisica" | "juridica";
  endereco?: Cliente['endereco'];
  data_nascimento?: string;
  profissao?: string;
  estado_civil?: string;
  observacoes?: string;
}

// Atendimento Types
export interface Atendimento {
  id: string;
  cliente_id: string;
  cliente?: Cliente;
  advogado_id?: string;
  advogado?: User;
  titulo: string;
  descricao: string;
  tipo: "consulta" | "audiencia" | "reuniao" | "ligacao" | "outro";
  status: "agendado" | "em_andamento" | "concluido" | "cancelado";
  data_inicio: string;
  data_fim?: string;
  local?: string;
  link_virtual?: string;
  observacoes?: string;
  data_criacao: string;
  data_atualizacao: string;
}

export interface AtendimentoCreateData {
  cliente_id: string;
  advogado_id?: string;
  titulo: string;
  descricao: string;
  tipo: Atendimento['tipo'];
  data_inicio: string;
  data_fim?: string;
  local?: string;
  link_virtual?: string;
  observacoes?: string;
}

// Agenda Types
export interface Agendamento {
  id: string;
  cliente: string;
  cliente_id?: string;
  telefone: string;
  assunto: string;
  data: string;
  horario: string;
  plataforma: "presencial" | "online" | "telefone";
  status: "pendente" | "confirmado" | "realizada" | "cancelada";
  link_reuniao?: string;
  observacoes?: string;
  advogado_id?: string;
  duracao?: number; // em minutos
}

export interface AgendamentoCreateData {
  cliente: string;
  cliente_id?: string;
  telefone: string;
  assunto: string;
  data: string;
  horario: string;
  plataforma: Agendamento['plataforma'];
  link_reuniao?: string;
  observacoes?: string;
  advogado_id?: string;
  duracao?: number;
}

// Configuration Types
export interface Configuracoes {
  idioma: string;
  fusoHorario: string;
  notificacoesEmail: boolean;
  notificacoesPush: boolean;
  notificacoesWhatsApp: boolean;
  integracaoChatwoot: boolean;
  integracaoWhatsApp: boolean;
  integracaoCalendario: boolean;
  backupAutomatico: boolean;
  retencaoDados: string;
  tema?: "light" | "dark" | "auto";
  logoUrl?: string;
  corPrimaria?: string;
}

export interface NotificacoesConfig {
  email: boolean;
  push: boolean;
  whatsapp: boolean;
  lembretes_agendamento: boolean;
  novos_leads: boolean;
  atualizacoes_sistema: boolean;
}

// Profile Types
export interface Perfil {
  nome: string;
  email: string;
  telefone?: string;
  oab?: string;
  endereco?: string;
  plano: string;
  statusPlano: string;
  foto?: string;
  bio?: string;
  especialidades?: string;
}

export interface PerfilUpdateData {
  nome?: string;
  telefone?: string;
  endereco?: string;
  bio?: string;
  especialidades?: string;
}

// Dashboard and Stats Types
export interface DashboardStats {
  total_clientes: number;
  total_leads: number;
  total_atendimentos: number;
  receita_mes: number;
  leads_convertidos: number;
  taxa_conversao: number;
  agendamentos_hoje: number;
  agendamentos_semana: number;
}

export interface ChartData {
  name: string;
  value: number;
  date?: string;
}

// API Response Types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

// Query Parameters Types
export interface BaseQueryParams {
  page?: number;
  limit?: number;
  search?: string;
}

export interface AtendimentosQueryParams extends BaseQueryParams {
  status?: string;
  data_inicio?: string;
  data_fim?: string;
  cliente_id?: string;
  advogado_id?: string;
}

export interface ClientesQueryParams extends BaseQueryParams {
  tipo_pessoa?: string;
  ativo?: boolean;
}

export interface LeadsQueryParams extends BaseQueryParams {
  status?: string;
  plataforma?: string;
  data_inicio?: string;
  data_fim?: string;
}

export interface AgendaQueryParams {
  data_inicio?: string;
  data_fim?: string;
  tipo?: string;
  status?: string;
  cliente_id?: string;
  advogado_id?: string;
}