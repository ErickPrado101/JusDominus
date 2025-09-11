-- Tabela de contatos do WhatsApp
CREATE TABLE IF NOT EXISTS whatsapp_contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT NOT NULL UNIQUE,
    platform TEXT DEFAULT 'whatsapp',
    last_message TEXT,
    last_message_time DATETIME,
    is_active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de mensagens do WhatsApp
CREATE TABLE IF NOT EXISTS whatsapp_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    contact_id INTEGER,
    contact_name TEXT,
    contact_phone TEXT NOT NULL,
    message TEXT NOT NULL,
    message_type TEXT DEFAULT 'text',
    direction TEXT NOT NULL, -- 'inbound' ou 'outbound'
    status TEXT DEFAULT 'received', -- 'received', 'sent', 'delivered', 'read', 'failed'
    platform TEXT DEFAULT 'whatsapp',
    timestamp DATETIME,
    metadata TEXT, -- JSON com dados adicionais
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (contact_id) REFERENCES whatsapp_contacts(id)
);

-- Tabela de configurações do n8n
CREATE TABLE IF NOT EXISTS n8n_config (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    webhook_url TEXT NOT NULL,
    api_key TEXT,
    platform TEXT DEFAULT 'whatsapp',
    is_active BOOLEAN DEFAULT 1,
    last_sync DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de automações
CREATE TABLE IF NOT EXISTS automations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    trigger_type TEXT NOT NULL, -- 'message_received', 'contact_created', 'schedule'
    trigger_conditions TEXT, -- JSON com condições
    actions TEXT NOT NULL, -- JSON com ações
    is_active BOOLEAN DEFAULT 1,
    n8n_workflow_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_phone ON whatsapp_contacts(phone);
CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_active ON whatsapp_contacts(is_active);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_contact ON whatsapp_messages(contact_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_phone ON whatsapp_messages(contact_phone);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_timestamp ON whatsapp_messages(timestamp);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_direction ON whatsapp_messages(direction);
CREATE INDEX IF NOT EXISTS idx_automations_active ON automations(is_active);
CREATE INDEX IF NOT EXISTS idx_automations_trigger ON automations(trigger_type);

-- Inserir configuração padrão do n8n
INSERT OR IGNORE INTO n8n_config (webhook_url, platform) 
VALUES ('https://your-n8n-instance.com/webhook/whatsapp', 'whatsapp');

-- Inserir automações padrão
INSERT OR IGNORE INTO automations (name, trigger_type, trigger_conditions, actions) VALUES
('Boas-vindas automática', 'message_received', '{"keywords": ["oi", "olá", "bom dia", "boa tarde", "boa noite"]}', '{"type": "send_message", "message": "Olá! Como posso ajudá-lo(a) hoje? Estou aqui para esclarecer suas dúvidas jurídicas."}'),
('Agendamento de consulta', 'message_received', '{"keywords": ["agendar", "consulta", "marcar", "horário"]}', '{"type": "send_message", "message": "Perfeito! Vou verificar nossa agenda e retornar com os horários disponíveis."}'),
('Informações sobre serviços', 'message_received', '{"keywords": ["serviços", "preços", "valores", "custo"]}', '{"type": "send_message", "message": "Oferecemos consultoria jurídica, elaboração de contratos, processos judiciais e muito mais. Gostaria de agendar uma conversa para detalharmos?"}');

