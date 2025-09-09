const express = require('express');
const Joi = require('joi');
const { query } = require('../config/database-adapter');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

async function ensureTable() {
  await query(`
    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer TEXT NOT NULL,
      amount REAL NOT NULL,
      description TEXT,
      status TEXT NOT NULL DEFAULT 'open',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      paid_at DATETIME
    )
  `, []);
}

const createSchema = Joi.object({
  customer: Joi.string().min(1).required(),
  amount: Joi.number().positive().required(),
  description: Joi.string().allow('').optional(),
});

// Listar faturas
router.get('/invoices', authenticateToken, async (req, res, next) => {
  try {
    await ensureTable();
    const { page = 1, limit = 50, status = 'all', search = '' } = req.query;
    const offset = (page - 1) * limit;
    let base = `SELECT * FROM invoices WHERE 1=1`;
    const params = [];
    if (status !== 'all') { base += ` AND status = ?`; params.push(status); }
    if (search) { base += ` AND (customer LIKE ? OR description LIKE ?)`; params.push(`%${search}%`, `%${search}%`); }
    const rowsRes = await query(`${base} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
    const countRes = await query(`SELECT COUNT(*) as total FROM invoices WHERE 1=1 ${status !== 'all' ? ' AND status = ?' : ''} ${search ? ' AND (customer LIKE ? OR description LIKE ?)' : ''}`, params);
    res.json({ invoices: rowsRes.rows, pagination: { total: countRes.rows[0].total, page: Number(page), limit: Number(limit) } });
  } catch (err) { next(err); }
});

// Criar fatura
router.post('/invoices', authenticateToken, async (req, res, next) => {
  try {
    await ensureTable();
    const { error, value } = createSchema.validate(req.body);
    if (error) return res.status(400).json({ error: 'Dados inválidos', details: error.details.map(d => d.message) });
    const { customer, amount, description } = value;
    await query(`INSERT INTO invoices (customer, amount, description, status) VALUES (?, ?, ?, 'open')`, [customer, amount, description || '']);
    const created = await query(`SELECT * FROM invoices ORDER BY id DESC LIMIT 1`, []);
    res.status(201).json({ invoice: created.rows[0] });
  } catch (err) { next(err); }
});

// Pagar fatura
router.post('/invoices/:id/pay', authenticateToken, async (req, res, next) => {
  try {
    await ensureTable();
    const { id } = req.params;
    const found = await query(`SELECT * FROM invoices WHERE id = ?`, [id]);
    if (found.rows.length === 0) return res.status(404).json({ error: 'Fatura não encontrada' });
    await query(`UPDATE invoices SET status = 'paid', paid_at = CURRENT_TIMESTAMP WHERE id = ?`, [id]);
    const updated = await query(`SELECT * FROM invoices WHERE id = ?`, [id]);
    res.json({ invoice: updated.rows[0] });
  } catch (err) { next(err); }
});

// Excluir fatura
router.delete('/invoices/:id', authenticateToken, async (req, res, next) => {
  try {
    await ensureTable();
    const { id } = req.params;
    const found = await query(`SELECT id FROM invoices WHERE id = ?`, [id]);
    if (found.rows.length === 0) return res.status(404).json({ error: 'Fatura não encontrada' });
    await query(`DELETE FROM invoices WHERE id = ?`, [id]);
    res.json({ message: 'Fatura excluída' });
  } catch (err) { next(err); }
});

// Resumo simples
router.get('/summary', authenticateToken, async (req, res, next) => {
  try {
    await ensureTable();
    const open = await query(`SELECT COUNT(*) as count, COALESCE(SUM(amount),0) as total FROM invoices WHERE status = 'open'`, []);
    const paid = await query(`SELECT COUNT(*) as count, COALESCE(SUM(amount),0) as total FROM invoices WHERE status = 'paid'`, []);
    res.json({ data: [
      { status: 'open', count: Number(open.rows[0].count), total: Number(open.rows[0].total) },
      { status: 'paid', count: Number(paid.rows[0].count), total: Number(paid.rows[0].total) },
    ]});
  } catch (err) { next(err); }
});

module.exports = router;


