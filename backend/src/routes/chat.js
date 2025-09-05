const { randomUUID } = require('crypto');
const express = require('express');
const router = express.Router();

// memória volátil
let messages = [];

router.get('/messages', (req, res) => {
  res.json({ messages });
});

router.post('/messages', (req, res) => {
  const { text } = req.body || {};
  if (!text || typeof text !== 'string') {
    return res.status(400).json({ error: 'Texto inválido' });
  }
  const userMsg = {
    id: randomUUID(),
    role: 'user',
    text,
    timestamp: new Date().toISOString(),
  };
  messages.push(userMsg);

  // resposta automática simulada
  const agentMsg = {
    id: randomUUID(),
    role: 'agent',
    text: `Recebido: "${text}". Em que posso ajudar?`,
    timestamp: new Date().toISOString(),
  };
  messages.push(agentMsg);

  // manter apenas últimas 100
  if (messages.length > 100) {
    messages = messages.slice(-100);
  }
  res.json({ messages });
});

module.exports = router;


