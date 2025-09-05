/* Seed de usuário demo: dominus@gmail.com / Dominus123 */
const { query, dbType } = require('../config/database-adapter');
const { hashPassword } = require('../middleware/auth');

function p(n) {
  return dbType === 'sqlite' ? '?' : `$${n}`;
}

async function ensureDemoUser() {
  const email = 'dominus@gmail.com';
  const name = 'Dominus';
  const role = 'admin';
  const passwordPlain = 'Dominus123';

  console.log('🔎 Verificando usuário de demonstração...');
  const sel = await query(`SELECT id FROM users WHERE email = ${p(1)}`, [email]);
  if (sel.rows && sel.rows.length > 0) {
    console.log('✅ Usuário de demonstração já existe.');
    return;
  }

  const passwordHash = await hashPassword(passwordPlain);

  // Tenta inserir com colunas completas (active/email_verified). Se falhar, faz fallback com colunas mínimas
  const fullSql = dbType === 'sqlite'
    ? 'INSERT INTO users (name, email, password_hash, role, active, email_verified) VALUES (?, ?, ?, ?, ?, ?)' 
    : 'INSERT INTO users (name, email, password_hash, role, active, email_verified) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id';

  try {
    const res = await query(fullSql, [name, email, passwordHash, role, 1, 1]);
    const newId = res.rows?.[0]?.id || res.lastID;
    console.log(`✅ Usuário de demonstração criado (id=${newId}).`);
    return;
  } catch (e) {
    console.warn('⚠️  Falha ao inserir com colunas completas, tentando colunas mínimas...', e && e.message);
  }

  const minSql = dbType === 'sqlite'
    ? 'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)' 
    : 'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id';
  const res2 = await query(minSql, [name, email, passwordHash, role]);
  const newId2 = res2.rows?.[0]?.id || res2.lastID;
  console.log(`✅ Usuário de demonstração criado (id=${newId2}).`);
}

async function run() {
  try {
    await ensureDemoUser();
    console.log('🎉 Seed concluído.');
    process.exit(0);
  } catch (err) {
    console.error('❌ Erro ao executar seed:', err);
    process.exit(1);
  }
}

if (require.main === module) run();

module.exports = { ensureDemoUser };


