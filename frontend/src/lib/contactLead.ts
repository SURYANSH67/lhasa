import { reserveEnquiry } from './enquiryGuard';
import { randomUUID } from 'node:crypto';
import { ensureStudioSchema } from './studioDb';
import { getVastuPool } from './vastuDb';

type Contact = { name: string; phone: string; email: string; city: string; message: string; callback?: { propertyType: string; budget: string } };

export async function saveContactLead({ name, phone, email, city, message, callback }: Contact) {
  await ensureStudioSchema();
  const db = await getVastuPool().getConnection();
  const customer = randomUUID();
  const lead = randomUUID();
  try {
    await db.execute('DELETE FROM lhasa_enquiry_limits WHERE expires<=UTC_TIMESTAMP() LIMIT 100');
    await db.beginTransaction();
    if(!await reserveEnquiry(db,'contact',phone,email,[name,city,message])){
      await db.rollback();
      return undefined;
    }
    // Unverified contact details must never overwrite an existing customer's profile.
    await db.execute(
      'INSERT INTO lhasa_customers (id,name,phone,email,city,created_at,updated_at) VALUES (?,?,?,?,?,UTC_TIMESTAMP(3),UTC_TIMESTAMP(3))',
      [customer, name, phone, email, city]
    );
    await db.execute(
      'INSERT INTO lhasa_leads (id,customer_id,status,source,budget,project_type,payload,created_at,updated_at) VALUES (?,?,?,?,?,?,?,UTC_TIMESTAMP(3),UTC_TIMESTAMP(3))',
      [lead, customer, 'New', callback ? 'Homepage callback' : 'Website contact',
        callback?.budget ?? '', callback?.propertyType ?? '',
        JSON.stringify({ message, crm: callback && { propertyType: callback.propertyType } })]
    );
    await db.execute(
      'INSERT INTO lhasa_lead_activities (id,lead_id,event_type,created_at) VALUES (?,?,?,UTC_TIMESTAMP(3))',
      [randomUUID(), lead, 'contact_received']
    );
    await db.commit();
    return lead;
  } catch (error) {
    await db.rollback();
    throw error;
  } finally {
    db.release();
  }
}
