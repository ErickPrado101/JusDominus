// Configuração da API
import type { 
  RegisterData, 
  AtendimentoCreateData, 
  ClienteCreateData, 
  LeadCreateData, 
  AgendamentoCreateData, 
  Configuracoes, 
  NotificacoesConfig, 
  PerfilUpdateData,
  ApiResponse,
  PaginatedResponse,
  User,
  Atendimento,
  Cliente,
  Lead,
  Agendamento,
  DashboardStats,
  ChartData,
  Perfil
} from '@/types/api';

const API_BASE_URL = import.meta.env?.VITE_API_URL || 'http://localhost:3001/api';

// Classe para gerenciar requisições HTTP
class ApiClient {
  private baseURL: string;
  private token: string | null;

  constructor() {
    this.baseURL = API_BASE_URL;
    this.token = localStorage.getItem('auth_token');
  }

  // Configurar token de autenticação
  setToken(token: string) {
    this.token = token;
    localStorage.setItem('auth_token', token);
  }

  // Remover token
  removeToken() {
    this.token = null;
    localStorage.removeItem('auth_token');
  }

  // Headers padrão
  private getHeaders() {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    return headers;
  }

  // Método genérico para requisições
  private async request<T = unknown>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    
    const response = await fetch(url, {
      ...options,
      headers: {
        ...this.getHeaders(),
        ...options.headers,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `HTTP ${response.status}`);
    }

    return data as T;
  }

  // Métodos HTTP
  async get<T = unknown>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  async post<T = unknown>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async put<T = unknown>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async delete<T = unknown>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}

// Instância global da API
export const api = new ApiClient();

// ============================================
// FUNÇÕES ESPECÍFICAS DA API
// ============================================

// Autenticação
export const auth = {
  login: async (email: string, password: string): Promise<{ user: User; token: string }> => {
    const response = await api.post<{ user: User; token: string }>('/auth/login', { email, password });
    if (response.token) {
      api.setToken(response.token);
    }
    return response;
  },

  register: async (userData: RegisterData): Promise<ApiResponse<{ user: User; token: string }>> => {
    const response = await api.post<ApiResponse<{ user: User; token: string }>>('/auth/register', userData);
    if (response.data?.token) {
      api.setToken(response.data.token);
    }
    return response;
  },

  logout: async (): Promise<void> => {
    try {
      await api.post<ApiResponse<void>>('/auth/logout');
    } finally {
      api.removeToken();
    }
  },

  getCurrentUser: async (): Promise<User> => {
    return api.get<User>('/auth/me');
  },

  changePassword: async (currentPassword: string, newPassword: string): Promise<ApiResponse<void>> => {
    return api.put<ApiResponse<void>>('/auth/change-password', {
      currentPassword,
      newPassword,
    });
  },
};

// Atendimentos
export const getAtendimentos = async (params?: {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
  data_inicio?: string;
  data_fim?: string;
}): Promise<PaginatedResponse<Atendimento>> => {
  const searchParams = new URLSearchParams();
  
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, value.toString());
      }
    });
  }

  const queryString = searchParams.toString();
  const endpoint = `/atendimentos${queryString ? `?${queryString}` : ''}`;
  
  return api.get<PaginatedResponse<Atendimento>>(endpoint);
};

export const getAtendimento = async (id: string): Promise<Atendimento> => {
  return api.get<Atendimento>(`/atendimentos/${id}`);
};

export const createAtendimento = async (atendimento: AtendimentoCreateData): Promise<ApiResponse<Atendimento>> => {
  return api.post<ApiResponse<Atendimento>>('/atendimentos', atendimento);
};

export const updateAtendimento = async (id: string, atendimento: Partial<AtendimentoCreateData>): Promise<ApiResponse<Atendimento>> => {
  return api.put<ApiResponse<Atendimento>>(`/atendimentos/${id}`, atendimento);
};

export const deleteAtendimento = async (id: string): Promise<ApiResponse<void>> => {
  return api.delete<ApiResponse<void>>(`/atendimentos/${id}`);
};

export const getAtendimentosStats = async (): Promise<DashboardStats> => {
  return api.get<DashboardStats>('/atendimentos/stats/overview');
};

// Clientes
export const clientes = {
  list: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    tipo_pessoa?: string;
  }): Promise<PaginatedResponse<Cliente>> => {
    const searchParams = new URLSearchParams();
    
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.append(key, value.toString());
        }
      });
    }

    const queryString = searchParams.toString();
    const endpoint = `/clientes${queryString ? `?${queryString}` : ''}`;
    
    return api.get<PaginatedResponse<Cliente>>(endpoint);
  },

  get: async (id: string): Promise<Cliente> => {
    return api.get<Cliente>(`/clientes/${id}`);
  },

  create: async (cliente: ClienteCreateData): Promise<ApiResponse<Cliente>> => {
    return api.post<ApiResponse<Cliente>>('/clientes', cliente);
  },

  update: async (id: string, cliente: Partial<ClienteCreateData>): Promise<ApiResponse<Cliente>> => {
    return api.put<ApiResponse<Cliente>>(`/clientes/${id}`, cliente);
  },

  delete: async (id: string): Promise<ApiResponse<void>> => {
    return api.delete<ApiResponse<void>>(`/clientes/${id}`);
  },

  autocomplete: async (query: string): Promise<Cliente[]> => {
    return api.get<Cliente[]>(`/clientes/search/autocomplete?q=${encodeURIComponent(query)}`);
  },

  stats: async (): Promise<DashboardStats> => {
    return api.get<DashboardStats>('/clientes/stats/overview');
  },
};

// CRM / Leads
export const crm = {
  leads: {
    list: async (params?: {
      page?: number;
      limit?: number;
      status?: string;
      plataforma?: string;
      search?: string;
      data_inicio?: string;
      data_fim?: string;
    }): Promise<PaginatedResponse<Lead>> => {
      const searchParams = new URLSearchParams();
      
      if (params) {
        Object.entries(params).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            searchParams.append(key, value.toString());
          }
        });
      }

      const queryString = searchParams.toString();
      const endpoint = `/crm/leads${queryString ? `?${queryString}` : ''}`;
      
      return api.get<PaginatedResponse<Lead>>(endpoint);
    },

    get: async (id: string): Promise<Lead> => {
      return api.get<Lead>(`/crm/leads/${id}`);
    },

    create: async (lead: LeadCreateData): Promise<ApiResponse<Lead>> => {
      return api.post<ApiResponse<Lead>>('/crm/leads', lead);
    },

    update: async (id: string, lead: Partial<LeadCreateData>): Promise<ApiResponse<Lead>> => {
      return api.put<ApiResponse<Lead>>(`/crm/leads/${id}`, lead);
    },

    delete: async (id: string): Promise<ApiResponse<void>> => {
      return api.delete<ApiResponse<void>>(`/crm/leads/${id}`);
    },

    convert: async (id: string): Promise<ApiResponse<Cliente>> => {
      return api.post<ApiResponse<Cliente>>(`/crm/leads/${id}/convert`);
    },
  },

  stats: async (periodo?: string): Promise<DashboardStats> => {
    const endpoint = `/crm/stats${periodo ? `?periodo=${periodo}` : ''}`;
    return api.get<DashboardStats>(endpoint);
  },

  funil: async (): Promise<ChartData[]> => {
    return api.get<ChartData[]>('/crm/funil');
  },
};

// Agenda
export const agenda = {
  list: async (params?: {
    data_inicio?: string;
    data_fim?: string;
    tipo?: string;
    status?: string;
    cliente_id?: string;
    advogado_id?: string;
  }): Promise<Agendamento[]> => {
    const searchParams = new URLSearchParams();
    
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.append(key, value.toString());
        }
      });
    }

    const queryString = searchParams.toString();
    const endpoint = `/agenda${queryString ? `?${queryString}` : ''}`;
    
    return api.get<Agendamento[]>(endpoint);
  },

  get: async (id: string): Promise<Agendamento> => {
    return api.get<Agendamento>(`/agenda/${id}`);
  },

  create: async (agendamento: AgendamentoCreateData): Promise<ApiResponse<Agendamento>> => {
    return api.post<ApiResponse<Agendamento>>('/agenda', agendamento);
  },

  update: async (id: string, agendamento: Partial<AgendamentoCreateData>): Promise<ApiResponse<Agendamento>> => {
    return api.put<ApiResponse<Agendamento>>(`/agenda/${id}`, agendamento);
  },

  delete: async (id: string): Promise<ApiResponse<void>> => {
    return api.delete<ApiResponse<void>>(`/agenda/${id}`);
  },

  hoje: async (): Promise<Agendamento[]> => {
    return api.get<Agendamento[]>('/agenda/hoje/list');
  },

  proximos: async (limit?: number): Promise<Agendamento[]> => {
    const endpoint = `/agenda/proximos/list${limit ? `?limit=${limit}` : ''}`;
    return api.get<Agendamento[]>(endpoint);
  },

  // Novos endpoints para horários livres e integração n8n
  horariosLivres: async (params: {
    data_inicio: string;
    data_fim: string;
    duracao?: number;
    advogado_id?: string;
  }): Promise<{
    horarios_livres: Array<{
      inicio: string;
      fim: string;
      disponivel: boolean;
    }>;
    total: number;
    periodo: {
      inicio: string;
      fim: string;
    };
  }> => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, value.toString());
      }
    });

    const queryString = searchParams.toString();
    const endpoint = `/agenda/horarios-livres?${queryString}`;
    
    return api.get(endpoint);
  },

  n8nWebhook: async (data: {
    action: 'agendar' | 'reagendar' | 'cancelar';
    agendamento_id?: string;
    titulo?: string;
    descricao?: string;
    data_inicio?: string;
    data_fim?: string;
    tipo?: string;
    cliente_id?: string;
    advogado_id?: string;
    local?: string;
    observacoes?: string;
    status?: string;
  }): Promise<{
    action: string;
    agendamento_id: string;
    status: string;
    message: string;
  }> => {
    return api.post('/agenda/n8n-webhook', data);
  },
};

// Dashboard
export const dashboard = {
  stats: async (periodo?: string): Promise<DashboardStats> => {
    const endpoint = `/dashboard/stats${periodo ? `?periodo=${periodo}` : ''}`;
    return api.get<DashboardStats>(endpoint);
  },

  chartData: async (periodo?: string): Promise<ChartData[]> => {
    const endpoint = `/dashboard/chart-data${periodo ? `?periodo=${periodo}` : ''}`;
    return api.get<ChartData[]>(endpoint);
  },

  proximosAgendamentos: async (limit?: number): Promise<Agendamento[]> => {
    const endpoint = `/dashboard/proximos-agendamentos${limit ? `?limit=${limit}` : ''}`;
    return api.get<Agendamento[]>(endpoint);
  },

  leadsPorOrigem: async (periodo?: string): Promise<ChartData[]> => {
    const endpoint = `/dashboard/leads-por-origem${periodo ? `?periodo=${periodo}` : ''}`;
    return api.get<ChartData[]>(endpoint);
  },

  atividadesRecentes: async (limit?: number): Promise<unknown[]> => {
    const endpoint = `/dashboard/atividades-recentes${limit ? `?limit=${limit}` : ''}`;
    return api.get<unknown[]>(endpoint);
  },
};

// Configurações
export const configuracoes = {
  get: async (): Promise<Configuracoes> => {
    return api.get<Configuracoes>('/configuracoes');
  },

  update: async (config: Partial<Configuracoes>): Promise<ApiResponse<Configuracoes>> => {
    return api.put<ApiResponse<Configuracoes>>('/configuracoes', config);
  },

  getNotificacoes: async (): Promise<NotificacoesConfig> => {
    return api.get<NotificacoesConfig>('/configuracoes/notificacoes');
  },

  updateNotificacoes: async (config: Partial<NotificacoesConfig>): Promise<ApiResponse<NotificacoesConfig>> => {
    return api.put<ApiResponse<NotificacoesConfig>>('/configuracoes/notificacoes', config);
  },

  backup: async (): Promise<ApiResponse<{ message: string }>> => {
    return api.post<ApiResponse<{ message: string }>>('/configuracoes/backup');
  },

  limparCache: async (): Promise<ApiResponse<{ message: string }>> => {
    return api.post<ApiResponse<{ message: string }>>('/configuracoes/limpar-cache');
  },
};

// Perfil
export const perfil = {
  get: async (): Promise<Perfil> => {
    return api.get<Perfil>('/perfil');
  },

  update: async (perfil: PerfilUpdateData): Promise<ApiResponse<Perfil>> => {
    return api.put<ApiResponse<Perfil>>('/perfil', perfil);
  },

  changePassword: async (currentPassword: string, newPassword: string, confirmPassword: string): Promise<ApiResponse<{ message: string }>> => {
    return api.put<ApiResponse<{ message: string }>>('/perfil/senha', {
      current_password: currentPassword,
      new_password: newPassword,
      confirm_password: confirmPassword,
    });
  },

  uploadFoto: async (file: File): Promise<ApiResponse<{ message: string; fileName?: string }>> => {
    // Implementação de upload será adicionada futuramente
    // TODO: Implement actual file upload logic with file parameter
    // Currently file parameter is used for future implementation
    return api.post<ApiResponse<{ message: string; fileName?: string }>>('/perfil/foto', { fileName: file.name, fileSize: file.size });
  },

  getAtividades: async (limit?: number): Promise<unknown[]> => {
    const endpoint = `/perfil/atividades${limit ? `?limit=${limit}` : ''}`;
    return api.get<unknown[]>(endpoint);
  },

  desativar: async (password: string, motivo?: string): Promise<ApiResponse<{ message: string }>> => {
    return api.post<ApiResponse<{ message: string }>>('/perfil/desativar', { password, motivo });
  },
};

// Utilitários
export const utils = {
  // Health check da API
  healthCheck: async (): Promise<{ status: string; timestamp: string; environment?: string }> => {
    return fetch(`${API_BASE_URL.replace('/api', '')}/health`).then(res => res.json() as Promise<{ status: string; timestamp: string; environment?: string }>);
  },

  // Verificar se API está online
  isOnline: async (): Promise<boolean> => {
    try {
      await utils.healthCheck();
      return true;
    } catch {
      return false;
    }
  },
};

// Hook para verificar status da API (remover ou implementar com React hooks apropriados)
// export const useApiStatus = () => {
//   const [isOnline, setIsOnline] = useState(true);

//   useEffect(() => {
//     const checkStatus = async () => {
//       const online = await utils.isOnline();
//       setIsOnline(online);
//     };

//     checkStatus();
//     const interval = setInterval(checkStatus, 30000); // Verificar a cada 30s

//     return () => clearInterval(interval);
//   }, []);

//   return isOnline;
// };

// Billing
export const billing = {
  list: async (params?: {
    page?: number;
    limit?: number;
    status?: 'all' | 'open' | 'paid';
    search?: string;
    from?: string;
    to?: string;
  }): Promise<{ invoices: any[]; pagination: any }> => {
    const searchParams = new URLSearchParams();
    
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.append(key, value.toString());
        }
      });
    }

    const queryString = searchParams.toString();
    const endpoint = `/billing/invoices${queryString ? `?${queryString}` : ''}`;
    
    return api.get<{ invoices: any[]; pagination: any }>(endpoint);
  },
  // Transações
  listTransactions: async (params?: {
    page?: number;
    limit?: number;
    type?: 'all' | 'income' | 'expense';
    search?: string;
  }): Promise<{ transactions: any[]; pagination: any }> => {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.append(key, value.toString());
        }
      });
    }
    const queryString = searchParams.toString();
    const endpoint = `/billing/transactions${queryString ? `?${queryString}` : ''}`;
    return api.get(endpoint);
  },

  createTransaction: async (data: {
    type: 'income' | 'expense';
    amount: number;
    description: string;
    category?: string;
    date?: string;
    payment_method?: string;
    reference?: string;
  }): Promise<{ transaction: any }> => {
    return api.post('/billing/transactions', data);
  },

  deleteTransaction: async (id: string): Promise<{ message: string }> => {
    return api.delete(`/billing/transactions/${id}`);
  },

  create: async (data: {
    customer: string;
    amount: number;
    description?: string;
  }): Promise<{ invoice: any }> => {
    return api.post<{ invoice: any }>('/billing/invoices', data);
  },

  pay: async (id: string): Promise<{ invoice: any }> => {
    return api.post<{ invoice: any }>(`/billing/invoices/${id}/pay`);
  },

  delete: async (id: string): Promise<{ message: string }> => {
    return api.delete<{ message: string }>(`/billing/invoices/${id}`);
  },

  getSummary: async (days: number = 7): Promise<{ data: any[] }> => {
    return api.get<{ data: any[] }>(`/billing/summary?days=${days}`);
  }
};

// WhatsApp
export const whatsapp = {
  // Enviar mensagem
  sendMessage: async (data: {
    contact_phone: string;
    message: string;
    message_type?: string;
    contact_name?: string;
  }): Promise<{
    success: boolean;
    message_id: string;
    status: string;
    n8n_response: string;
  }> => {
    return api.post('/whatsapp/send', data);
  },

  // Listar contatos
  getContacts: async (params?: {
    limit?: number;
    offset?: number;
  }): Promise<{ contacts: any[] }> => {
    const searchParams = new URLSearchParams();
    
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.append(key, value.toString());
        }
      });
    }

    const queryString = searchParams.toString();
    const endpoint = `/whatsapp/contacts${queryString ? `?${queryString}` : ''}`;
    
    return api.get(endpoint);
  },

  // Listar mensagens de um contato
  getContactMessages: async (contactId: string, params?: {
    limit?: number;
    offset?: number;
  }): Promise<{ messages: any[] }> => {
    const searchParams = new URLSearchParams();
    
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.append(key, value.toString());
        }
      });
    }

    const queryString = searchParams.toString();
    const endpoint = `/whatsapp/contacts/${contactId}/messages${queryString ? `?${queryString}` : ''}`;
    
    return api.get(endpoint);
  },

  // Estatísticas
  getStats: async (period?: string): Promise<{
    total_contacts: number;
    total_messages: number;
    messages_by_direction: Record<string, number>;
    active_contacts: any[];
  }> => {
    const endpoint = `/whatsapp/stats${period ? `?period=${period}` : ''}`;
    return api.get(endpoint);
  },

  // Status da conexão
  getStatus: async (): Promise<{
    connected: boolean;
    last_sync: string;
    webhook_url: string;
    platform: string;
    features: string[];
  }> => {
    return api.get('/whatsapp/status');
  },

  // Webhook para receber mensagens (usado internamente)
  webhook: async (data: {
    contact_id?: string;
    contact_name?: string;
    contact_phone: string;
    message: string;
    message_type?: string;
    timestamp?: string;
    platform?: string;
    direction?: string;
    status?: string;
  }): Promise<{
    success: boolean;
    message_id: string;
    contact_id: string;
    status: string;
  }> => {
    return api.post('/whatsapp/webhook', data);
  }
};

export default api;
