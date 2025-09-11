# Integração WhatsApp Web + n8n

## Visão Geral

Esta integração permite conectar o sistema JuriPlus ao WhatsApp Web através do n8n, criando um sistema completo de atendimento automatizado e gerenciamento de mensagens.

## Funcionalidades Implementadas

### 1. Chat Integrado ao WhatsApp Web
- **Interface de chat nativa** no sistema JuriPlus
- **Lista de contatos** sincronizada com WhatsApp
- **Envio e recebimento** de mensagens em tempo real
- **Status de conexão** com n8n
- **Indicadores visuais** de mensagens lidas/enviadas

### 2. API de Webhooks
- **Endpoint**: `POST /api/whatsapp/webhook`
- **Recebe mensagens** do n8n externo
- **Armazena histórico** de conversas
- **Sincroniza contatos** automaticamente

### 3. Automações via n8n
- **Respostas automáticas** baseadas em palavras-chave
- **Integração com agenda** para agendamentos
- **Notificações** de status de mensagens
- **Fluxos personalizáveis** no n8n

## Configuração

### 1. Banco de Dados
Execute o script para criar as tabelas necessárias:

```bash
cd backend
node setup-whatsapp.js
```

### 2. Variáveis de Ambiente
Adicione ao seu `.env`:

```env
# n8n Configuration
N8N_WEBHOOK_URL=https://your-n8n-instance.com/webhook/whatsapp
N8N_API_KEY=your-api-key-here
```

### 3. Configuração do n8n

#### Webhook de Entrada
Configure um webhook no n8n com a URL:
```
https://your-jurplus-instance.com/api/whatsapp/webhook
```

#### Payload de Entrada
```json
{
  "contact_id": "optional-contact-id",
  "contact_name": "Nome do Cliente",
  "contact_phone": "+5511999999999",
  "message": "Mensagem recebida",
  "message_type": "text",
  "timestamp": "2024-01-15T10:30:00Z",
  "platform": "whatsapp",
  "direction": "inbound",
  "status": "received"
}
```

#### Payload de Saída
```json
{
  "action": "send_message",
  "contact_phone": "+5511999999999",
  "contact_name": "Nome do Cliente",
  "message": "Mensagem a ser enviada",
  "message_type": "text",
  "platform": "whatsapp",
  "timestamp": "2024-01-15T10:30:00Z",
  "user_id": "user-id"
}
```

## Estrutura do Banco de Dados

### Tabelas Criadas

#### `whatsapp_contacts`
- Armazena informações dos contatos
- Sincronização automática com mensagens recebidas

#### `whatsapp_messages`
- Histórico completo de mensagens
- Suporte a diferentes tipos de mensagem
- Rastreamento de status (enviada, entregue, lida)

#### `n8n_config`
- Configurações de conexão com n8n
- URLs de webhook e chaves de API

#### `automations`
- Regras de automação
- Triggers e ações configuráveis

## Endpoints da API

### WhatsApp
- `GET /api/whatsapp/contacts` - Listar contatos
- `GET /api/whatsapp/contacts/:id/messages` - Mensagens de um contato
- `POST /api/whatsapp/send` - Enviar mensagem
- `GET /api/whatsapp/stats` - Estatísticas
- `GET /api/whatsapp/status` - Status da conexão
- `POST /api/whatsapp/webhook` - Webhook para n8n

### Agenda (n8n)
- `POST /api/agenda/n8n-webhook` - Webhook para agendamentos
- `GET /api/agenda/horarios-livres` - Horários disponíveis

## Fluxo de Funcionamento

### 1. Recebimento de Mensagem
1. Cliente envia mensagem no WhatsApp
2. n8n captura a mensagem via API do WhatsApp
3. n8n envia para webhook do JuriPlus
4. Sistema armazena mensagem e atualiza contato
5. Interface atualiza em tempo real

### 2. Envio de Mensagem
1. Usuário digita mensagem na interface
2. Sistema envia para n8n via API
3. n8n processa e envia via WhatsApp
4. Status é atualizado na interface

### 3. Automações
1. n8n detecta palavras-chave nas mensagens
2. Executa automações configuradas
3. Envia respostas automáticas
4. Atualiza status no sistema

## Exemplos de Uso

### Resposta Automática de Boas-vindas
```json
{
  "trigger_conditions": {
    "keywords": ["oi", "olá", "bom dia"]
  },
  "actions": {
    "type": "send_message",
    "message": "Olá! Como posso ajudá-lo(a) hoje?"
  }
}
```

### Agendamento Automático
```json
{
  "trigger_conditions": {
    "keywords": ["agendar", "consulta", "marcar"]
  },
  "actions": {
    "type": "send_message",
    "message": "Perfeito! Vou verificar nossa agenda e retornar com os horários disponíveis."
  }
}
```

## Interface do Usuário

### Página de Atendimentos
- **Aba WhatsApp Chat**: Interface de chat integrada
- **Aba Chatwoot**: Mantém integração existente
- **Aba Controle n8n**: Gerenciamento de agendamentos

### Funcionalidades da Interface
- Lista de contatos com status online/offline
- Histórico de mensagens por contato
- Indicadores de status de mensagens
- Botões de ação rápida (ligar, WhatsApp Web)
- Conexão com n8n em tempo real

## Monitoramento

### Logs
- Todas as mensagens são logadas
- Status de conexão com n8n
- Erros de sincronização

### Métricas
- Total de contatos
- Mensagens por direção (entrada/saída)
- Contatos mais ativos
- Taxa de resposta

## Segurança

### Autenticação
- Tokens JWT para API
- Validação de webhooks
- Rate limiting

### Privacidade
- Dados criptografados em trânsito
- Armazenamento seguro de mensagens
- Conformidade com LGPD

## Troubleshooting

### Problemas Comuns

1. **Conexão com n8n falha**
   - Verificar URL do webhook
   - Validar chave de API
   - Testar conectividade

2. **Mensagens não chegam**
   - Verificar configuração do webhook
   - Validar payload JSON
   - Conferir logs de erro

3. **Interface não atualiza**
   - Verificar conexão WebSocket
   - Recarregar página
   - Limpar cache do navegador

## Próximos Passos

1. **Implementar WebSocket** para atualizações em tempo real
2. **Adicionar suporte a mídia** (imagens, documentos)
3. **Criar dashboard de métricas** avançado
4. **Implementar templates** de mensagem
5. **Adicionar integração** com outros canais (Telegram, etc.)

## Suporte

Para dúvidas ou problemas:
1. Verificar logs do sistema
2. Testar endpoints da API
3. Validar configuração do n8n
4. Consultar documentação da API

