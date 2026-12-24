import { smsSettings, sendCode, otpHash, proofHash } from '@/lib/estimateSms';
import { randomInt,randomBytes } from 'node:crypto';
import { NextRequest,NextResponse } from 'next/server';
import { ensureStudioSchema } from '@/lib/studioDb';
import { getVastuPool } from '@/lib/vastuDb';

const reply=(data:object,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});


export async function POST(req:NextRequest) {
  const preview=process.env.NODE_ENV==='development' && ['localhost','127.0.0.1'].includes(req.nextUrl.hostname);
  const config=preview ? null : smsSettings();
  if(!preview && !config)
    return reply({error:'SMS verification is not configured. Please contact the studio.'},503);
  if(!req.headers.get('content-type')?.startsWith('application/json') || req.headers.get('sec-fetch-site')==='cross-site')
    return reply({error:'Use the estimate form.'},403);
  const secret=config?.secret ?? 'local-preview';
  const data=await req.json().catch(()=>null);
  const phone=String(data?.phone || '').replace(/\D/g,'').replace(/^91(?=\d{10}$)/,'');
  if(!(preview && phone==='0000000000') && !/^[6-9]\d{9}$/.test(phone)) return reply({error:'Enter a 10-digit mobile number.'},400);
  await ensureStudioSchema();
  const pool=getVastuPool();
  if(data.action==='send'){
    const challenge=randomBytes(24).toString('hex');
    const code=String(randomInt(100000,1000000));
    await pool.execute('DELETE FROM lhasa_estimate_otp WHERE expires<=UTC_TIMESTAMP()');
    await pool.execute('DELETE FROM lhasa_otp_limits WHERE resets<=UTC_TIMESTAMP() AND next_send<=UTC_TIMESTAMP()');
    const db=await pool.getConnection();
    try {
      await db.beginTransaction();
      await db.execute(`INSERT INTO lhasa_otp_limits(phone,next_send,resets)
        VALUES(?,UTC_TIMESTAMP(),UTC_TIMESTAMP()+INTERVAL 1 HOUR)
        ON DUPLICATE KEY UPDATE sends=sends`,[phone]);
      const [rows]=await db.execute<import('mysql2').RowDataPacket[]>(
        `SELECT GREATEST(TIMESTAMPDIFF(SECOND,UTC_TIMESTAMP(),next_send),
          IF(sends>=5,TIMESTAMPDIFF(SECOND,UTC_TIMESTAMP(),resets),0)) AS wait_seconds
          FROM lhasa_otp_limits WHERE phone=? FOR UPDATE`,[phone]);
      const retryAfter=Number(rows[0].wait_seconds);
      if(retryAfter>0){
        await db.rollback();
        return reply({error:'Please wait before requesting another code.',retryAfter},429);
      }
      await db.execute(`UPDATE lhasa_otp_limits SET sends=sends+1,
        next_send=UTC_TIMESTAMP()+INTERVAL 60 SECOND WHERE phone=?`,[phone]);
      if(config){
        // Bound SMS spend across all phone numbers and application workers.
        await db.execute(`INSERT INTO lhasa_otp_limits(phone,next_send,resets)
          VALUES('sms-global',UTC_TIMESTAMP(),UTC_TIMESTAMP()+INTERVAL 1 HOUR)
          ON DUPLICATE KEY UPDATE sends=sends`);
        const [quota]=await db.execute<import('mysql2').ResultSetHeader>(
          "UPDATE lhasa_otp_limits SET sends=sends+1 WHERE phone='sms-global' AND sends<100");
        if(!quota.affectedRows){
          await db.rollback();
          return reply({error:'SMS limit reached. Please try later.'},429);
        }
      }
      await db.execute('DELETE FROM lhasa_estimate_otp WHERE phone=?',[phone]);
      await db.execute(`INSERT INTO lhasa_estimate_otp(phone,challenge,code_hash,expires)
        VALUES(?,?,?,UTC_TIMESTAMP()+INTERVAL 5 MINUTE)`,[phone,challenge,otpHash(secret,challenge,code)]);
      await db.commit();

    } catch(error) {
      await db.rollback();
      throw error;
    } finally {
      db.release();
    }
    if(!config) return reply({challenge,preview:code,retryAfter:60});
    if(!await sendCode(config,phone,code).catch(()=>false)){
      await pool.execute('DELETE FROM lhasa_estimate_otp WHERE phone=? AND challenge=?',[phone,challenge]);
      return reply({error:'Could not send the code. Try again in one minute.',retryAfter:60},503);
    }
    return reply({challenge,retryAfter:60});
  }
  if(typeof data.challenge!=='string' || typeof data.code!=='string' || data.action!=='verify' || !/^[a-f0-9]{48}$/.test(data.challenge) || !/^\d{6}$/.test(data.code))
    return reply({error:'Enter the six-digit code.'},400);
  const proof=randomBytes(32).toString('hex');
  const storedProof=proofHash(phone,proof);
  const hash=otpHash(secret,data.challenge,data.code);
  const [result]=await pool.execute<import('mysql2').ResultSetHeader>(
    `UPDATE lhasa_estimate_otp SET attempts=attempts+1,proof=IF(code_hash=?,?,NULL),
     expires=IF(code_hash=?,UTC_TIMESTAMP()+INTERVAL 30 MINUTE,expires)
     WHERE phone=? AND challenge=? AND attempts<5 AND expires>UTC_TIMESTAMP() AND proof IS NULL`,
    [hash,storedProof,hash,phone,data.challenge]);
  if(result.affectedRows){
    const [rows]=await pool.execute<import('mysql2').RowDataPacket[]>('SELECT 1 FROM lhasa_estimate_otp WHERE phone=? AND proof=?',[phone,storedProof]);
    if(rows.length) return reply({proof});
  }
  return reply({error:'Code invalid or expired. Check the code or request another.'},400);
}
