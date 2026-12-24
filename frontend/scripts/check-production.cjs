// Read only explicitly supplied environment variables. Never print their contents.
const fs=require('node:fs');
const {parseEnv}=require('node:util');
const args=process.argv.slice(2);
const staging=args.at(-1)==='--staging';
if(staging) args.pop();
if(args.length && (args.length!==3 || args[0]!=='--files')){
  console.error('Expected --files web.env floorplans.env followed by optional --staging');
  process.exit(2);
}
function read(file){
  try { return parseEnv(fs.readFileSync(file,'utf8')); }
  catch { console.error('Cannot read deployment settings. Check file access and Node 24.'); process.exit(2); }
}
const env=args.length?read(args[1]):process.env;
const plans=args.length?read(args[2]):process.env;
const failures=[];
function check(ok,label){if(!ok) failures.push(label);}
function secureUrl(value){
  try {
    const url=new URL(value);
    return url.origin===value && url.protocol==='https:' && !['localhost','127.0.0.1','[::1]'].includes(url.hostname);
  }catch{return false;}
}
function database(value){
  try {
    const url=new URL(value);
    return url.protocol==='mysql:' && url.hostname && url.username && url.password &&
      /^\/[a-zA-Z0-9_-]+$/.test(url.pathname) && url.pathname!=='/lhasa_dev';
  }catch{return false;}
}
check(secureUrl(env.NEXT_PUBLIC_SITE_URL),'Public HTTPS site URL');
check(database(env.MYSQL_URL),'Separate website MySQL connection');
check(database(plans.DATABASE_URL),'Floor-plan MySQL connection');
check(plans.CORS_ORIGINS && plans.CORS_ORIGINS===env.NEXT_PUBLIC_SITE_URL,'Matching floor-plan and website origins');
check(plans.STORAGE_PATH?.startsWith('/var/lib/lhasa/') && !plans.STORAGE_PATH.includes('..'),'Private floor-plan storage under /var/lib/lhasa');
check(plans.MODEL_PATH?.startsWith('/') && plans.MODEL_PATH.endsWith('.onnx'),'Absolute floor-plan model path');
check(plans.MAX_UPLOAD_MB==='10','Floor-plan upload limit of 10 MB for the documented proxy configuration');
check(new Set([env.STUDIO_POLICY_KEY,env.STUDIO_VASTU_REVIEW_KEY,env.AUTOMATION_CRON_SECRET]).size===3,'Distinct Studio and scheduler secrets');
for(const name of ['STUDIO_POLICY_KEY','STUDIO_VASTU_REVIEW_KEY','AUTOMATION_CRON_SECRET']){
  check(env[name]?.length>=24,name);
}
check(env.RESEND_API_KEY && env.EMAIL_FROM,'Email delivery settings');
check(env.META_WHATSAPP_TOKEN && env.META_PHONE_NUMBER_ID && env.META_GRAPH_API_VERSION && env.META_VASTU_BOOKING_TEMPLATE,'WhatsApp settings');
check(env.RAZORPAY_KEY_ID?.startsWith(staging?'rzp_test_':'rzp_live_') && env.RAZORPAY_KEY_SECRET && env.RAZORPAY_WEBHOOK_SECRET,staging?'Test Razorpay settings':'Live Razorpay settings');
check(env.GOOGLE_PLACES_API_KEY && env.GOOGLE_PLACE_ID,'Google reviews settings');

const { smsSettings }=require('../src/lib/estimateSms.ts');
check(smsSettings(env),'Twilio SMS settings, OTP secret and template containing {code}');
check(env.OTP_SECRET && ![env.STUDIO_POLICY_KEY,env.STUDIO_VASTU_REVIEW_KEY,env.AUTOMATION_CRON_SECRET].includes(env.OTP_SECRET),'Independent OTP secret');
check([env.META_ESTIMATE_TEMPLATE,env.META_CONSULTATION_TEMPLATE,env.META_VASTU_BOOKING_TEMPLATE].every(v=>v && /^[a-z0-9_]+$/.test(v)),'Approved WhatsApp template names');
check(env.CONTACT_EMAIL_TO && env.CONTACT_EMAIL_TO.includes('@'),'Contact inbox');
const version=require('next/package.json').version;
check(Number(version.split('.')[0])>=16,'Upgrade unsupported Next.js '+version+' and verify current support policy');
console.log('Manual checks required: provider connectivity, staff provisioning, reverse proxy, restore drill and mobile journeys.');
for(const label of failures) console.log('Pending:',label);
if(failures.length) process.exitCode=1;
