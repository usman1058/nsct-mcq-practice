const { neon } = require('@neondatabase/serverless');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const { id, note } = req.body || {};
  if (!Number.isInteger(id) || id < 0 || id > 100000 || typeof note !== 'string' || note.trim().length < 3 || note.length > 500)
    return res.status(400).end();
  try {
    const sql = neon(process.env.DATABASE_URL);
    await sql`INSERT INTO question_reports (question_id, note) VALUES (${id}, ${note.trim()})`;
    res.status(204).end();
  } catch (e) { console.error(e); res.status(500).end(); }
};
