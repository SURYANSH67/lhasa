import { createHmac } from 'node:crypto';

export function smsSettings(env:NodeJS.ProcessEnv = process.env) {
  const {TWILIO_ACCOUNT_SID:sid,TWILIO_AUTH_TOKEN:token,TWILIO_MESSAGING_SERVICE_SID:service,
    OTP_SECRET:secret,OTP_SMS_TEMPLATE:template}=env;
  if(!sid || !/^AC[\da-f]{32}$/i.test(sid) || !token || !service || !/^MG[\da-f]{32}$/i.test(service)
    || !secret || secret.length<32 || !template || template.split('{code}').length!==2) return null;
  return {sid,token,service,secret,template};
}

export function otpHash(secret:string, challenge:string, code:string) {
  return createHmac('sha256',secret).update(challenge+code).digest('hex');
}

export async function sendCode(config:NonNullable<ReturnType<typeof smsSettings>>,phone:string,code:string,send=fetch) {
  if(!/^[6-9]\d{9}$/.test(phone) || !/^\d{6}$/.test(code)) return false;
  const response=await send('https://api.twilio.com/2010-04-01/Accounts/'+config.sid+'/Messages.json',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),
    headers:{Authorization:'Basic '+Buffer.from(config.sid+':'+config.token).toString('base64')},
    body:new URLSearchParams({To:'+91'+phone,MessagingServiceSid:config.service,Body:config.template.replace('{code}',code)})
  });
  if(!response.ok) return false;
  const result=await response.json();
  return Boolean(result?.sid && !result.error_code && !['failed','undelivered','canceled'].includes(result.status));
}

// Bind single-use proof storage to the environment that verified the code.
export function proofHash(phone:string,proof:string) {
  const secret=process.env.NODE_ENV==='development'?'local-preview':smsSettings()?.secret;
  if(!secret || !/^[a-f0-9]{64}$/.test(proof)) return null;
  return otpHash(secret,'proof:'+phone+':',proof);
}
