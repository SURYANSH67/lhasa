import type {PaymentRow} from './vastuPaymentHistory';

export const istDate=(ms:number)=>new Date(ms+19800000).toISOString().slice(0,10);

export function summary(rows:PaymentRow[],now=Date.now()){
  const today=istDate(now);
  let gross=0,day=0,month=0,refunds=0,undated=0;
  for(const r of rows){
    if(r.status==='Refund') refunds+=r.amount;
    if(r.status!=='Successful') continue;
    gross+=r.amount;
    if(!r.time){undated++;continue;}
    const date=istDate(r.time);
    if(date===today) day+=r.amount;
    if(date.slice(0,7)===today.slice(0,7)) month+=r.amount;
  }
  return {gross,day,month,refunds,net:gross-refunds,undated};
}

function cell(value:string){
  const safe=/^[\s]*[=+@-]/.test(value)?"'"+value:value;
  return '"'+safe.replaceAll('"','""')+'"';
}
export function paymentCsv(rows:PaymentRow[],mode:string){
  const lines=['Mode,Recorded IST,Customer,Phone,Consultation,Booking,Booking status,Order,Payment,Refund,Status,Amount INR,Collection change INR'];
  for(const r of rows){
    const time=r.time?new Date(r.time+19800000).toISOString().slice(0,19).replace('T',' '):'Unknown';
    const amount=(r.amount/100).toFixed(2);
    const change=r.status==='Successful'?amount:r.status==='Refund'?'-'+amount:'0.00';
    lines.push([mode,time,r.customer,r.phone,r.type,r.booking,r.bookingStatus,r.order,r.payment,r.refund,r.status].map(cell).join(',')+','+amount+','+change);
  }
  return '\ufeff'+lines.join('\r\n');
}
