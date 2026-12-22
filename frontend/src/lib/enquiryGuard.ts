import { createHash } from 'node:crypto';
import type { PoolConnection, RowDataPacket } from 'mysql2/promise';

export class EnquiryLimit extends Error {
  constructor() { super('Too many enquiries. Please try again in 10 minutes.'); }
}

// Called inside the lead transaction so a failed booking never consumes quota.
export async function reserveEnquiry(db:PoolConnection, scope:'contact'|'booking'|'estimate',
  phone:string, email:string, content?:string[]) {
  const digits=phone.replace(/\D/g,'').replace(/^91(?=\d{10}$)/,'');
  const address=email.toLowerCase();
  const buckets:[string[],number][]=[];
  if(content) buckets.push([['duplicate',digits,address,...content.map(v=>v.toLowerCase().replace(/\s+/g,' '))],1]);
  buckets.push([['phone',digits],5]);
  if(address) buckets.push([['email',address],5]);
  for(const [parts,limit] of buckets){
    const key=createHash('sha256').update(JSON.stringify([scope,...parts])).digest('hex');
    await db.execute(`INSERT INTO lhasa_enquiry_limits(bucket,hits,expires)
      VALUES(?,0,UTC_TIMESTAMP()+INTERVAL 10 MINUTE)
      ON DUPLICATE KEY UPDATE hits=IF(expires<=UTC_TIMESTAMP(),0,hits),
        expires=IF(expires<=UTC_TIMESTAMP(),UTC_TIMESTAMP()+INTERVAL 10 MINUTE,expires)`,[key]);
    const [rows]=await db.execute<RowDataPacket[]>('SELECT hits FROM lhasa_enquiry_limits WHERE bucket=? FOR UPDATE',[key]);
    if(rows[0].hits>=limit){
      if(limit===1) return false;
      throw new EnquiryLimit();
    }
    await db.execute('UPDATE lhasa_enquiry_limits SET hits=hits+1 WHERE bucket=?',[key]);
  }
  return true;
}
