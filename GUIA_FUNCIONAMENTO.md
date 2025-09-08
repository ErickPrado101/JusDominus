# 🎯 Guia Completo - Como Rodar o JuriPlus do Zero

## 🚀 Instalação e Execução Passo a Passo

### ⚡ Resumo Rápido (Para quem tem pressa)

```bash
# 1. Instalar dependências
npm install
cd backend && npm install && cd ..

# 2. Configurar banco
cd backend && node src/setup/setup-database.js && node src/setup/seed.js && cd ..

# 3. Executar (2 terminais)
# Terminal 1: cd backend && npm start
# Terminal 2: npm run dev

# 4. Acessar
# Frontend: http://localhost:8080
# Login: dominus@gmail.com / Dominus123
```

**Se der erro de porta, use**: `PORT=3008 npm start` no backend

---

## 📋 Pré-requisitos Obrigatórios

### 1. **Node.js** (versão 16 ou superior)
- [Download oficial](https://nodejs.org/)
- Verificar instalação: `node --version`

### 2. **npm** (vem automaticamente com Node.js)
- Verificar instalação: `npm --version`

### 3. **Git** (para clonar o repositório)
- [Download oficial](https://git-scm.com/)
- Verificar instalação: `git --version`

---

## 📥 Instalação Passo a Passo

### **Passo 1: Clonar o Repositório**
```bash
# Clone o repositório
git clone <url-do-repositorio>
cd JuriPlus
```

### **Passo 2: Instalar Dependências do Frontend**
```bash
# Na pasta raiz do projeto (JuriPlus/)
npm install
```

### **Passo 3: Instalar Dependências do Backend**
```bash
# Entrar na pasta backend
cd backend
npm install
# Voltar para a pasta raiz
cd ..
```

### **Passo 4: Configurar Banco de Dados**
```bash
# Entrar na pasta backend
cd backend

# Criar banco de dados
node src/setup/setup-database.js

# Criar usuário de demonstração e dados de exemplo
node src/setup/seed.js

# Voltar para a pasta raiz
cd ..
```

---

## 🚀 Executando o Projeto

### **Método Recomendado: Dois Terminais**

**🔧 Terminal 1 - Backend (API):**
```bash
# Entrar na pasta backend
cd backend

# Iniciar o servidor
npm start
```

**Se der erro de porta ocupada, use:**
```bash
# Usar porta alternativa
PORT=3008 npm start
# ou
PORT=3009 node src/server.js
```

**🎨 Terminal 2 - Frontend (Interface):**
```bash
# Na pasta raiz do projeto (JuriPlus/)
npm run dev
```

### **✅ Verificar se Está Funcionando**

1. **Backend**: Deve aparecer mensagem como:
   ```
   🚀 Servidor rodando na porta 3001
   📦 SQLite disponível - usando banco local
   ```

2. **Frontend**: Deve aparecer mensagem como:
   ```
   Local:   http://localhost:8080/
   Network: http://192.168.x.x:8080/
   ```

### **🌐 URLs de Acesso**
- **Frontend**: `http://localhost:8080`
- **Backend API**: `http://localhost:3001/api`
- **Health Check**: `http://localhost:3001/health`

### **🔐 Credenciais de Teste**
- **Email**: `dominus@gmail.com`
- **Senha**: `Dominus123`
- **Role**: Admin

---

## ✅ Teste Passo a Passo

### **1. Testar Backend (API)**
```bash
# Abrir um novo terminal e testar:
curl http://localhost:3001/health
# Deve retornar: {"status": "OK", "message": "Servidor funcionando"}

# Testar login
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "dominus@gmail.com", "password": "Dominus123"}'
# Deve retornar um token JWT
```

### **2. Testar Frontend (Interface)**
1. **Acesse**: `http://localhost:8080`
2. **Faça login** com:
   - Email: `dominus@gmail.com`
   - Senha: `Dominus123`
3. **Navegue pelas páginas**:
   - ✅ Dashboard (métricas e gráficos)
   - ✅ CRM (kanban com leads)
   - ✅ Clientes (lista e formulários)
   - ✅ Agenda (calendário e agendamentos)

### **3. Testar Funcionalidades Principais**

**🎯 CRM (Drag & Drop):**
1. Vá para a página CRM
2. Clique em "Novo Lead"
3. Preencha o formulário
4. Arraste o lead entre as colunas
5. ✅ Lead deve mover e status deve atualizar

**👥 Clientes (CRUD):**
1. Vá para a página Clientes
2. Clique em "Novo Cliente"
3. Preencha os campos obrigatórios
4. Clique em "Cadastrar Cliente"
5. ✅ Cliente deve aparecer na lista
6. Teste "Editar" e "Excluir"

**📅 Agenda:**
1. Vá para a página Agenda
2. Clique em "Novo Agendamento"
3. Preencha os campos
4. Clique em "Criar Agendamento"
5. ✅ Agendamento deve aparecer na agenda

---

## 🛠️ Solução de Problemas Comuns

### **❌ Problema: Backend não inicia (EADDRINUSE)**

**Sintoma**: Erro "address already in use :::3001"

**Solução 1 - Usar porta alternativa:**
```bash
cd backend
PORT=3008 npm start
# ou
PORT=3009 node src/server.js
```

**Solução 2 - Liberar a porta:**
```bash
# Verificar qual processo está usando a porta
netstat -an | grep :3001
# ou
lsof -i :3001

# Matar o processo (substitua PID pelo número do processo)
kill -9 PID_DO_PROCESSO
```

### **❌ Problema: Erro de CORS**

**Sintoma**: "Access to fetch at 'http://localhost:3001' has been blocked by CORS policy"

**Soluções:**
1. **Verificar se o frontend está na porta 8080**
2. **Limpar cache do navegador**: Ctrl+F5 ou Cmd+Shift+R
3. **Verificar configuração CORS** no arquivo `backend/src/server.js`

### **❌ Problema: Banco de dados não conecta**

**Sintoma**: Erro "SQLite database not found" ou "database is locked"

**Solução:**
```bash
cd backend
# Fazer backup do banco atual
cp data/juriplus.db data/juriplus.db.backup

# Recriar banco
rm data/juriplus.db
node src/setup/setup-database.js
node src/setup/seed.js
```

### **❌ Problema: Usuário não consegue fazer login**

**Sintoma**: "Credenciais inválidas" mesmo com email/senha corretos

**Solução:**
```bash
cd backend
# Recriar usuário de demonstração
node src/setup/seed.js
```

### **❌ Problema: Dependências não instalam**

**Sintoma**: Erro "npm ERR!" ou "Cannot find module"

**Solução:**
```bash
# Limpar cache e reinstalar
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

### **❌ Problema: Frontend não carrega**

**Sintoma**: Página em branco ou erro 404

**Soluções:**
1. **Verificar se o frontend está rodando**: `npm run dev`
2. **Verificar se está na porta 8080**: `http://localhost:8080`
3. **Verificar console do navegador** para erros JavaScript
4. **Reinstalar dependências**:
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```

---

## 🔧 Configurações Avançadas

### **Variáveis de Ambiente**
```bash
# backend/.env
NODE_ENV=development
PORT=3001
FRONTEND_URL=http://localhost:8080
JWT_SECRET=sua_chave_secreta_super_segura_aqui_123456
JWT_EXPIRE=7d
```

### **Portas Alternativas**
Se a porta 3001 estiver ocupada, use:
- **3002**: `PORT=3002 npm start`
- **3008**: `PORT=3008 npm start`
- **3009**: `PORT=3009 npm start`

---

## 📋 Checklist Final - Verificar se Está Funcionando

**✅ Backend:**
- [ ] Terminal mostra "Servidor rodando na porta 3001"
- [ ] `curl http://localhost:3001/health` retorna OK
- [ ] Login via API retorna token JWT

**✅ Frontend:**
- [ ] Terminal mostra "Local: http://localhost:8080"
- [ ] Página carrega sem erros
- [ ] Login funciona com dominus@gmail.com / Dominus123

**✅ Funcionalidades:**
- [ ] Dashboard mostra métricas
- [ ] CRM permite criar e mover leads
- [ ] Clientes permite criar/editar/excluir
- [ ] Agenda permite criar agendamentos

**🎉 Se todos os itens estão marcados, o sistema está funcionando perfeitamente!**

---

## 📁 Estrutura do Projeto

```
JuriPlus/
├── src/                    # Frontend (React + TypeScript)
│   ├── components/        # Componentes React reutilizáveis
│   ├── pages/             # Páginas da aplicação
│   │   ├── Dashboard.tsx  # Página principal com métricas
│   │   ├── CRM.tsx        # Gestão de leads (Kanban)
│   │   ├── Clientes.tsx   # Gestão de clientes
│   │   └── Agenda.tsx     # Calendário e agendamentos
│   ├── contexts/          # Contextos (Auth, Settings)
│   ├── lib/               # Utilitários e API client
│   └── types/             # Definições TypeScript
├── backend/               # Backend (Node.js + Express)
│   ├── src/               # Código fonte do backend
│   │   ├── routes/        # Rotas da API
│   │   │   ├── auth.js    # Autenticação
│   │   │   ├── crm.js     # Gestão de leads
│   │   │   ├── clientes.js # Gestão de clientes
│   │   │   └── agenda.js  # Agendamentos
│   │   ├── middleware/    # Middlewares (auth, CORS)
│   │   ├── config/        # Configurações (banco)
│   │   └── setup/         # Scripts de configuração
│   ├── data/              # Banco SQLite
│   └── .env               # Variáveis de ambiente
└── package.json           # Dependências do frontend
```

---

## 🎯 Comandos Úteis para Desenvolvimento

```bash
# Verificar versões
node --version
npm --version

# Ver processos rodando na porta
lsof -i :3001
# ou
netstat -tulpn | grep :3001

# Matar processo específico
kill -9 PID_DO_PROCESSO

# Backup do banco
cp backend/data/juriplus.db backend/data/juriplus.db.backup

# Limpar cache do npm
npm cache clean --force

# Reinstalar dependências
rm -rf node_modules package-lock.json
npm install
```

---

## 🎉 Resumo Final

### ✅ O que foi corrigido e está funcionando:

1. **🔧 Backend**: Todas as rotas corrigidas para SQLite
2. **🎨 Frontend**: Sem erros de linting ou TypeScript
3. **👥 Clientes**: CRUD completo (criar, editar, excluir)
4. **🎯 CRM**: Drag & drop entre colunas funcionando
5. **📅 Agenda**: Criação e edição de agendamentos
6. **🔐 Autenticação**: Login e sessão funcionando
7. **📱 Responsividade**: Mobile e desktop otimizados

### 🚀 Para rodar o projeto:

1. **Instalar dependências**: `npm install` e `cd backend && npm install`
2. **Configurar banco**: `cd backend && node src/setup/setup-database.js && node src/setup/seed.js`
3. **Executar**: Dois terminais (backend: `npm start`, frontend: `npm run dev`)
4. **Acessar**: `http://localhost:8080` com `dominus@gmail.com` / `Dominus123`

### 🛠️ Se der problema:

- **Porta ocupada**: Use `PORT=3008 npm start`
- **Banco corrompido**: Recrie com os scripts de setup
- **Dependências**: Limpe cache e reinstale

**🎯 Sistema 100% funcional e pronto para uso!**

---

*Guia atualizado em 2024 - Todas as funcionalidades principais estão operacionais*

### ✅ Teste Passo a Passo

#### **1. Testar Backend (API)**
```bash
# Abrir um novo terminal e testar:
curl http://localhost:3001/health
# Deve retornar: {"status": "OK", "message": "Servidor funcionando"}

# Testar login
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "dominus@gmail.com", "password": "Dominus123"}'
# Deve retornar um token JWT
```

#### **2. Testar Frontend (Interface)**
1. **Acesse**: `http://localhost:8080`
2. **Faça login** com:
   - Email: `dominus@gmail.com`
   - Senha: `Dominus123`
3. **Navegue pelas páginas**:
   - ✅ Dashboard (métricas e gráficos)
   - ✅ CRM (kanban com leads)
   - ✅ Clientes (lista e formulários)
   - ✅ Agenda (calendário e agendamentos)

#### **3. Testar Funcionalidades Principais**

**🎯 CRM (Drag & Drop):**
1. Vá para a página CRM
2. Clique em "Novo Lead"
3. Preencha o formulário
4. Arraste o lead entre as colunas
5. ✅ Lead deve mover e status deve atualizar

**👥 Clientes (CRUD):**
1. Vá para a página Clientes
2. Clique em "Novo Cliente"
3. Preencha os campos obrigatórios
4. Clique em "Cadastrar Cliente"
5. ✅ Cliente deve aparecer na lista
6. Teste "Editar" e "Excluir"

**📅 Agenda:**
1. Vá para a página Agenda
2. Clique em "Novo Agendamento"
3. Preencha os campos
4. Clique em "Criar Agendamento"
5. ✅ Agendamento deve aparecer na agenda

### 🛠️ Solução de Problemas Comuns

#### **❌ Problema: Backend não inicia (EADDRINUSE)**

**Sintoma**: Erro "address already in use :::3001"

**Solução 1 - Usar porta alternativa:**
```bash
cd backend
PORT=3008 npm start
# ou
PORT=3009 node src/server.js
```

**Solução 2 - Liberar a porta:**
```bash
# Verificar qual processo está usando a porta
netstat -an | grep :3001
# ou
lsof -i :3001

# Matar o processo (substitua PID pelo número do processo)
kill -9 PID_DO_PROCESSO
```

#### **❌ Problema: Erro de CORS**

**Sintoma**: "Access to fetch at 'http://localhost:3001' has been blocked by CORS policy"

**Soluções:**
1. **Verificar se o frontend está na porta 8080**
2. **Limpar cache do navegador**: Ctrl+F5 ou Cmd+Shift+R
3. **Verificar configuração CORS** no arquivo `backend/src/server.js`

#### **❌ Problema: Banco de dados não conecta**

**Sintoma**: Erro "SQLite database not found" ou "database is locked"

**Solução:**
```bash
cd backend
# Fazer backup do banco atual
cp data/juriplus.db data/juriplus.db.backup

# Recriar banco
rm data/juriplus.db
node src/setup/setup-database.js
node src/setup/seed.js
```

#### **❌ Problema: Usuário não consegue fazer login**

**Sintoma**: "Credenciais inválidas" mesmo com email/senha corretos

**Solução:**
```bash
cd backend
# Recriar usuário de demonstração
node src/setup/seed.js
```

#### **❌ Problema: Dependências não instalam**

**Sintoma**: Erro "npm ERR!" ou "Cannot find module"

**Solução:**
```bash
# Limpar cache e reinstalar
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

#### **❌ Problema: Frontend não carrega**

**Sintoma**: Página em branco ou erro 404

**Soluções:**
1. **Verificar se o frontend está rodando**: `npm run dev`
2. **Verificar se está na porta 8080**: `http://localhost:8080`
3. **Verificar console do navegador** para erros JavaScript
4. **Reinstalar dependências**:
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```

### 🔧 Configurações Avançadas

#### Variáveis de Ambiente
```bash
# backend/.env
NODE_ENV=development
PORT=3001
FRONTEND_URL=http://localhost:8080
JWT_SECRET=sua_chave_secreta_super_segura_aqui_123456
JWT_EXPIRE=7d
```

#### Portas Alternativas
Se a porta 3001 estiver ocupada, use:
- **3002**: `PORT=3002 npm start`
- **3008**: `PORT=3008 npm start`
- **3009**: `PORT=3009 npm start`

### 📋 Checklist Final - Verificar se Está Funcionando

**✅ Backend:**
- [ ] Terminal mostra "Servidor rodando na porta 3001"
- [ ] `curl http://localhost:3001/health` retorna OK
- [ ] Login via API retorna token JWT

**✅ Frontend:**
- [ ] Terminal mostra "Local: http://localhost:8080"
- [ ] Página carrega sem erros
- [ ] Login funciona com dominus@gmail.com / Dominus123

**✅ Funcionalidades:**
- [ ] Dashboard mostra métricas
- [ ] CRM permite criar e mover leads
- [ ] Clientes permite criar/editar/excluir
- [ ] Agenda permite criar agendamentos

**🎉 Se todos os itens estão marcados, o sistema está funcionando perfeitamente!**

---

## 🔧 Correções Implementadas (2024)

### ✅ Problemas Resolvidos
- **Clientes**: CRUD completo funcionando (criar, editar, excluir)
- **CRM**: Drag & drop entre colunas funcionando
- **Agenda**: Criação e edição de agendamentos funcionando
- **Backend**: Todas as rotas corrigidas para SQLite
- **Frontend**: Sem erros de linting ou TypeScript

### 🚀 Funcionalidades Testadas
- ✅ **Login/Autenticação**: Funcionando perfeitamente
- ✅ **Dashboard**: Métricas e gráficos atualizados
- ✅ **CRM Kanban**: Movimentação de leads por drag & drop
- ✅ **Gestão de Clientes**: Formulários completos
- ✅ **Agenda**: Criação e edição de compromissos
- ✅ **Responsividade**: Mobile e desktop otimizados

### 📁 Estrutura do Projeto

```
JuriPlus/
├── src/                    # Frontend (React + TypeScript)
│   ├── components/        # Componentes React reutilizáveis
│   ├── pages/             # Páginas da aplicação
│   │   ├── Dashboard.tsx  # Página principal com métricas
│   │   ├── CRM.tsx        # Gestão de leads (Kanban)
│   │   ├── Clientes.tsx   # Gestão de clientes
│   │   └── Agenda.tsx     # Calendário e agendamentos
│   ├── contexts/          # Contextos (Auth, Settings)
│   ├── lib/               # Utilitários e API client
│   └── types/             # Definições TypeScript
├── backend/               # Backend (Node.js + Express)
│   ├── src/               # Código fonte do backend
│   │   ├── routes/        # Rotas da API
│   │   │   ├── auth.js    # Autenticação
│   │   │   ├── crm.js     # Gestão de leads
│   │   │   ├── clientes.js # Gestão de clientes
│   │   │   └── agenda.js  # Agendamentos
│   │   ├── middleware/    # Middlewares (auth, CORS)
│   │   ├── config/        # Configurações (banco)
│   │   └── setup/         # Scripts de configuração
│   ├── data/              # Banco SQLite
│   └── .env               # Variáveis de ambiente
└── package.json           # Dependências do frontend
```

### 🎯 Comandos Úteis para Desenvolvimento

```bash
# Verificar versões
node --version
npm --version

# Ver processos rodando na porta
lsof -i :3001
# ou
netstat -tulpn | grep :3001

# Matar processo específico
kill -9 PID_DO_PROCESSO

# Backup do banco
cp backend/data/juriplus.db backend/data/juriplus.db.backup

# Limpar cache do npm
npm cache clean --force

# Reinstalar dependências
rm -rf node_modules package-lock.json
npm install
```



---

## 📋 Como Usar o Sistema

### 🏠 Dashboard Principal
O Dashboard é sua central de comando com todas as métricas importantes:

#### Filtros Disponíveis
- **"Esta Semana"**: Dados dos últimos 7 dias
- **"Este Mês"**: Dados dos últimos 30 dias

#### Cards de Estatísticas
1. **Leads Iniciados**: Total de leads captados no período
2. **Consultorias Agendadas**: Número de consultorias marcadas
3. **Taxa de Conversão**: Percentual de leads que viraram consultorias
4. **Próximas Consultorias**: Agendamentos para hoje e amanhã

#### Gráfico de Performance
- Mostra comparativo de leads vs consultorias
- Dados semanais: Por dia da semana
- Dados mensais: Por semana do mês

---

## 🎯 CRM - Gestão de Leads

### Adicionar Novo Lead
1. Clique no botão **"Novo Lead"** (canto superior direito)
2. Preencha o formulário completo:
   - **Nome Completo** (obrigatório)
   - **Telefone** (obrigatório) 
   - **Assunto** (obrigatório) - ex: "Divórcio consensual"
   - **Plataforma de Origem** (obrigatório) - WhatsApp, Instagram ou Site
   - **Descrição do Problema** (obrigatório) - **O que o cliente quer resolver**
   - **Observações** (opcional) - informações extras

3. Clique em **"Adicionar Lead"**
4. O lead aparece automaticamente na coluna "Novos Leads"

### Visualizar Detalhes do Lead
1. Clique em qualquer card de lead no Kanban
2. Modal abre com todas as informações:
   - Dados pessoais e contato
   - **Descrição completa do problema**
   - Data e hora de entrada
   - Observações adicionais

### Mover Lead no Funil
**No modal de detalhes**, na seção "Mover para":
1. **Em Contato**: Lead sendo qualificado
2. **Consultoria Marcada**: Agendamento confirmado  
3. **Concluído**: Atendimento finalizado

### Botões de Ação
- **"Editar"**: Para alterar informações do lead
- **"Agendar Consultoria"**: Para marcar atendimento

---

## 📱 Uso no Celular

### Navegação Mobile
- **Menu lateral**: Toque no ícone ☰ para abrir/fechar
- **Cards**: Empilhados verticalmente para melhor visualização

### CRM no Mobile  
- **Kanban**: Scroll horizontal para ver todas as colunas
- **Cards**: Otimizados para toque
- **Formulários**: Botões full-width e inputs adaptados

### Dashboard Mobile
- **Estatísticas**: Cards empilhados em coluna única
- **Gráficos**: Responsivos e tocáveis
- **Filtros**: Mantém funcionalidade completa

---

## 🔄 Fluxo Ideal de Uso

### 1. Início do Dia
1. Acesse o **Dashboard** para ver métricas do dia/semana
2. Verifique "Próximos Agendamentos"
3. Analise a taxa de conversão atual

### 2. Gestão de Leads
1. Vá para o **CRM** 
2. Adicione novos leads que chegaram
3. Mova leads entre os estágios conforme o progresso
4. **Sempre incluir descrição detalhada** do que o cliente quer

### 3. Qualificação
1. Clique nos leads da coluna "Novos Leads"
2. Leia a **descrição do problema** para entender a demanda
3. Mova para "Em Contato" após primeiro contato
4. Adicione observações importantes

### 4. Agendamento
1. Leads qualificados vão para "Consultoria Marcada"
2. Use o botão "Agendar Consultoria" 
3. Cliente fica aguardando atendimento

### 5. Finalização
1. Após a consultoria, mova para "Concluído"
2. **Métricas são atualizadas automaticamente**
3. Dashboard reflete os novos números

---

## 💡 Dicas de Produtividade

### Descrições Eficazes
- **Seja específico**: "Quer divórcio consensual com partilha de bens"
- **Inclua urgência**: "Processo trabalhista com prazo até sexta"
- **Mencione documentos**: "Tem toda documentação organizada"

### Organização do Funil
- **Novos Leads**: Máximo 2 dias antes de mover
- **Em Contato**: Máximo 5 dias para qualificar
- **Consultoria Marcada**: Agendar em até 7 dias
- **Concluído**: Mover imediatamente após atendimento

### Uso do Dashboard
- **Monitore diariamente** a taxa de conversão
- **Compare períodos** para identificar tendências  
- **Observe picos** nos gráficos para otimizar horários

---

## 🎨 Cores e Significados

### Plataformas
- **Verde**: WhatsApp - contato direto
- **Vermelho**: Instagram - rede social
- **Azul**: Site - canal oficial

### Status dos Cards
- **Azul claro**: Informações gerais
- **Verde**: Sucessos/Conversões
- **Amarelo**: Em andamento
- **Neutro**: Concluídos

---

## ⚡ Atalhos e Funcionalidades

### Responsividade Total
✅ Desktop, tablet e mobile otimizados
✅ Sidebar que colapsa automaticamente
✅ Scroll horizontal no Kanban mobile
✅ Formulários adaptados para touch

### Feedback Visual
✅ Animações suaves entre transições
✅ Badges de crescimento com indicadores
✅ Sombras e efeitos hover
✅ Gradientes nos botões principais

### Sistema de Cores
✅ Azul escuro (#1E40AF) - Cor primária profissional
✅ Roxo (#5B21B6) - Cor secundária moderna
✅ Gradientes harmoniosos em botões e cards
✅ Contraste adequado para acessibilidade

---

## 🛠️ Desenvolvimento e Debugging

### Logs do Backend
```bash
# Ver logs em tempo real
cd backend
npm run dev
# ou
node src/server.js
```

### Testando APIs
```bash
# Health check
curl http://localhost:3001/health

# Login
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "dominus@gmail.com", "password": "Dominus123"}'

# Usuário atual (com token)
curl -X GET http://localhost:3001/api/auth/me \
  -H "Authorization: Bearer SEU_TOKEN_AQUI"
```

### Variáveis de Ambiente
```bash
# backend/.env
NODE_ENV=development
PORT=3001
FRONTEND_URL=http://localhost:8080
JWT_SECRET=sua_chave_secreta_super_segura_aqui_123456
JWT_EXPIRE=7d
```

### Comandos Úteis
```bash
# Limpar cache do npm
npm cache clean --force

# Reinstalar dependências
rm -rf node_modules package-lock.json
npm install

# Verificar versões
node --version
npm --version
```

### Troubleshooting Avançado

#### Problema: "Cannot find module"
```bash
# Reinstalar dependências
cd backend
rm -rf node_modules package-lock.json
npm install
```

#### Problema: "EADDRINUSE" (porta em uso)
```bash
# Encontrar processo usando a porta
lsof -i :3001
# ou
netstat -tulpn | grep :3001

# Matar processo
kill -9 PID_DO_PROCESSO
```

#### Problema: Banco de dados corrompido
```bash
cd backend
# Backup do banco atual
cp data/juriplus.db data/juriplus.db.backup

# Recriar banco
rm data/juriplus.db
node src/setup/setup-database.js
node src/setup/seed.js
```

---

## 🎉 Resumo Final

### ✅ O que foi corrigido e está funcionando:

1. **🔧 Backend**: Todas as rotas corrigidas para SQLite
2. **🎨 Frontend**: Sem erros de linting ou TypeScript
3. **👥 Clientes**: CRUD completo (criar, editar, excluir)
4. **🎯 CRM**: Drag & drop entre colunas funcionando
5. **📅 Agenda**: Criação e edição de agendamentos
6. **🔐 Autenticação**: Login e sessão funcionando
7. **📱 Responsividade**: Mobile e desktop otimizados

### 🚀 Para rodar o projeto:

1. **Instalar dependências**: `npm install` e `cd backend && npm install`
2. **Configurar banco**: `cd backend && node src/setup/setup-database.js && node src/setup/seed.js`
3. **Executar**: Dois terminais (backend: `npm start`, frontend: `npm run dev`)
4. **Acessar**: `http://localhost:8080` com `dominus@gmail.com` / `Dominus123`

### 🛠️ Se der problema:

- **Porta ocupada**: Use `PORT=3008 npm start`
- **Banco corrompido**: Recrie com os scripts de setup
- **Dependências**: Limpe cache e reinstale

**🎯 Sistema 100% funcional e pronto para uso!**

---

*Guia atualizado em 2024 - Todas as funcionalidades principais estão operacionais*