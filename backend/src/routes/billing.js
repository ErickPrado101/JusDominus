const express = require('express');
const { randomUUID } = require('crypto');
const PDFDocument = require('pdfkit');
const router = express.Router();

// memória volátil para faturas
let invoices = [];

// Listagem com filtros e paginação
// Query params: page=1, limit=10, status=open|paid|all, search=string, from=ISO, to=ISO
router.get('/invoices', (req, res) => {
  const page = parseInt(req.query.page || '1', 10) || 1;
  const limit = Math.min(parseInt(req.query.limit || '10', 10) || 10, 100);
  const status = (req.query.status || 'all').toString();
  const search = (req.query.search || '').toString().toLowerCase();
  const from = req.query.from ? new Date(req.query.from) : null;
  const to = req.query.to ? new Date(req.query.to) : null;

  let filtered = invoices.slice();
  if (status === 'open' || status === 'paid') {
    filtered = filtered.filter(i => i.status === status);
  }
  if (search) {
    filtered = filtered.filter(i => i.customer.toLowerCase().includes(search) || (i.description || '').toLowerCase().includes(search));
  }
  if (from) {
    filtered = filtered.filter(i => new Date(i.created_at) >= from);
  }
  if (to) {
    filtered = filtered.filter(i => new Date(i.created_at) <= to);
  }

  const total = filtered.length;
  const start = (page - 1) * limit;
  const items = filtered.slice(start, start + limit);

  res.json({
    invoices: items,
    pagination: {
      page,
      limit,
      total,
      total_pages: Math.max(1, Math.ceil(total / limit)),
    }
  });
});

router.post('/invoices', (req, res) => {
  const { customer, amount, description } = req.body || {};
  if (!customer || !amount) {
    return res.status(400).json({ error: 'Campos obrigatórios: customer, amount' });
  }
  const invoice = {
    id: randomUUID(),
    customer,
    amount,
    description: description || '',
    status: 'open',
    created_at: new Date().toISOString(),
  };
  invoices.push(invoice);
  res.status(201).json({ invoice });
});

router.post('/invoices/:id/pay', (req, res) => {
  const { id } = req.params;
  const found = invoices.find((i) => i.id === id);
  if (!found) return res.status(404).json({ error: 'Fatura não encontrada' });
  found.status = 'paid';
  res.json({ invoice: found });
});

// Resumo para gráfico de recebíveis por dia (últimos N dias)
// Query: days=7|30 (default 7)
router.get('/summary', (req, res) => {
  const days = Math.min(parseInt(req.query.days || '7', 10) || 7, 90);
  const now = new Date();
  const start = new Date(now);
  start.setDate(now.getDate() - (days - 1));

  // construir buckets por dia
  const buckets = new Map();
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    buckets.set(key, { date: key, open: 0, paid: 0 });
  }

  invoices.forEach(inv => {
    const key = new Date(inv.created_at).toISOString().slice(0, 10);
    if (buckets.has(key)) {
      const b = buckets.get(key);
      if (inv.status === 'paid') {
        b.paid += Number(inv.amount) || 0;
      } else {
        b.open += Number(inv.amount) || 0;
      }
    }
  });

  const data = Array.from(buckets.values());
  res.json({ days, data });
});

// Exportação PDF das faturas filtradas (mesmos filtros da listagem)
router.get('/invoices.pdf', (req, res) => {
  const status = (req.query.status || 'all').toString();
  const search = (req.query.search || '').toString().toLowerCase();
  const from = req.query.from ? new Date(req.query.from) : null;
  const to = req.query.to ? new Date(req.query.to) : null;

  let filtered = invoices.slice();
  if (status === 'open' || status === 'paid') {
    filtered = filtered.filter(i => i.status === status);
  }
  if (search) {
    filtered = filtered.filter(i => i.customer.toLowerCase().includes(search) || (i.description || '').toLowerCase().includes(search));
  }
  if (from) {
    filtered = filtered.filter(i => new Date(i.created_at) >= from);
  }
  if (to) {
    filtered = filtered.filter(i => new Date(i.created_at) <= to);
  }

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'inline; filename="faturas.pdf"');
  const doc = new PDFDocument({ margin: 40 });
  doc.pipe(res);
  doc.fontSize(16).text('Relatório de Faturas (Simulado)', { underline: true });
  doc.moveDown();
  doc.fontSize(10).text(`Total: ${filtered.length}`);
  doc.moveDown();
  // Cabeçalho
  doc.fontSize(11).text('Cliente', 40, doc.y, { continued: true, width: 180 });
  doc.text('Valor (R$)', 220, undefined, { continued: true, width: 80 });
  doc.text('Status', 300, undefined, { continued: true, width: 80 });
  doc.text('Data', 380, undefined, { width: 140 });
  doc.moveTo(40, doc.y + 2).lineTo(550, doc.y + 2).stroke();
  doc.moveDown(0.5);

  filtered.forEach(inv => {
    doc.fontSize(10).text(inv.customer, 40, doc.y, { continued: true, width: 180 });
    doc.text(inv.amount.toFixed(2), 220, undefined, { continued: true, width: 80 });
    doc.text(inv.status === 'paid' ? 'Pago' : 'Em aberto', 300, undefined, { continued: true, width: 80 });
    doc.text(new Date(inv.created_at).toLocaleDateString(), 380, undefined, { width: 140 });
  });
  doc.end();
});

module.exports = router;


