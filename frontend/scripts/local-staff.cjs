const {randomUUID,randomBytes,scryptSync} = require('node:crypto');
const fs = require('node:fs');
const assert = require('node:assert/strict');
require('@next/env').loadEnvConfig(process.cwd(), true);
const base='http://127.0.0.1:'+(process.env.LHASA_TEST_PORT==='3011'?'3011':'3000');
const session='/api/studio/session';
const call=(path,cookie='',method='GET',credentials)=>fetch(base+path,{
  method, redirect:'manual', headers:{origin:base,cookie,'x-studio-request':'1','content-type':'application/json'},
  body:credentials && JSON.stringify(credentials)
});

async function provision(db,name,email,role) {
  assert.ok(['Admin','Staff'].includes(role));
  assert.ok(name && name.length<=160 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length<=190);
  const password=randomBytes(20).toString('base64url');
  const salt=randomBytes(16).toString('hex');
  const hash=scryptSync(password,salt,64,{N:131072,r:8,p:1,maxmem:192*1024*1024}).toString('hex');
  const id=randomUUID();
  await db.beginTransaction();
  try {
    await db.execute('INSERT INTO lhasa_roles(id,name) VALUES(?,?) ON DUPLICATE KEY UPDATE name=name',[role,role]);
    await db.execute('INSERT INTO lhasa_users(id,name,email,password_hash,created_at) VALUES(?,?,?,?,UTC_TIMESTAMP(3))',
      [id,name,email.toLowerCase(),'scrypt1$'+salt+'$'+hash]);
    await db.execute('INSERT INTO lhasa_user_roles(user_id,role_id) SELECT ?,id FROM lhasa_roles WHERE name=?',[id,role]);
    await db.commit();
    return {id,email,password};
  } catch(error) { await db.rollback(); throw error; }
}
async function main() {
  const url=new URL(process.env.MYSQL_URL);
  assert.equal(url.host,'127.0.0.1:33316');
  assert.equal(url.pathname,'/lhasa_dev');
  const db=await require('mysql2/promise').createConnection(url.href);
  const ids=[];
  const testEmail=randomUUID()+'@example.invalid';
  let testId;
  try {
    // The local session endpoint initializes the same schema used by the application.
    const denied=await call(session,'','POST',{email:randomUUID()+'@example.invalid',password:'invalid-test'});
    assert.equal(denied.status,401);
    if (process.argv[2]==='create') {
      const [, , ,role,email,name]=process.argv;
      const account=await provision(db,name,email,role);
      const file='.local-mysql/'+account.id+'.txt';
      fs.writeFileSync(file,account.email+'\n'+account.password+'\n',{mode:0o600,flag:'wx'});
      console.log('Local sign-in details saved in',file);
      return;
    }
    assert.equal(process.argv[2],'test');
    const check=async(path,cookie,status,location)=>{
      const res=await call(path,cookie);
      assert.equal(res.status,status,path+' returned '+res.status);
      if(location) assert.ok(res.headers.get('location')?.endsWith(location));
    };
    await check('/studio/dashboard','',307,'/studio/login');
    await check('/studio/register','',307,'/studio/login');
    const endpoint='/api/studio/leads';
    await check(endpoint,'',401);
    assert.equal((await call(endpoint,'','PATCH',{})).status,401);
    if (process.argv[3]==='crm') {
      assert.ok(!process.env.RESEND_API_KEY);
      const details={name:'CRM Test',email:testEmail,phone:'0000000000',city:'Delhi',message:'Sample project'};
      const testAddress='2001:db8::'+randomBytes(2).toString('hex');
      const send=extra=>fetch(base+'/api/contact',{method:'POST',headers:{'content-type':'application/json','x-forwarded-for':testAddress},body:JSON.stringify({...details,...extra})});
      const replies=await Promise.all([send({}),send({phone:'+91 0000000000',message:'Sample   project'})]);
      const results=await Promise.all(replies.map(r=>r.json()));
      testId=results.find(r=>r.leadId)?.leadId;
      assert.ok(results.every(r=>r.ok));
      assert.equal(results.filter(r=>r.leadId).length,1);
      assert.equal((await send({website:'spam',message:'Ignore'})).status,200);
      assert.equal((await send({name:'invalid\nname'})).status,400);
      const [[count]]=await db.execute('SELECT COUNT(*) AS total FROM lhasa_customers WHERE email=?',[testEmail]);
      assert.equal(count.total,1);
      const {reserveEnquiry,EnquiryLimit}=require('../src/lib/enquiryGuard.ts');
      await db.beginTransaction();
      try {
        const reserve=()=>reserveEnquiry(db,'contact','0000000000',testEmail);
        for(let i=1;i<5;i++) await reserve();
        await assert.rejects(reserve,EnquiryLimit);
      } finally { await db.rollback(); }
      console.log('Shared enquiry quota passed');
      console.log('Concurrent duplicate, hidden field and input validation checks passed');
      assert.ok(testId);
    }
    for(const role of (process.argv[3]==='design'?['Staff','Admin']:['Admin','Staff'])){
      const {id,email,password}=await provision(db,'Test',randomUUID()+'@example.invalid',role);
      ids.push(id);
      const login=await call(session,'','POST',{email,password});
      assert.equal(login.status,200);
      const header=login.headers.get('set-cookie');
      assert.match(header,/HttpOnly/i);
      const cookie=header.split(';')[0];
      await check('/studio/dashboard',cookie,200);
      await check('/studio/admin',cookie,role==='Admin'?200:307,role==='Admin'?null:'/studio/dashboard');
      await check('/studio/team',cookie,role==='Admin'?200:307);
      if(process.argv[3]==='design'){
        const pricing=await call('/api/pricing');
        assert.equal(pricing.status,200);
        const rates=await pricing.json();
        assert.ok(rates.baseRatePerSqft>0);
        const rejected=await call('/api/pricing',cookie,'PUT',{...rates,baseRatePerSqft:-1});
        assert.equal(rejected.status,role==='Admin'?400:403);
      }
      if(process.argv[3]==='design' && role==='Admin'){
        const [[job]]=await db.execute('SELECT n.lead_id FROM lhasa_notifications n JOIN lhasa_leads l ON n.lead_id=l.id JOIN lhasa_customers c ON l.customer_id=c.id WHERE c.email=?',[testEmail]);
        const {jobs}=await (await call('/api/automation/queue',cookie)).json();
        const previews=jobs.filter(item=>item.preview?.body?.includes(job.lead_id)||item.preview?.parameters?.includes(job.lead_id));
        assert.equal(previews.length,2);
        assert.ok(previews.every(item=>!item.payload && !item.recipient));
        assert.ok(previews.some(item=>item.preview.subject==='Your Lhasa Interiors estimate'));
        assert.ok(previews.some(item=>item.preview.parameters?.[1]===job.lead_id));
        const dispatch='/api/automation/dispatch?lead='+job.lead_id;
        assert.equal((await (await call(dispatch+'&fail=1',cookie,'POST')).json()).failed,2);
        assert.equal((await (await call(dispatch,cookie,'POST')).json()).processed,0);
        await db.execute('UPDATE lhasa_notifications SET scheduled_at=UTC_TIMESTAMP() WHERE lead_id=?',[job.lead_id]);
        const concurrent=await Promise.all([1,2].map(async()=> (await call(dispatch,cookie,'POST')).json()));
        assert.equal(concurrent[0].simulated+concurrent[1].simulated,2);
        assert.equal((await (await call(dispatch,cookie,'POST')).json()).processed,0);
        const [logs]=await db.execute('SELECT status FROM lhasa_message_logs WHERE lead_id=?',[job.lead_id]);
        assert.equal(logs.length,4);
        await db.execute(`UPDATE lhasa_notifications SET status='local_sending',
          scheduled_at=IF(channel='email',UTC_TIMESTAMP()-INTERVAL 6 MINUTE,UTC_TIMESTAMP()) WHERE lead_id=?`,[job.lead_id]);
        const recovery=await (await call(dispatch,cookie,'POST')).json();
        assert.equal(recovery.held,1);
        assert.equal(recovery.processed,0);
        const repeat=await (await call(dispatch,cookie,'POST')).json();
        assert.equal(repeat.held,0);
        assert.equal(repeat.processed,0);
        const [states]=await db.execute('SELECT channel,status FROM lhasa_notifications WHERE lead_id=?',[job.lead_id]);
        assert.equal(states.find(r=>r.channel==='email').status,'needs_review');
        assert.equal(states.find(r=>r.channel==='whatsapp').status,'local_sending');
        console.log('Concurrent dispatch, interrupted delivery hold and active worker checks passed');
        console.log('Simulated failures, delayed retries, history and duplicate prevention passed');
      }
      if(process.argv[3]==='design' && role==='Staff'){
        const path='/api/design-requests';
        await check(path,'',401);
        const common={name:'Local test',phone:'0000000000',email:testEmail,city:'Delhi',propertyType:'flat'};
        const otp=(action,extra={})=>call('/api/estimate-otp','','POST',{action,phone:common.phone,...extra});
        const sends=await Promise.all([otp('send'),otp('send')]);
        assert.deepEqual(sends.map(r=>r.status).sort(),[200,429]);
        const first=await sends.find(r=>r.ok).json();
        await db.execute('UPDATE lhasa_estimate_otp SET expires=UTC_TIMESTAMP() WHERE phone=?',[common.phone]);
        assert.equal((await otp('verify',{challenge:first.challenge,code:first.preview})).status,400);
        const resend=async()=>{
          await db.execute('UPDATE lhasa_otp_limits SET next_send=UTC_TIMESTAMP() WHERE phone=?',[common.phone]);
          return (await otp('send')).json();
        };
        const second=await resend();
        for(let i=0;i<5;i++) assert.equal((await otp('verify',{challenge:second.challenge,code:'000000'})).status,400);
        assert.equal((await otp('verify',{challenge:second.challenge,code:second.preview})).status,400);
        const {challenge,preview}=await resend();
        assert.ok(preview);
        assert.equal((await otp('send')).status,429);
        assert.equal((await otp('verify',{challenge,code:preview==='111111'?'222222':'111111'})).status,400);
        const {proof}=await (await otp('verify',{challenge,code:preview})).json();
        assert.ok(proof);
        await db.execute('UPDATE lhasa_otp_limits SET sends=5,next_send=UTC_TIMESTAMP() WHERE phone=?',[common.phone]);
        assert.equal((await otp('send')).status,429);
        assert.equal((await otp('verify',{challenge,code:preview})).status,400);
        const estimate=await call(path,'','POST',{...common,kind:'estimate',proof,emailConsent:true,whatsappConsent:true,areaSqft:1200,bhk:'3BHK',finishTier:'premium',
          propertyStatus:'ready_to_move',selectedRooms:['Full Home'],selectedServices:['Residential Interior Design'],
          materialNotes:'',stylePreference:'Modern',budgetRange:'Flexible',timeline:'Soon',grandTotal:1});
        assert.equal(estimate.status,200);
        const {quote,leadId}=await estimate.json();
        assert.ok(quote.grandTotal>1);
        const [jobs]=await db.execute('SELECT status FROM lhasa_notifications WHERE lead_id=?',[leadId]);
        assert.equal(jobs.length,2);
        assert.ok(jobs.every(j=>j.status==='local_pending'));
        assert.equal((await call('/api/automation/queue',cookie)).status,403);
        console.log('OTP, replay prevention and local notification queue passed');
        const [versions]=await db.execute('SELECT amount FROM lhasa_quote_versions WHERE quote_id=?',[quote.quoteId]);
        assert.equal(Number(versions[0].amount),quote.grandTotal);
        const date='2098-08-12';
        const availability=async()=> (await (await call(path+'?date='+date)).json()).slots;
        const [slot,other]=await availability();
        assert.ok(slot && other);
        const request={...common,type:'video',kind:'consultation',slot,date};
        const both=await Promise.all([call(path,'','POST',request),call(path,'','POST',request)]);
        assert.deepEqual(both.map(r=>r.status).sort(),[200,409]);
        const {appointment}=await both.find(r=>r.ok).json();
        assert.ok(!(await availability()).includes(slot));
        const list=await (await call(path,cookie)).json();
        assert.ok(list.appointments.some(a=>a.id===appointment.id));
        assert.equal((await call(path,'','PATCH',appointment)).status,401);
        const move=await call(path,cookie,'PATCH',{...appointment,slot:other});
        assert.equal(move.status,200);
        assert.ok((await availability()).includes(slot));
        const internal=await call(path,cookie,'POST',{kind:'staff',linkedLeadId:leadId,date,slot});
        assert.equal(internal.status,200);
        const moved=(await move.json()).appointment;
        assert.equal((await call(path,cookie,'PATCH',{...moved,slot})).status,409);
        assert.ok(!(await availability()).includes(other));
        assert.equal((await call(path,cookie,'PATCH',{...moved,status:'Cancelled'})).status,200);
        assert.ok((await availability()).includes(other));
        const records=(await (await call(endpoint,cookie)).json()).leads.filter(l=>l.email===testEmail);
        assert.equal(records.length,2);
        assert.equal(records.find(l=>l.id===leadId).quoteAmount,quote.grandTotal);
        console.log('Estimate, booking race, reschedule, conflict rollback, cancellation and Studio checks passed');
      }
      if(process.argv[3]==='settings'){
        const settings='/api/studio/settings', employees='/api/studio/employees';
        await check(settings,cookie,role==='Admin'?200:403);
        await check(employees,cookie,role==='Admin'?200:403);
        await check(settings+'?directory=1',cookie,200);
        if(role==='Admin'){
          const draft={revision:null,items:{team:[{name:'Temporary directory check',active:'Active'}]},prefs:{}};
          const initial=await (await call(settings,cookie)).json();
          if(initial.revision===null){
            const created=await call(settings,cookie,'PUT',draft);
            assert.equal(created.status,200);
            const {revision}=await created.json();
            try{
              assert.equal((await call(settings,cookie,'PUT',draft)).status,409);
              const team=await (await call(settings+'?directory=1',cookie)).json();
              assert.deepEqual(team.names,['Temporary directory check']);
            } finally {
              await db.execute("DELETE FROM lhasa_settings WHERE setting_key='studio_configuration' AND value_json->>'$.revision'=?",[revision]);
            }
          }
          const temp=await provision(db,'Access test',randomUUID()+'@example.invalid','Staff');
          ids.push(temp.id);
          const login=await call(session,'','POST',{email:temp.email,password:temp.password});
          const old=login.headers.get('set-cookie').split(';')[0];
          assert.equal((await call(employees,cookie,'PATCH',{id,active:false})).status,404);
          for(const active of [false,true]){
            assert.equal((await call(employees,cookie,'PATCH',{id:temp.id,active})).status,200);
            await check(endpoint,old,401);
          }
          console.log('Admin protection, staff revocation and shared settings checks passed');
        } else {
          assert.equal((await call(settings,cookie,'PUT',{})).status,403);
          assert.equal((await call(employees,cookie,'PATCH',{id,active:true})).status,403);
        }
      }
      if(testId) {
        for(const path of ['leads','customers','pipeline']) await check('/studio/'+path,cookie,200);
        const read=async()=> (await (await call(endpoint,cookie)).json()).leads.find(item=>item.id===testId);
        const lead=await read();
        assert.equal(lead.message.replace(/\s+/g,' '),'Sample project');
        assert.equal(lead.status,role==='Admin'?'New':'Contacted');
        const edit={...lead,name:'Updated test',status:'Contacted',notes:'Call back',message:'Overwrite',phoneVerified:true,history:[{action:'Test update'}]};
        assert.equal((await call(endpoint,cookie,'PATCH',{...edit,status:'Invalid'})).status,400);
        assert.equal((await call(endpoint,cookie,'PATCH',edit)).status,200);
        assert.equal((await call(endpoint,cookie,'PATCH',edit)).status,409);
        const after=await read();
        assert.equal(after.name,edit.name);
        assert.equal(after.notes,edit.notes);
        assert.equal(after.phoneVerified,false);
        assert.equal(after.message,lead.message);
        assert.equal(after.history[0].action,'Test update');
        console.log(role,'CRM persistence and stale edit checks passed');
      }
      if(process.argv[3]==='vastu'){
        const admin='/api/vastu-bookings/admin';
        const payments='/api/vastu-bookings/payments';
        await check(payments,'',403);
        await check(payments,cookie,role==='Admin'?401:403);
        if(role==='Admin') await check('/studio/payments',cookie,200);
        const plan=admin+'?plan='+randomUUID();
        await check(plan,'',401);
        await check(plan,cookie,401);
        const unlock=await call('/api/vastu-review-session',cookie,'POST',{accessKey:process.env.STUDIO_VASTU_REVIEW_KEY});
        assert.equal(unlock.status,role==='Admin'?200:403);
        if(role==='Admin'){
          const unlocked=cookie+'; '+unlock.headers.get('set-cookie').split(';')[0];
          await check(plan,unlocked,404);
          for (const mode of ['live','test']){
            const response=await call(payments+'?mode='+mode,unlocked);
            assert.equal(response.status,200);
            const ledger=await response.json();
            assert.equal(ledger.test,mode==='test');
            assert.ok(ledger.rows.every(row=>!('plan' in row)));
          }
          const expert=randomUUID();
          const add=await call(admin,unlocked,'POST',{action:'addSlot',type:'studio',expert,starts:'2097-06-04T12:00',instructions:'Local test only'});
          assert.equal(add.status,200);
          try {
            const slot=(await (await call(admin,unlocked)).json()).slots.find(s=>s.expert===expert);
            assert.ok(slot);
            const image=await require('sharp')({create:{width:8,height:8,channels:3,background:'white'}}).png().toBuffer();
            const bookingId=plan.split('=')[1];
            try {
              await db.execute(`INSERT INTO lhasa_vc_bookings(id,type,slot_id,starts,name,phone,email,location,consent,fee,status,test_mode,created,plan_name,plan_mime,plan)
                VALUES(?,'studio',?,?,'Test','0000000000',?,'Local',0,0,'Cancelled',1,?,'original.png','image/png',?)`,[bookingId,slot.id,slot.starts,testEmail,Date.now(),image]);
              await check(plan,'',401);
              await check(plan,cookie,401);
              const download=await call(plan,unlocked);
              assert.equal(download.status,200);
              assert.equal(download.headers.get('cache-control'),'no-store');
              assert.equal(download.headers.get('content-disposition'),'attachment; filename="floor-plan.png"');
              assert.deepEqual(Buffer.from(await download.arrayBuffer()),image);
            } finally {
              await db.execute('DELETE FROM lhasa_vc_bookings WHERE id=? AND email=? AND test_mode=1',[bookingId,testEmail]);
            }
            const publicSlots=(await (await call('/api/vastu-bookings')).json()).slots;
            assert.ok(publicSlots.some(s=>s.id===slot.id));
            assert.ok(!JSON.stringify(publicSlots).includes(expert));
            assert.equal((await call(admin,unlocked,'POST',{action:'removeSlot',id:slot.id})).status,200);
          } finally {
            await db.execute('DELETE FROM lhasa_vc_slots WHERE expert=? AND booking_id IS NULL',[expert]);
          }
        }
        console.log(role,'Vastu access checks passed');
      }
      if(role==='Staff') assert.equal((await call('/api/studio/setup',cookie,'POST')).status,403);
      assert.equal((await call(session,cookie,'DELETE')).status,200);
      await check('/studio/dashboard',cookie,307,'/studio/login');
    }
    console.log('Login, access rules, logout and revoked sessions passed');
  } finally {
    if(process.argv[3]==='design'){
      await db.execute("DELETE FROM lhasa_otp_limits WHERE phone='0000000000'");
      await db.execute("DELETE FROM lhasa_estimate_otp WHERE phone='0000000000'");
      for(const table of ['lhasa_notifications','lhasa_message_logs']) await db.execute('DELETE n FROM '+table+' n JOIN lhasa_leads l ON n.lead_id=l.id JOIN lhasa_customers c ON c.id=l.customer_id WHERE c.email=?',[testEmail]);
      await db.execute('DELETE l FROM lhasa_leads l JOIN lhasa_customers c ON c.id=l.customer_id WHERE c.email=?',[testEmail]);
      await db.execute('DELETE FROM lhasa_customers WHERE email=?',[testEmail]);
    }
    if(['crm','design'].includes(process.argv[3])){
      const keys=[];
      for(const scope of (process.argv[3]==='crm'?['contact']:['estimate','booking'])){
        for(const parts of [['phone','0000000000'],['email',testEmail],['duplicate','0000000000',testEmail,'crm test','delhi','sample project']]){
          keys.push(require('node:crypto').createHash('sha256').update(JSON.stringify([scope,...parts])).digest('hex'));
        }
      }
      await db.query('DELETE FROM lhasa_enquiry_limits WHERE bucket IN (?)',[keys]);
    }
    if(testId){
      await db.execute('DELETE l FROM lhasa_leads l JOIN lhasa_customers c ON c.id=l.customer_id WHERE c.email=? AND l.id=?',[testEmail,testId]);
      await db.execute('DELETE FROM lhasa_customers WHERE email=?',[testEmail]);
    }
    for(const id of ids) await db.execute('DELETE FROM lhasa_users WHERE id=?',[id]);
    await db.end();
  }
}
main().catch(error=>{console.error(error.message);process.exitCode=1});
