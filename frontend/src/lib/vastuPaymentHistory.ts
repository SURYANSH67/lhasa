import {database, typeLabels, type Booking} from './vastuBookings';

type Event = {event_id:string;kind:'capture'|'refund'|'failed';payment_id:string;order_id:string|null;amount:number;recorded:number};
type Entity = {id:string;payment_id?:string;order_id?:string;status:string;currency:string;amount:number};

// Only called after the webhook signature has been verified. Refunds can arrive
// before the capture callback, so match them by payment ID when reading the ledger.
export async function recordPaymentEvent(kind:'failed'|'refund', entity?:Entity) {
  if (!entity || entity.currency!=='INR' || !Number.isSafeInteger(entity.amount) || entity.amount<=0) return false;
  const refund=kind==='refund';
  const payment=refund?entity.payment_id:entity.id;
  if(!payment || !/^pay_[a-zA-Z0-9]+$/.test(payment)) return false;
  if(refund ? entity.status!=='processed'||!/^rfnd_[a-zA-Z0-9]+$/.test(entity.id)
    : entity.status!=='failed'||!/^order_[a-zA-Z0-9]+$/.test(entity.order_id||'')) return false;
  const mode=Number(process.env.RAZORPAY_KEY_ID?.startsWith('rzp_test_'));
  const id=kind+':'+entity.id;
  return database(async q=>{
    if(!refund){
      const [booking]=await q.rows('SELECT id FROM lhasa_vc_bookings WHERE order_id=? AND test_mode=? AND fee=?',[entity.order_id!,mode,entity.amount]);
      if(!booking) return true;
    }
    try {
      await q.run('INSERT INTO lhasa_vc_payment_events(event_id,kind,payment_id,order_id,amount,test_mode,recorded) VALUES(?,?,?,?,?,?,?)',
        [id,kind,payment,entity.order_id||null,entity.amount,mode,Date.now()]);
    } catch(error) {
      if(!(await q.rows('SELECT event_id FROM lhasa_vc_payment_events WHERE event_id=?',[id])).length) throw error;
    }
    return true;
  });
}

export async function paymentHistory(test:boolean){
  return database(async q=>{
    const bookings=await q.rows<Pick<Booking,'id'|'name'|'phone'|'type'|'status'|'fee'|'order_id'|'payment'|'created'>>(
      'SELECT id,name,phone,type,status,fee,order_id,payment,created FROM lhasa_vc_bookings WHERE test_mode=?',[Number(test)]);
    const events=await q.rows<Event>('SELECT event_id,kind,payment_id,order_id,amount,recorded FROM lhasa_vc_payment_events WHERE test_mode=?',[Number(test)]);
    const captures=new Map<string,number>();
    const refunds=new Map<string,Event[]>(), failures=new Map<string,Event[]>();
    for(const e of events){
      if(e.kind==='capture'){captures.set(e.payment_id,Number(e.recorded));continue;}
      const map=e.kind==='refund'?refunds:failures;
      const key=e.kind==='refund'?e.payment_id:e.order_id!;
      const group=map.get(key)||[];
      group.push(e);
      map.set(key,group);
    }
    return bookings.flatMap(b=>{
      const base={booking:b.id,customer:b.name,phone:b.phone,type:typeLabels[b.type],bookingStatus:b.status,order:b.order_id||'',payment:b.payment||'',refund:'',amount:Number(b.fee)};
      const failed=(failures.get(base.order)||[]).filter(e=>e.payment_id!==b.payment)
        .map(e=>({...base,status:'Failed',payment:e.payment_id,time:Number(e.recorded)}));
      if(!b.payment) return failed.length?failed:[{...base,status:b.status==='Payment setup failed'?'Setup failed':b.status==='Cancelled'?'Cancelled':'Pending',time:Number(b.created)}];
      const returned=(refunds.get(b.payment)||[]).map(e=>({...base,status:'Refund',refund:e.event_id.slice(7),amount:Number(e.amount),time:Number(e.recorded)}));
      return [...failed,...returned,{...base,status:'Successful',time:captures.get(b.payment)||0}];
    }).sort((a,b)=>b.time-a.time);
  });
}
export type PaymentRow=Awaited<ReturnType<typeof paymentHistory>>[number];
