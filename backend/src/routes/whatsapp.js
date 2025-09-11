const express = require('express');
const { query } = require('../config/database-adapter');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Webhook para receber mensagens do n8n
router.post('/webhook', async (req, res, next) => {
  try {
    const {
      contact_id,
      contact_name,
      contact_phone,
      message,
      message_type = 'text',
      timestamp,
      platform = 'whatsapp',
      direction = 'inbound', // 'inbound' ou 'outbound'
      status = 'received'
    } = req.body;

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
    let contactResult = await query(`
      SELECT id FROM whatsapp_contacts WHERE phone = ?
    `, [contact_phone]);

    let contactDbId;
    if (contactResult.rows.length === 0) {
      // Criar novo contato
      const newContactResult = await query(`
        INSERT INTO whatsapp_contacts (name, phone, platform, created_at)
        VALUES (?, ?, ?, datetime('now'))
      `, [contact_name || 'Contato', contact_phone, platform]);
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
    `, [message, timestamp || new Date().toISOString(), contactDbId]);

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

// Enviar mensagem via n8n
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

    // Simular envio para n8n (implementar webhook real)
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

    // Aqui você faria a chamada real para o n8n
    console.log('Enviando para n8n:', n8nPayload);

    // Simular resposta do n8n
    const response = {
      success: true,
      message_id: Date.now().toString(),
      status: 'sent',
      n8n_response: 'Message queued for delivery'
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

