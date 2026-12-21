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
    if (id === './vastuDb') return { getVastuPool: () => { throw Error('Unexpected MySQL'); } };
    if (id === './localVastuReports') return { localReportsEnabled: () => true };
    if (id === './studioDb') return { ensureStudioSchema: async () => {} };
    if (id.startsWith('./vastu')) return load(id.slice(2));
    return require(id);
  };
  mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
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
    captured = [{ id:'pay_example', order_id:order.order, amount:9900, currency:'INR', status:'captured', captured:true }];
    assert.equal((await pay.reconcileBooking('id', order.ref)).status, 'Confirmed');
    assert.equal((await pay.reconcileBooking('order_id', order.order)).status, 'Confirmed');
    assert.equal((await db.publicOptions()).slots.length, 0);
  } finally { process.chdir(cwd); fs.rmSync(tmp, { recursive: true, force: true }); }
});
