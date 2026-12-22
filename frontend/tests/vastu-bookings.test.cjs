const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
let captured = [];
let orderNumber = 0;
const checkout = {
  configured: () => true,
  signed: () => true,
  gateway: async (url, body) => {
    if (url === 'orders') return { id: 'order_' + (++orderNumber), amount: body.amount, currency: 'INR' };
    return { items: captured };
  },
};
let pool;
const cache = {};
function load(name) {
  if (cache[name]) return cache[name].exports;
  const filename = path.join(root, 'src/lib', name + '.ts');
  const mod = new Module(filename, module);
  cache[name] = mod;
  mod.filename = filename;
  mod.paths = module.paths;
  mod.require = (id) => {
    if (id === './vastuCheckout') return checkout;
    if (id === './vastuDb') return { getVastuPool: () => assertPool() };
    if (id === './localVastuReports') return { localReportsEnabled: () => !pool };
    if (id === './studioDb') return { ensureStudioSchema: async () => {} };
    if (id === './floorPlan' || id.startsWith('./vastu')) return load(id.slice(2));
    return require(id);
  };
  mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { esModuleInterop: true, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
  return mod.exports;
}
test('consultation slots, payment capture and duplicate callbacks', async () => {
  const cwd = process.cwd(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lhasa-vc-'));
  process.chdir(tmp);
  process.env.RAZORPAY_KEY_ID = 'rzp_test_example';
  try {
    const db = load('vastuBookings'), pay = load('vastuBookingPayment');
    const starts = new Date(Date.now() + 86400000 + 19800000).toISOString().slice(0,16);
    assert.equal(db.validStart(starts), true);
    assert.equal(db.validStart('2020-02-31T10:00'), false);
    await db.database(q => q.run('INSERT INTO lhasa_vc_slots(id,type,starts,expert,instructions) VALUES(?,?,?,?,?)',
      ['11111111-1111-4111-8111-111111111111','online',starts,'Expert','Join the meeting']));
    const input = pay.validateCustomer({type:'online', slot:'11111111-1111-4111-8111-111111111111',name:'Test Person',phone:'+91 9876543210',email:'test@example.com',location:'Noida',consent:false});
    assert.throws(() => pay.validateCustomer({...input, email:'bad'}));
    const order = await pay.openBooking(input, null);
    assert.equal(order.amount, 9900);
    assert.equal((await db.publicOptions()).slots.length, 0);
    await assert.rejects(() => pay.openBooking(input, null), /reserved/);
    assert.equal((await pay.reconcileBooking('id', order.ref)).paid, false);
    const history=load('vastuPaymentHistory');
    assert.equal((await history.paymentHistory(true))[0].status,'Pending');
    await history.recordPaymentEvent('failed',{id:'pay_failed',order_id:order.order,currency:'INR',amount:9900,status:'failed'});
    assert.equal((await history.paymentHistory(true))[0].status,'Failed');
    captured = [{ id:'pay_example', order_id:order.order, amount:9900, currency:'INR', status:'captured', captured:true }];
    assert.equal((await pay.reconcileBooking('id', order.ref)).status, 'Confirmed');
    assert.equal((await pay.reconcileBooking('order_id', order.order)).status, 'Confirmed');
    const refund={id:'rfnd_example',payment_id:'pay_example',currency:'INR',amount:3000,status:'processed'};
    assert.equal(await history.recordPaymentEvent('refund',{...refund,status:'pending'}),false);
    await history.recordPaymentEvent('refund',refund);
    await history.recordPaymentEvent('refund',refund);
    assert.deepEqual(await history.paymentHistory(false),[]);
    const ledger=await history.paymentHistory(true);
    assert.deepEqual(ledger.map(r=>r.status).sort(),['Failed','Refund','Successful']);
    const {summary,paymentCsv}=require('../src/lib/paymentSummary.ts');
    const gross=summary(ledger);
    assert.equal(gross.net,6900);
    assert.equal(gross.gross,9900);
    assert.ok(paymentCsv(ledger,'Test').includes('30.00,-30.00'));
    const midnight=Date.parse('2026-06-01T00:00:00+05:30');
    const boundary=summary([0,midnight-1,midnight].map(time=>({time,status:'Successful',amount:100})),midnight);
    assert.deepEqual(boundary,{gross:300,month:100,day:100,refunds:0,net:300,undated:1});
    assert.equal((await db.publicOptions()).slots.length, 0);
  } finally { process.chdir(cwd); fs.rmSync(tmp, { recursive: true, force: true }); }
});

function assertPool() {
  assert.ok(pool);
  return pool;
}

test('local MySQL Vastu payment, CRM activity and private upload', {skip:process.env.TEST_LOCAL_VASTU!=='1'}, async()=>{
  require('@next/env').loadEnvConfig(root,true);
  const url=new URL(process.env.MYSQL_URL);
  assert.equal(url.host,'127.0.0.1:33316');
  assert.equal(url.pathname,'/lhasa_dev');
  process.env.RAZORPAY_KEY_ID='rzp_test_local';
  pool=require('mysql2/promise').createPool(url.href);
  const db=load('vastuBookings'),pay=load('vastuBookingPayment');
  const slot=crypto.randomUUID(),email=slot+'@example.invalid';
  const starts='2097-05-14T11:30';
  const input=pay.validateCustomer({type:'online',slot,email,name:'Local test',phone:'9000000000',location:'Delhi'});
  captured=[];
  orderNumber=Date.now();
  try {
    await db.database(q=>q.run('INSERT INTO lhasa_vc_slots(id,type,starts,expert,instructions) VALUES(?,?,?,?,?)',[slot,'online',starts,'Local test','Example only']));
    await assert.rejects(()=>pay.openBooking(input,new File(['invalid'],'bad.pdf')),/Choose a readable PDF/);
    const data=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');
    const order=await pay.openBooking(input,new File([data],'sample.png'));
    const payment={id:'pay_'+Date.now(),order_id:order.order,amount:order.amount,currency:'INR',status:'captured',captured:true};
    captured=[{...payment,amount:1}];
    assert.equal((await pay.reconcileBooking('id',order.ref)).paid,false);
    captured=[payment];
    const results=await Promise.all([pay.reconcileBooking('id',order.ref),pay.reconcileBooking('order_id',order.order)]);
    assert.ok(results.every(r=>r.status==='Confirmed'));
    const [rows]=await pool.execute('SELECT b.*,l.source FROM lhasa_vc_bookings b JOIN lhasa_leads l ON l.id=b.id WHERE b.id=?',[order.ref]);
    assert.equal(rows[0].source,'Vastu consultation (test)');
    assert.deepEqual(rows[0].plan,data);
    assert.equal(rows[0].plan_name,'floor-plan.png');
    assert.ok(!JSON.stringify(await db.publicOptions()).includes(email));
    const [events]=await pool.execute('SELECT id FROM lhasa_lead_activities WHERE lead_id=?',[order.ref]);
    assert.equal(events.length,1);
    await db.database(q=>db.syncVastuLead(q,{...rows[0],status:'Completed'},'Completed'));
    const [leads]=await pool.execute('SELECT status,payload FROM lhasa_leads WHERE id=?',[order.ref]);
    assert.equal(leads[0].status,'Contacted');
    assert.equal(leads[0].payload.revision,1);
  } finally {
    try {
      await pool.execute('DELETE l FROM lhasa_leads l JOIN lhasa_customers c ON c.id=l.customer_id WHERE c.email=?',[email]);
      await pool.execute('DELETE FROM lhasa_customers WHERE email=?',[email]);
      await pool.execute('DELETE e FROM lhasa_vc_payment_events e JOIN lhasa_vc_bookings b ON b.payment=e.payment_id WHERE b.slot_id=? AND b.email=?',[slot,email]);
      await pool.execute('DELETE FROM lhasa_vc_bookings WHERE slot_id=? AND email=?',[slot,email]);
      await pool.execute('DELETE FROM lhasa_vc_slots WHERE id=?',[slot]);
    } finally {await pool.end();pool=null;}
  }
});
