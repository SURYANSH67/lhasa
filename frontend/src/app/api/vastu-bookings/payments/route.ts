import {NextRequest, NextResponse} from 'next/server';
import {isStudioAdmin} from '@/lib/studioSession';
import {authorized} from '@/lib/vastuBookings';
import {paymentHistory} from '@/lib/vastuPaymentHistory';

export const dynamic='force-dynamic';
export async function GET(req:NextRequest){
  const headers={'Cache-Control':'private, no-store'};
  if(!await isStudioAdmin()) return NextResponse.json({error:'Admin access required.'},{status:403,headers});
  if(!authorized(req.cookies.get('lhasa_vastu_review')?.value))
    return NextResponse.json({error:'Enter the studio access key.'},{status:401,headers});
  try {
    const test=req.nextUrl.searchParams.get('mode')==='test';
    return NextResponse.json({test,rows:await paymentHistory(test)},{headers});
  } catch {
    return NextResponse.json({error:'Unable to load payments. Please retry.'},{status:503,headers});
  }
}
