// Offline test. Never contacts a gateway or writes to the site's database.
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path'),
  assert = require('node:assert/strict'),
  crypto = require('node:crypto'),
  ts = require('typescript');
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'lhasa-checkout-'));
const root = process.cwd();
require.extensions['.ts'] = (mod, file) =>
  mod._compile(
    ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        esModuleInterop: true,
      },
    }).outputText,
    file,
  );
Object.assign(process.env, {
  NODE_ENV: 'development',
  MYSQL_URL: '',
  RAZORPAY_KEY_ID: 'rzp_test_offline',
  RAZORPAY_KEY_SECRET: 'offline',
  RAZORPAY_WEBHOOK_SECRET: 'webhook',
});
const { begin, check, signed } = require('../src/lib/vastuCheckout.ts');
const { listLocalReports } = require('../src/lib/localVastuReports.ts');
process.chdir(directory);
let payments = [],
  orders = 0;
global.fetch = async (url, options) => {
  if (url.endsWith('/orders')) {
    orders++;
    const body = JSON.parse(options.body);
    assert.equal(body.amount, 9900);
    assert.equal(body.currency, 'INR');
    return Response.json({ ...body, id: 'order_offline' });
  }
  assert.ok(url.endsWith('/orders/order_offline/payments'));
  return Response.json({ items: payments });
};
(async () => {
  const { readDetails, emptyDetails, readAppointment } = require('../src/lib/consultationDetails.ts');
  const details = {
    ...emptyDetails,
    email: 'client@example.org',
    pin: '123456',
    city: 'Lucknow',
    date: '2099-01-01',
    time: '10:00',
  };
  assert.ok(readDetails(details));
  assert.equal(readDetails({ ...details, mode: 'Site visit' }), null);
  assert.equal(readDetails({ ...details, date: '2020-01-01' }), null);
  assert.equal(readAppointment({ stage: 'Scheduled', expert: '', slot: '2099-01-01T10:00' }), null);
  const report = { requestDetails: details, id: 'test-report', phone: '9000000000', planName: 'test.png' };
  const file = new File(['test'], 'test.png', { type: 'image/png' });
  const initial = await (await begin(report, file)).json();
  const retry = await (await begin(report, file)).json();
  assert.equal(initial.ref, retry.ref);
  assert.equal(orders, 1);
  assert.equal(listLocalReports().length, 0);
  const payment = 'pay_123';
  assert.equal((await check('ref', initial.ref, { payment, signature: 'incorrect' })).status, 400);
  const signature = crypto
    .createHmac('sha256', 'offline')
    .update('order_offline|' + payment)
    .digest('hex');
  assert.equal(signed('altered', signature, 'offline'), false);
  const p = {
    id: payment,
    order_id: initial.order,
    amount: 9900,
    status: 'captured',
    currency: 'INR',
    captured: true,
  };
  for (const delta of [
    { amount: 99 },
    { currency: 'USD' },
    { order_id: 'order_wrong' },
    { status: 'authorized', captured: false },
  ]) {
    payments = [{ ...p, ...delta }];
    assert.equal((await (await check('ref', initial.ref, { payment, signature })).json()).pending, true);
    assert.equal(listLocalReports().length, 0);
  }
  payments = [{ ...p, status: 'failed', captured: false }];
  assert.equal((await (await check('ref', initial.ref)).json()).order, initial.order);
  payments = [p];
  const results = await Promise.all([
    check('gateway_id', initial.order),
    check('ref', initial.ref, { payment, signature }),
  ]);
  for (const response of results) assert.ok((await response.json()).paid);
  assert.equal((await (await begin(report, file)).json()).paid, true);
  assert.equal(listLocalReports().length, 1);
  assert.equal(listLocalReports()[0].consultation.paymentId, payment);
  assert.deepEqual(listLocalReports()[0].consultation.details, details);
  assert.equal((await (await check('ref', initial.ref)).json()).stage, 'New');
  assert.equal(orders, 1);
  const Module = require('node:module')
  const resolve = Module._resolveFilename
  Module._resolveFilename=function(id,...args){
    return resolve.call(this,id.startsWith('@/')?path.join(root,'src',id.slice(2)):id,...args)
  }
  const {PATCH}=require('../src/app/api/vastu-reports/[id]/route.ts')
  const {POST}=require('../src/app/api/vastu-reports/route.ts')
  Module._resolveFilename=resolve
  process.env.STUDIO_VASTU_REVIEW_KEY='offline-access'
  const patch=key=>PATCH({cookies:{get:()=>({value:key})},json:async()=>({appointment:{stage:'Scheduled',slot:'2099-01-01T10:00',expert:'Test consultant'}})},{params:{id:report.id}})
  assert.equal((await patch('')).status,401)
  assert.equal((await patch('offline-access')).status,200)
  const tracked=await (await check('ref',initial.ref)).json()
  assert.equal(tracked.slot,'2099-01-01T10:00')
  assert.equal(tracked.stage,'Scheduled')
  const direct=new FormData()
  for(const [key,val] of Object.entries({consultation:'yes',consent:'yes',direct:'yes',clientName:'Offline client',phone:'9000000001',details:JSON.stringify(details)}))direct.set(key,val)
  global.fetch=async url=>url.endsWith('/orders')?Response.json({id:'order_direct',amount:9900,currency:'INR'}):Response.json({items:[{...p,id:'pay_direct',order_id:'order_direct'}]})
  const result=await POST({headers:new Headers(),formData:async()=>direct})
  assert.equal((await result.json()).paid,true)
  assert.equal(listLocalReports()[0].planName,'')
  assert.equal(listLocalReports()[0].score,null)
  console.log('PASS: direct booking, studio authentication, scheduling and status')
  console.log(
    'PASS: retry, rejection, pending, capture, simultaneous callbacks, CRM deduplication and reopen',
  );
})().finally(() => {
  process.chdir(root);
  fs.rmSync(directory, { recursive: true, force: true });
});
