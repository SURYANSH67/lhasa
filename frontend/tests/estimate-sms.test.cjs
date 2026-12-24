const test=require('node:test');
const assert=require('node:assert/strict');
const {smsSettings,sendCode,otpHash}=require('../src/lib/estimateSms.ts');
const env={TWILIO_ACCOUNT_SID:'AC'+'1'.repeat(32),TWILIO_AUTH_TOKEN:'test-only',
  TWILIO_MESSAGING_SERVICE_SID:'MG'+'2'.repeat(32),OTP_SECRET:'3'.repeat(32),OTP_SMS_TEMPLATE:'Your code is {code}'};
test('SMS configuration rejects missing controls',()=>{
  for(const key of Object.keys(env)) assert.equal(smsSettings({...env,[key]:''}),null);
  assert.equal(smsSettings({...env,OTP_SMS_TEMPLATE:'{code}{code}'}),null);
  assert.notEqual(otpHash('a','test','123456'),otpHash('b','test','123456'));
});
test('SMS provider request uses Indian mobile format and requires acceptance',async()=>{
  const config=smsSettings(env);
  const mock=async(url,options)=>{
    assert.equal(options.body.get('To'),'+919876543210');
    assert.equal(options.body.get('Body'),'Your code is 123456');
    assert.equal(options.body.get('MessagingServiceSid'),env.TWILIO_MESSAGING_SERVICE_SID);
    return Response.json({sid:'SMtest',status:'queued'});
  };
  assert.equal(await sendCode(config,'9876543210','123456',mock),true);
  assert.equal(await sendCode(config,'9876543210','123456',async()=>Response.json({}, {status:429})),false);
  assert.equal(await sendCode(config,'9876543210','123456',async()=>Response.json({sid:'SMtest',status:'failed'})),false);
  assert.equal(await sendCode(config,'123','123456',mock),false);
});
