const { query } = require('../config/database-adapter');
const bcrypt = require('bcryptjs');

async function createSeedData() {
  try {
    console.log('🌱 Iniciando seed do banco de dados...');

    // Verificar se já existe usuário admin
    const existingAdmin = await query('SELECT id FROM users WHERE email = ?', ['admin@juriplus.com']);
    
    let adminId;
    if (existingAdmin.rows.length > 0) {
      console.log('ℹ️ Usuário admin já existe, atualizando senha e status...');
      const updatedHash = await bcrypt.hash('admin123', 10);
      await query('UPDATE users SET password_hash = ?, active = ?, updated_at = datetime(\'now\') WHERE email = ?', [updatedHash, 1, 'admin@juriplus.com']);
      adminId = existingAdmin.rows[0].id;
      console.log('✅ Usuário admin atualizado.');
    } else {
      // Hash da senha
      const passwordHash = await bcrypt.hash('admin123', 10);

      // Criar usuário admin
      const adminResult = await query(`
        INSERT INTO users (name, email, password_hash, role, created_at, updated_at)
        VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))
      `, ['Admin JuriPlus', 'admin@juriplus.com', passwordHash, 'admin']);
      
      adminId = adminResult.lastID;
      console.log('✅ Usuário admin criado com ID:', adminId);
    }

    // Criar alguns clientes de exemplo
    const clientes = [
      {
        name: 'João Silva',
        email: 'joao@exemplo.com',
        telefone: '(11) 99999-1111',
        endereco: 'Rua das Flores, 123 - Centro, São Paulo - SP',
        observacoes: 'Cliente VIP - sempre pontual',
        created_by: adminId
      },
      {
        name: 'Maria Santos',
        email: 'maria@exemplo.com',
        telefone: '(11) 99999-2222',
        endereco: 'Av. Paulista, 456 - Bela Vista, São Paulo - SP',
        observacoes: 'Prefere atendimento pela manhã',
        created_by: adminId
      },
      {
        name: 'Empresa ABC Ltda',
        email: 'contato@empresaabc.com',
        telefone: '(11) 3333-4444',
        endereco: 'Rua Comercial, 789 - Vila Olímpia, São Paulo - SP',
        observacoes: 'Empresa com múltiplos processos',
        created_by: adminId
      }
    ];

    for (const cliente of clientes) {
      await query(`
        INSERT INTO clientes (name, email, telefone, endereco, observacoes, created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `, [cliente.name, cliente.email, cliente.telefone, cliente.endereco, cliente.observacoes, cliente.created_by]);
    }

    console.log('✅ Clientes de exemplo criados');

    // Criar alguns leads de exemplo
    const leads = [
      {
        id: 'lead-001',
        nome: 'Carlos Oliveira',
        telefone: '(11) 99999-3333',
        email: 'carlos@exemplo.com',
        assunto: 'Divórcio consensual',
        plataforma: 'whatsapp',
        status: 'novo',
        observacoes: 'Cliente interessado em divórcio rápido',
        descricao: 'Quer se divorciar de forma consensual, tem filhos menores, precisa de orientação sobre partilha de bens',
        origem: 'WhatsApp',
        created_by: adminId
      },
      {
        id: 'lead-002',
        nome: 'Ana Costa',
        telefone: '(11) 99999-4444',
        email: 'ana@exemplo.com',
        assunto: 'Processo trabalhista',
        plataforma: 'instagram',
        status: 'contato',
        observacoes: 'Funcionária demitida sem justa causa',
        descricao: 'Foi demitida após 5 anos de trabalho, quer saber sobre direitos trabalhistas e possibilidade de ação',
        origem: 'Instagram',
        created_by: adminId
      },
      {
        id: 'lead-003',
        nome: 'Roberto Lima',
        telefone: '(11) 99999-5555',
        email: 'roberto@exemplo.com',
        assunto: 'Contrato de locação',
        plataforma: 'site',
        status: 'agendado',
        observacoes: 'Problemas com locador',
        descricao: 'Locador não está cumprindo obrigações de manutenção, quer saber sobre direitos do locatário',
        origem: 'Site',
        created_by: adminId
      }
    ];

    for (const lead of leads) {
      const exists = await query('SELECT id FROM leads WHERE id = ?', [lead.id]);
      if (exists.rows.length > 0) continue;
      await query(`
        INSERT INTO leads (id, nome, telefone, email, assunto, plataforma, status, observacoes, descricao, origem, data_entrada, created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), ?, datetime('now'), datetime('now'))
      `, [lead.id, lead.nome, lead.telefone, lead.email, lead.assunto, lead.plataforma, lead.status, lead.observacoes, lead.descricao, lead.origem, lead.created_by]);
    }

    console.log('✅ Leads de exemplo criados');

    // Criar alguns agendamentos de exemplo
    const agendamentos = [
      {
        titulo: 'Consultoria - Divórcio',
        descricao: 'Primeira consultoria sobre divórcio consensual',
        data_inicio: '2024-01-15 09:00:00',
        data_fim: '2024-01-15 10:00:00',
        tipo: 'consultoria',
        cliente_id: 1,
        advogado_id: adminId,
        local: 'Escritório',
        observacoes: 'Cliente já tem documentação organizada',
        status: 'agendado',
        created_by: adminId
      },
      {
        titulo: 'Reunião - Processo Trabalhista',
        descricao: 'Discussão sobre ação trabalhista',
        data_inicio: '2024-01-16 14:00:00',
        data_fim: '2024-01-16 15:30:00',
        tipo: 'reuniao',
        cliente_id: 2,
        advogado_id: adminId,
        local: 'Escritório',
        observacoes: 'Trazer documentos de trabalho',
        status: 'confirmado',
        created_by: adminId
      }
    ];

    for (const agendamento of agendamentos) {
      await query(`
        INSERT INTO agenda (titulo, descricao, data_inicio, data_fim, tipo, cliente_id, advogado_id, local, observacoes, status, created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `, [agendamento.titulo, agendamento.descricao, agendamento.data_inicio, agendamento.data_fim, agendamento.tipo, agendamento.cliente_id, agendamento.advogado_id, agendamento.local, agendamento.observacoes, agendamento.status, agendamento.created_by]);
    }

    console.log('✅ Agendamentos de exemplo criados');

    console.log('🎉 Seed concluído com sucesso!');
    console.log('📧 Email: admin@juriplus.com');
    console.log('🔑 Senha: admin123');

  } catch (error) {
    console.error('❌ Erro durante o seed:', error);
    throw error;
  }
}

// Executar seed se chamado diretamente
if (require.main === module) {
  createSeedData()
    .then(() => {
      console.log('✅ Seed executado com sucesso!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Erro no seed:', error);
      process.exit(1);
    });
}

module.exports = { createSeedData };
