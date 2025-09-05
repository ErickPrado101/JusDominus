const express = require('express');
const router = express.Router();

// Simulação de integração via n8n: webhooks mock
router.post('/webhook/inbound', (req, res) => {
  // Apenas ecoa payload para teste
  const payload = req.body || {};
  res.json({ received: true, payload });
});

// Envio simulado de mensagem WhatsApp (fluxo n8n)
router.post('/send', async (req, res) => {
  const { to, message } = req.body || {};
  if (!to || !message) {
    return res.status(400).json({ error: 'Parâmetros "to" e "message" são obrigatórios' });
  }
  // Aqui chamaríamos o n8n (HTTP Request Node). Simulação:
  res.json({ status: 'queued', to, message, id: Math.random().toString(36).slice(2) });
});

module.exports = router;


