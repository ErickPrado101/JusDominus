const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

// Caminho do banco de dados
const dbPath = path.join(__dirname, 'data', 'juriplus.db');

// Verificar se o banco existe
if (!fs.existsSync(dbPath)) {
  console.log('❌ Banco de dados não encontrado. Execute primeiro o setup do banco.');
  process.exit(1);
}

const db = new sqlite3.Database(dbPath);

// Queries para criar as tabelas do WhatsApp
const queries = [
  `CREATE TABLE IF NOT EXISTS whatsapp_contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT NOT NULL UNIQUE,
    platform TEXT DEFAULT 'whatsapp',
    last_message TEXT,
    last_message_time DATETIME,
    is_active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  
  `CREATE TABLE IF NOT EXISTS whatsapp_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    contact_id INTEGER,
    contact_name TEXT,
    contact_phone TEXT NOT NULL,
    message TEXT NOT NULL,
    message_type TEXT DEFAULT 'text',
    direction TEXT NOT NULL,
    status TEXT DEFAULT 'received',
    platform TEXT DEFAULT 'whatsapp',
    timestamp DATETIME,
    metadata TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (contact_id) REFERENCES whatsapp_contacts(id)
  )`,
  
  `CREATE TABLE IF NOT EXISTS n8n_config (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    webhook_url TEXT NOT NULL,
    api_key TEXT,
    platform TEXT DEFAULT 'whatsapp',
    is_active BOOLEAN DEFAULT 1,
    last_sync DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  
  `CREATE TABLE IF NOT EXISTS automations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    trigger_type TEXT NOT NULL,
    trigger_conditions TEXT,
    actions TEXT NOT NULL,
    is_active BOOLEAN DEFAULT 1,
    n8n_workflow_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  
  // Índices
  `CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_phone ON whatsapp_contacts(phone)`,
  `CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_active ON whatsapp_contacts(is_active)`,
  `CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_contact ON whatsapp_messages(contact_id)`,
  `CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_phone ON whatsapp_messages(contact_phone)`,
  `CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_timestamp ON whatsapp_messages(timestamp)`,
  `CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_direction ON whatsapp_messages(direction)`,
  `CREATE INDEX IF NOT EXISTS idx_automations_active ON automations(is_active)`,
  `CREATE INDEX IF NOT EXISTS idx_automations_trigger ON automations(trigger_type)`,
  
  // Dados iniciais
  `INSERT OR IGNORE INTO n8n_config (webhook_url, platform) 
   VALUES ('https://your-n8n-instance.com/webhook/whatsapp', 'whatsapp')`,
  
  `INSERT OR IGNORE INTO automations (name, trigger_type, trigger_conditions, actions) VALUES
   ('Boas-vindas automática', 'message_received', '{"keywords": ["oi", "olá", "bom dia", "boa tarde", "boa noite"]}', '{"type": "send_message", "message": "Olá! Como posso ajudá-lo(a) hoje? Estou aqui para esclarecer suas dúvidas jurídicas."}'),
   ('Agendamento de consulta', 'message_received', '{"keywords": ["agendar", "consulta", "marcar", "horário"]}', '{"type": "send_message", "message": "Perfeito! Vou verificar nossa agenda e retornar com os horários disponíveis."}'),
   ('Informações sobre serviços', 'message_received', '{"keywords": ["serviços", "preços", "valores", "custo"]}', '{"type": "send_message", "message": "Oferecemos consultoria jurídica, elaboração de contratos, processos judiciais e muito mais. Gostaria de agendar uma conversa para detalharmos?"}')`
];

async function createTables() {
  return new Promise((resolve, reject) => {
    let completed = 0;
    
    queries.forEach((sql, index) => {
      db.run(sql, (err) => {
        if (err) {
          console.error(`❌ Erro na query ${index + 1}:`, err.message);
          reject(err);
        } else {
          console.log(`✅ Query ${index + 1} executada com sucesso`);
          completed++;
          
          if (completed === queries.length) {
            console.log('🎉 Todas as tabelas do WhatsApp foram criadas com sucesso!');
            resolve();
          }
        }
      });
    });
  });
}

// Executar criação das tabelas
createTables()
  .then(() => {
    db.close();
    console.log('✅ Setup do WhatsApp concluído!');
  })
  .catch((error) => {
    console.error('❌ Erro no setup:', error);
    db.close();
    process.exit(1);
  });

