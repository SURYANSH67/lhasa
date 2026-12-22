import { NextRequest, NextResponse } from 'next/server';
import { isStudioAdmin } from '@/lib/studioSession';
import { sharedPricing, validRates } from '@/lib/sharedPricing';
import { getVastuPool } from '@/lib/vastuDb';

export const dynamic='force-dynamic';
export async function GET() {
  return NextResponse.json(await sharedPricing(),{headers:{'Cache-Control':'no-store'}});
}
export async function PUT(req:NextRequest) {
  if (req.headers.get('x-studio-request')!=='1' || !await isStudioAdmin())
    return NextResponse.json({error:'Administrator access required.'},{status:403});
  const rates=await req.json().catch(()=>null);
  if (!validRates(rates)) return NextResponse.json({error:'Check the rates and percentages.'},{status:400});
  await getVastuPool().execute(`INSERT INTO lhasa_pricing_rules(id,rule_key,configuration,updated_at)
    VALUES('estimate','estimate',?,UTC_TIMESTAMP(3))
    ON DUPLICATE KEY UPDATE configuration=?,active=1,updated_at=UTC_TIMESTAMP(3)`,
    [JSON.stringify(rates),JSON.stringify(rates)]);
  return NextResponse.json({ok:true});
}
