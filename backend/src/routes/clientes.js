const express = require('express');
const Joi = require('joi');
const { query } = require('../config/database-adapter');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Schema de validação para cliente
const clienteSchema = Joi.object({
  nome: Joi.string().min(2).required(),
  email: Joi.string().email().optional(),
  telefone: Joi.string().optional(),
  tipo_pessoa: Joi.string().valid('fisica', 'juridica').required(),
  endereco: Joi.object().optional(),
  observacoes: Joi.string().optional()
});

// Listar clientes
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const { page = 1, limit = 50, search } = req.query;

    let baseQuery = `
      SELECT 
        id, name as nome, email, telefone, tipo_pessoa, endereco, observacoes, created_at, updated_at
      FROM clientes
      WHERE 1=1
    `;

    const params = [];

    if (search) {
      baseQuery += ` AND (nome LIKE ? OR email LIKE ? OR telefone LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    baseQuery += ` ORDER BY created_at DESC`;

    const offset = (page - 1) * limit;
    baseQuery += ` LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const result = await query(baseQuery, params);

    // Total
    let countQuery = `SELECT COUNT(*) as total FROM clientes WHERE 1=1`;
    const countParams = params.slice(0, -2); // Remove LIMIT e OFFSET

    if (search) {
      countQuery += ` AND (nome LIKE ? OR email LIKE ? OR telefone LIKE ?)`;
    }

    const countResult = await query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].total);

    res.json({
      data: result.rows,
      pagination: {
        current_page: parseInt(page),
        total_pages: Math.ceil(total / limit),
        total_items: total,
        items_per_page: parseInt(limit)
      }
    });

  } catch (error) {
    next(error);
  }
});

// Buscar cliente por ID
router.get('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await query(`
      SELECT 
        c.id,
        c.name as nome,
        c.email,
        c.telefone,
        c.tipo_pessoa,
        c.endereco,
        c.observacoes,
        c.created_at,
        c.updated_at,
        COUNT(a.id) as total_atendimentos,
        MAX(a.data_agendamento) as ultimo_atendimento
      FROM clientes c
      LEFT JOIN atendimentos a ON c.id = a.cliente_id
      WHERE c.id = ?
      GROUP BY c.id
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Cliente não encontrado' });
    }

    // Buscar histórico de atendimentos
    const atendimentosResult = await query(`
      SELECT 
        a.*,
        u.name as advogado_nome
      FROM atendimentos a
      LEFT JOIN users u ON a.advogado_id = u.id
      WHERE a.cliente_id = ?
      ORDER BY a.data_agendamento DESC
      LIMIT 10
    `, [id]);

    const cliente = {
      ...result.rows[0],
      historico_atendimentos: atendimentosResult.rows
    };

    res.json(cliente);

  } catch (error) {
    next(error);
  }
});

// Criar cliente (admin/escritorio)
router.post('/', authenticateToken, authorizeRoles('admin', 'escritorio'), async (req, res, next) => {
  try {
    const { error, value } = clienteSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: 'Dados inválidos', details: error.details.map(d => d.message) });
    }

    const { nome, email, telefone, tipo_pessoa, endereco, observacoes } = value;

    const result = await query(`
      INSERT INTO clientes (name, email, telefone, tipo_pessoa, endereco, observacoes, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [nome, email, telefone, tipo_pessoa, JSON.stringify(endereco), observacoes, req.user.id]);

    const clienteId = result.lastID;
    
    // Buscar o cliente criado
    const clienteResult = await query(`
      SELECT * FROM clientes WHERE id = ?
    `, [clienteId]);

    res.status(201).json({ message: 'Cliente criado com sucesso', cliente: clienteResult.rows[0] });

  } catch (error) {
    next(error);
  }
});

// Atualizar cliente (admin/escritorio)
router.put('/:id', authenticateToken, authorizeRoles('admin', 'escritorio'), async (req, res, next) => {
  try {
    const { id } = req.params;

    const schema = Joi.object({
      nome: Joi.string().min(2).optional(),
      email: Joi.string().email().optional(),
      telefone: Joi.string().optional(),
      tipo_pessoa: Joi.string().valid('fisica', 'juridica').optional(),
      endereco: Joi.object().optional(),
      observacoes: Joi.string().optional()
    });

    const { error, value } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: 'Dados inválidos', details: error.details.map(d => d.message) });
    }

    // Verificar se cliente existe
    const exists = await query('SELECT id FROM clientes WHERE id = ?', [id]);
    if (exists.rows.length === 0) {
      return res.status(404).json({ error: 'Cliente não encontrado' });
    }

    const updates = [];
    const values = [];

    Object.entries(value).forEach(([key, val]) => {
      if (val !== undefined) {
        if (key === 'endereco') {
          updates.push(`${key} = ?`);
          values.push(JSON.stringify(val));
        } else {
          const column = key === 'nome' ? 'name' : key;
          updates.push(`${column} = ?`);
          values.push(val);
        }
      }
    });

    if (updates.length === 0) {
      return res.status(400).json({ error: 'Nenhum campo para atualizar' });
    }

    values.push(id);

    const updateQuery = `
      UPDATE clientes SET ${updates.join(', ')}, updated_at = datetime('now')
      WHERE id = ?
    `;

    await query(updateQuery, values);
    
    // Buscar o cliente atualizado
    const clienteResult = await query('SELECT * FROM clientes WHERE id = ?', [id]);

    res.json({ message: 'Cliente atualizado com sucesso', cliente: clienteResult.rows[0] });

  } catch (error) {
    next(error);
  }
});

// Deletar cliente (admin)
router.delete('/:id', authenticateToken, authorizeRoles('admin'), async (req, res, next) => {
  try {
    const { id } = req.params;
    
    // Verificar se cliente existe
    const exists = await query('SELECT id FROM clientes WHERE id = ?', [id]);
    if (exists.rows.length === 0) {
      return res.status(404).json({ error: 'Cliente não encontrado' });
    }
    
    // Deletar cliente
    await query('DELETE FROM clientes WHERE id = ?', [id]);
    
    res.json({ message: 'Cliente deletado com sucesso' });
  } catch (error) {
    next(error);
  }
});

// Buscar clientes para autocomplete
router.get('/search/autocomplete', authenticateToken, async (req, res, next) => {
  try {
    const { q = '', limit = 10 } = req.query;

    if (q.length < 2) {
      return res.json([]);
    }

    const result = await query(`
      SELECT id, name, telefone, email
      FROM clientes
      WHERE name LIKE ? OR telefone LIKE ? OR email LIKE ?
      ORDER BY name ASC
      LIMIT ?
    `, [`%${q}%`, `%${q}%`, `%${q}%`, limit]);

    res.json(result.rows);

  } catch (error) {
    next(error);
  }
});

// Estatísticas de clientes
router.get('/stats/overview', authenticateToken, async (req, res, next) => {
  try {
    const stats = await query(`
      SELECT 
        COUNT(*) as total_clientes,
        COUNT(CASE WHEN tipo_pessoa = 'fisica' THEN 1 END) as pessoas_fisicas,
        COUNT(CASE WHEN tipo_pessoa = 'juridica' THEN 1 END) as pessoas_juridicas,
        COUNT(CASE WHEN created_at >= datetime('now','-30 days') THEN 1 END) as novos_mes,
        COUNT(CASE WHEN created_at >= datetime('now','-7 days') THEN 1 END) as novos_semana
      FROM clientes
    `);

    // Clientes mais ativos
    const ativosResult = await query(`
      SELECT 
        c.id,
        c.name,
        COUNT(a.id) as total_atendimentos
      FROM clientes c
      INNER JOIN atendimentos a ON c.id = a.cliente_id
      GROUP BY c.id, c.name
      ORDER BY total_atendimentos DESC
      LIMIT 5
    `);

    res.json({
      ...stats.rows[0],
      clientes_mais_ativos: ativosResult.rows
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;
