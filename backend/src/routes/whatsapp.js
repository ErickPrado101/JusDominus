const express = require('express');
const { query } = require('../config/database-adapter');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Obter configuração ativa do n8n/Evolution
router.get('/config', authenticateToken, async (req, res, next) => {
  try {
    const cfg = await query(`SELECT * FROM n8n_config WHERE is_active = 1 ORDER BY updated_at DESC LIMIT 1`, []);
    if (cfg.rows.length === 0) {
      // Fallback para variáveis de ambiente, se definidas
      const envWebhook = process.env.N8N_WEBHOOK_URL || null;
      const envApiKey = process.env.N8N_API_KEY || null;
      return res.json({ webhook_url: envWebhook, api_key: envApiKey, platform: 'whatsapp', is_active: envWebhook ? 1 : 0, last_sync: null });
    }
    const row = cfg.rows[0];
    const envWebhook = process.env.N8N_WEBHOOK_URL || null;
    const envApiKey = process.env.N8N_API_KEY || null;
    // Se o registro do banco for placeholder, prefira .env
    const isPlaceholder = typeof row.webhook_url === 'string' && row.webhook_url.includes('your-n8n-instance.com');
    const webhookUrl = isPlaceholder && envWebhook ? envWebhook : row.webhook_url;
    const apiKey = envApiKey || row.api_key;
    res.json({ webhook_url: webhookUrl, api_key: apiKey, platform: row.platform, is_active: row.is_active, last_sync: row.last_sync });
  } catch (error) {
    next(error);
  }
});

// Atualizar configuração do n8n/Evolution
router.put('/config', authenticateToken, async (req, res, next) => {
  try {
    const { webhook_url, api_key, platform = 'whatsapp', is_active = 1 } = req.body || {};
    if (!webhook_url) {
      return res.status(400).json({ error: 'webhook_url é obrigatório' });
    }

    // Desativar configs anteriores e inserir uma nova ativa
    await query(`UPDATE n8n_config SET is_active = 0, updated_at = datetime('now')`, []);
    await query(`INSERT INTO n8n_config (webhook_url, api_key, platform, is_active, last_sync, created_at, updated_at) VALUES (?, ?, ?, ?, NULL, datetime('now'), datetime('now'))`, [webhook_url, api_key || null, platform, is_active ? 1 : 0]);

    res.json({ message: 'Configuração atualizada' });
  } catch (error) {
    next(error);
  }
});

// Webhook para receber mensagens do n8n
router.post('/webhook', async (req, res, next) => {
  try {
    const raw = req.body || {};
    const data = raw.data || raw;

    // Normalização de campos vindos de Evolution/n8n
    const contact_id = data.contact_id || data.contactId || null;
    const contact_name = data.contact_name || data.contactName || data.pushName || null;
    const contact_phone = data.contact_phone || data.phone || data.from || data.sender?.phone || data.chatId || null;
    const message = data.message || data.text || data.body || data.message?.conversation || data.content;
    const message_type = data.message_type || data.type || 'text';
    const timestamp = data.timestamp || data.createdAt || raw.timestamp;
    const platform = data.platform || 'whatsapp';
    const direction = data.direction || 'inbound';
    const status = data.status || 'received';

    // Validar dados obrigatórios
    if (!contact_phone || !message) {
      return res.status(400).json({
        error: 'Dados obrigatórios: contact_phone, message'
      });
    }

    // Salvar mensagem no banco de dados
    const result = await query(`
      INSERT INTO whatsapp_messages (
        contact_id, contact_name, contact_phone, message, message_type,
        direction, status, platform, timestamp, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    `, [
      contact_id || null,
      contact_name || null,
      contact_phone,
      message,
      message_type,
      direction,
      status,
      platform,
      timestamp || new Date().toISOString()
    ]);

    const messageId = result.lastID;

    // Buscar ou criar contato
    // Normalizar phone (remover sufixos @ e não dígitos)
    const normalizedPhone = String(contact_phone).replace(/@.*/, '').replace(/\D/g, '');
    let contactResult = await query(`
      SELECT id FROM whatsapp_contacts WHERE phone = ?
    `, [normalizedPhone]);

    let contactDbId;
    if (contactResult.rows.length === 0) {
      // Criar novo contato
      const newContactResult = await query(`
        INSERT INTO whatsapp_contacts (name, phone, platform, created_at)
        VALUES (?, ?, ?, datetime('now'))
      `, [contact_name || 'Contato', normalizedPhone, platform]);
      contactDbId = newContactResult.lastID;
    } else {
      contactDbId = contactResult.rows[0].id;
      
      // Atualizar nome se fornecido
      if (contact_name) {
        await query(`
          UPDATE whatsapp_contacts 
          SET name = ?, updated_at = datetime('now')
          WHERE id = ?
        `, [contact_name, contactDbId]);
      }
    }

    // Atualizar última mensagem do contato
    await query(`
      UPDATE whatsapp_contacts 
      SET last_message = ?, last_message_time = ?, updated_at = datetime('now')
      WHERE id = ?
    `, [message, (timestamp ? new Date(timestamp).toISOString() : new Date().toISOString()), contactDbId]);

    res.json({
      success: true,
      message_id: messageId,
      contact_id: contactDbId,
      status: 'received'
    });

  } catch (error) {
    next(error);
  }
});

// Enviar mensagem via n8n (que integra Evolution)
router.post('/send', authenticateToken, async (req, res, next) => {
  try {
    const {
      contact_phone,
      message,
      message_type = 'text',
      contact_name
    } = req.body;

    if (!contact_phone || !message) {
      return res.status(400).json({
        error: 'Dados obrigatórios: contact_phone, message'
      });
    }

    // Carregar configuração ativa
    const cfg = await query(`SELECT * FROM n8n_config WHERE is_active = 1 ORDER BY updated_at DESC LIMIT 1`, []);
    if (cfg.rows.length === 0) {
      return res.status(400).json({ error: 'Configuração n8n/Evolution não definida' });
    }
    const { webhook_url, api_key } = cfg.rows[0];

    const n8nPayload = {
      action: 'send_message',
      contact_phone,
      contact_name,
      message,
      message_type,
      platform: 'whatsapp',
      timestamp: new Date().toISOString(),
      user_id: req.user.id
    };

    // Enviar para o webhook do n8n
    const headers = { 'Content-Type': 'application/json' };
    if (api_key) {
      headers['Authorization'] = `Bearer ${api_key}`;
    }
    const fetchRes = await fetch(webhook_url, {
      method: 'POST',
      headers,
      body: JSON.stringify(n8nPayload)
    });
    const ok = fetchRes.ok;
    let n8nBody = null;
    try { n8nBody = await fetchRes.json(); } catch { /* noop */ }
    if (!ok) {
      return res.status(502).json({ error: 'Falha ao enviar via n8n', details: n8nBody || (await fetchRes.text()) });
    }

    const response = {
      success: true,
      message_id: (n8nBody && (n8nBody.message_id || n8nBody.id)) || Date.now().toString(),
      status: 'sent',
      n8n_response: n8nBody || 'Message queued'
    };

    // Salvar mensagem como enviada
    await query(`
      INSERT INTO whatsapp_messages (
        contact_phone, message, message_type, direction, status, platform, created_at
      ) VALUES (?, ?, ?, 'outbound', 'sent', 'whatsapp', datetime('now'))
    `, [contact_phone, message, message_type]);

    res.json(response);

  } catch (error) {
    next(error);
  }
});

// Listar contatos
router.get('/contacts', authenticateToken, async (req, res, next) => {
  try {
    const { limit = 50, offset = 0 } = req.query;

    const result = await query(`
      SELECT 
        wc.*,
        COUNT(wm.id) as message_count,
        MAX(wm.timestamp) as last_activity
      FROM whatsapp_contacts wc
      LEFT JOIN whatsapp_messages wm ON wc.id = wm.contact_id
      GROUP BY wc.id
      ORDER BY wc.last_message_time DESC
      LIMIT ? OFFSET ?
    `, [limit, offset]);

    const contacts = result.rows.map(row => ({
      id: row.id,
      name: row.name,
      phone: row.phone,
      platform: row.platform,
      last_message: row.last_message,
      last_message_time: row.last_message_time,
      message_count: row.message_count,
      last_activity: row.last_activity,
      created_at: row.created_at
    }));

    res.json({ contacts });

  } catch (error) {
    next(error);
  }
});

// Listar mensagens de um contato
router.get('/contacts/:contactId/messages', authenticateToken, async (req, res, next) => {
  try {
    const { contactId } = req.params;
    const { limit = 100, offset = 0 } = req.query;

    const result = await query(`
      SELECT 
        wm.*,
        wc.name as contact_name
      FROM whatsapp_messages wm
      LEFT JOIN whatsapp_contacts wc ON wm.contact_id = wc.id
      WHERE wm.contact_id = ?
      ORDER BY wm.timestamp DESC
      LIMIT ? OFFSET ?
    `, [contactId, limit, offset]);

    const messages = result.rows.map(row => ({
      id: row.id,
      contact_id: row.contact_id,
      contact_name: row.contact_name,
      contact_phone: row.contact_phone,
      message: row.message,
      message_type: row.message_type,
      direction: row.direction,
      status: row.status,
      platform: row.platform,
      timestamp: row.timestamp,
      created_at: row.created_at
    }));

    res.json({ messages });

  } catch (error) {
    next(error);
  }
});

// Estatísticas do WhatsApp
router.get('/stats', authenticateToken, async (req, res, next) => {
  try {
    const { period = '7d' } = req.query;
    
    let dateFilter = '';
    if (period === '7d') {
      dateFilter = "AND datetime(created_at) >= datetime('now', '-7 days')";
    } else if (period === '30d') {
      dateFilter = "AND datetime(created_at) >= datetime('now', '-30 days')";
    }

    // Total de contatos
    const contactsResult = await query(`
      SELECT COUNT(*) as total FROM whatsapp_contacts
    `);

    // Total de mensagens
    const messagesResult = await query(`
      SELECT COUNT(*) as total FROM whatsapp_messages
      WHERE 1=1 ${dateFilter}
    `);

    // Mensagens por direção
    const directionResult = await query(`
      SELECT 
        direction,
        COUNT(*) as count
      FROM whatsapp_messages
      WHERE 1=1 ${dateFilter}
      GROUP BY direction
    `);

    // Contatos mais ativos
    const activeContactsResult = await query(`
      SELECT 
        wc.name,
        wc.phone,
        COUNT(wm.id) as message_count
      FROM whatsapp_contacts wc
      LEFT JOIN whatsapp_messages wm ON wc.id = wm.contact_id
      WHERE 1=1 ${dateFilter}
      GROUP BY wc.id
      ORDER BY message_count DESC
      LIMIT 5
    `);

    const stats = {
      total_contacts: contactsResult.rows[0].total,
      total_messages: messagesResult.rows[0].total,
      messages_by_direction: directionResult.rows.reduce((acc, row) => {
        acc[row.direction] = row.count;
        return acc;
      }, {}),
      active_contacts: activeContactsResult.rows
    };

    res.json(stats);

  } catch (error) {
    next(error);
  }
});

// Status da conexão n8n
router.get('/status', authenticateToken, async (req, res, next) => {
  try {
    // Simular verificação de status da conexão n8n
    const status = {
      connected: true,
      last_sync: new Date().toISOString(),
      webhook_url: process.env.N8N_WEBHOOK_URL || 'https://your-n8n-instance.com/webhook/whatsapp',
      platform: 'whatsapp',
      features: [
        'send_message',
        'receive_message',
        'contact_sync',
        'message_history'
      ]
    };

    res.json(status);

  } catch (error) {
    next(error);
  }
});

module.exports = router;

