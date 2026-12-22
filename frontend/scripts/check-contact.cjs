// Run against the local preview only, without a configured mail provider.
const assert = require('node:assert/strict');
const mysql = require('mysql2/promise');
const { randomUUID } = require('node:crypto');
require('@next/env').loadEnvConfig(process.cwd(), true);
async function verify() {
  const url = new URL(process.env.MYSQL_URL);
  assert.equal(url.host, '127.0.0.1:33316');
  assert.equal(url.pathname, '/lhasa_dev');
  assert.ok(!process.env.RESEND_API_KEY);
  const db = await mysql.createConnection(url.href);
  const email = randomUUID() + '@example.invalid';
  const submit = phone => fetch('http://127.0.0.1:3000/api/contact', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({name:'Local Test',phone,email,city:'Delhi',message:'Test enquiry 🏠'})
  });
  try {
    assert.equal((await submit('bad')).status,400);
    const response = await submit('0000000000');
    const result = await response.json();
    assert.equal(response.status,200, result.error);
    assert.ok(result.leadId);
    const [rows] = await db.execute(`SELECT l.id,l.payload,a.event_type FROM lhasa_customers c
      JOIN lhasa_leads l ON l.customer_id=c.id JOIN lhasa_lead_activities a ON a.lead_id=l.id WHERE c.email=?`,[email]);
    assert.deepEqual(rows,[{id:result.leadId,payload:{message:'Test enquiry 🏠'},event_type:'contact_received'}]);
    console.log('Validation and persisted enquiry passed');
  } finally {
    try {
      await db.execute('DELETE l FROM lhasa_leads l JOIN lhasa_customers c ON c.id=l.customer_id WHERE c.email=?',[email]);
      await db.execute('DELETE FROM lhasa_customers WHERE email=?',[email]);
    } finally { await db.end(); }
  }
}
verify().catch(error=>{console.error(error.message);process.exitCode=1});
