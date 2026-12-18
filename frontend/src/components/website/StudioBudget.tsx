import { allowance, money } from '@/lib/studio';
import type { Design } from '@/lib/floorplan/interiors';
import Link from 'next/link';
export default function StudioBudget({ design }: { design: Design }) {
  const { groups, total } = allowance(design);
  const styles = Array.from(new Set(Object.values(design.finishes).map((f) => f.theme))).filter(Boolean);
  const query = new URLSearchParams({
    studio: 'design',
    style: styles.join(', '),
    items: String(design.items.length),
    estimate: String(total),
  });
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#eadcea] bg-[#fcf8fc] p-4 text-sm">
      <details className="max-w-lg">
        <summary className="cursor-pointer font-medium text-coffee-brown">
          My design · {design.items.length} items · Rough allowance {money(total)}
        </summary>
        {Object.entries(groups).map(([name, value]) => (
          <div key={name} className="mt-2 flex justify-between">
            <span>{name}</span>
            {money(value)}
          </div>
        ))}
        <p className="mt-3 text-xs leading-5">
          Planning guide only. Uses item footprints or front areas at studio square-foot rates. Matte uses
          Classic, marble and brass use Luxury, other finishes use Premium. Excludes room surfaces,
          installation and tax. The full project quote is calculated separately.
        </p>
      </details>
      <Link href={'/get-a-quote?' + query} className="rounded-full bg-coffee-brown px-5 py-2 text-white">
        Get my professional quotation →
      </Link>
    </div>
  );
}
