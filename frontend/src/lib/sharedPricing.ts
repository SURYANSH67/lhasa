import type { RowDataPacket } from 'mysql2';
import { getVastuPool } from './vastuDb';
import { defaultPricingConfig, type PricingConfiguration } from './pricingEngine';
import { ensureStudioSchema } from './studioDb';

export async function sharedPricing(): Promise<PricingConfiguration> {
  await ensureStudioSchema();
  const [rows] = await getVastuPool().execute<RowDataPacket[]>(
    "SELECT configuration FROM lhasa_pricing_rules WHERE rule_key='estimate' AND active=1");
  return rows[0]?.configuration ?? defaultPricingConfig;
}

export function validRates(input:unknown, template:object=defaultPricingConfig):boolean {
  if (!input || typeof input!=='object' || Array.isArray(input) ||
      Object.keys(input).length!==Object.keys(template).length) return false;
  return Object.entries(template).every(([key,sample])=>{
    const value=(input as Record<string,unknown>)[key];
    if (typeof sample==='object') return validRates(value,sample);
    if (typeof value!=='number' || !Number.isFinite(value)) return false;
    if (key==='gstPercent') return value>=0 && value<=100;
    if (key==='materialRatio' || key.endsWith('AreaShare')) return value>=0 && value<=1;
    return value>0 && value<=(key==='baseRatePerSqft'?1000000:100);
  });
}
