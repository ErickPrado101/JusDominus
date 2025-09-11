// Tipos para a API
export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Tipos de usuário
export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  created_at: string;
  updated_at: string;
}

// Tipos de registro
export interface RegisterData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

// Tipos de cliente
export interface Cliente {
  id: number;
  name: string;
  email?: string;
  telefone: string;
  endereco?: string;
  observacoes?: string;
  tipo_pessoa: 'fisica' | 'juridica';
  documento?: string;
  profissao?: string;
  estado_civil?: string;
  data_nascimento?: string;
  created_by: number;
  created_at: string;
  updated_at: string;
}

export interface ClienteCreateData {
  name: string;
  email?: string;
  telefone: string;
  endereco?: string;
  observacoes?: string;
  tipo_pessoa?: 'fisica' | 'juridica';
  documento?: string;
  profissao?: string;
  estado_civil?: string;
  data_nascimento?: string;
}

// Tipos de lead
export interface Lead {
  id: string;
  nome: string;
  telefone: string;
  email?: string;
  assunto: string;
  plataforma: 'whatsapp' | 'instagram' | 'site' | 'indicacao' | 'outro';
  status: 'novo' | 'contato' | 'agendado' | 'concluido';
  observacoes?: string;
  descricao?: string;
  origem?: string;
  data_entrada: string;
  created_by: number;
  created_at: string;
  updated_at: string;
}

export interface LeadCreateData {
  nome: string;
  telefone: string;
  email?: string;
  assunto: string;
  plataforma: 'whatsapp' | 'instagram' | 'site' | 'indicacao' | 'outro';
  status?: 'novo' | 'contato' | 'agendado' | 'concluido';
  observacoes?: string;
  descricao?: string;
  origem?: string;
}

// Tipos de agendamento
export interface Agendamento {
  id: number;
  titulo: string;
  descricao?: string;
  data_inicio: string;
  data_fim: string;
  tipo: 'consultoria' | 'audiencia' | 'reuniao' | 'outro';
  cliente_id?: number;
  advogado_id?: number;
  local?: string;
  observacoes?: string;
  status: 'agendado' | 'confirmado' | 'concluido' | 'cancelado';
  created_by: number;
  created_at: string;
  updated_at: string;
}

export interface AgendamentoCreateData {
  titulo: string;
  descricao?: string;
  data_inicio: string;
  data_fim: string;
  tipo: 'consultoria' | 'audiencia' | 'reuniao' | 'outro';
  cliente_id?: number;
  advogado_id?: number;
  local?: string;
  observacoes?: string;
  status?: 'agendado' | 'confirmado' | 'concluido' | 'cancelado';
}

// Tipos de atendimento
export interface Atendimento {
  id: number;
  tipo: string;
  status: 'agendado' | 'em_andamento' | 'concluido' | 'cancelado';
  data_agendamento: string;
  cliente_id: number;
  advogado_id?: number;
  observacoes?: string;
  created_by: number;
  created_at: string;
  updated_at: string;
}

export interface AtendimentoCreateData {
  tipo: string;
  status?: 'agendado' | 'em_andamento' | 'concluido' | 'cancelado';
  data_agendamento: string;
  cliente_id: number;
  advogado_id?: number;
  observacoes?: string;
}

// Tipos de dashboard
export interface DashboardStats {
  leads_iniciados: number;
  consultorias_agendadas: number;
  taxa_conversao: number;
  leads_anteriores: number;
  consultorias_anteriores: number;
}

export interface ChartData {
  date: string;
  leads: number;
  consultorias: number;
}

// Tipos de perfil
export interface Perfil {
  id: number;
  name: string;
  email: string;
  telefone?: string;
  endereco?: string;
  especialidades?: string[];
  oab?: string;
  created_at: string;
  updated_at: string;
}

export interface PerfilUpdateData {
  name?: string;
  telefone?: string;
  endereco?: string;
  especialidades?: string[];
  oab?: string;
}

// Tipos de configurações
export interface Configuracoes {
  id: number;
  chave: string;
  valor: string;
  descricao?: string;
  created_at: string;
  updated_at: string;
}

export interface NotificacoesConfig {
  email: boolean;
  whatsapp: boolean;
  push: boolean;
  lembretes_agenda: boolean;
  novos_leads: boolean;
}
