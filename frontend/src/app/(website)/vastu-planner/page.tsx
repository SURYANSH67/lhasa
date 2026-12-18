import { configured } from '@/lib/vastuCheckout';
import React from 'react';
import { VastuPlanner } from '@/components/website/VastuPlanner';

export const metadata = {
  title: 'Vastu Planner | Lhasa Interiors',
  description: 'Get a preliminary, room-by-room Vastu layout review for your home from Lhasa Interiors.',
};

export default function VastuPlannerPage({searchParams}:{searchParams:{project?:string}}) {
  return <main className="flex-1 bg-soft-cream"><VastuPlanner checkoutEnabled={configured()} key={searchParams.project} projectKey={searchParams.project} /></main>;
}
