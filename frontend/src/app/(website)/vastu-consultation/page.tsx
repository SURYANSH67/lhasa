import { VastuBookingForm } from '@/components/website/VastuBookingForm';
export const metadata = { alternates: { canonical: '/vastu-consultation' }, title: 'Vastu Consultation', description: 'Book an online, studio or on-site consultation with a Lhasa Interiors Vastu expert.' };
export default function Page() {
  return <main className="flex-1 bg-soft-cream"><VastuBookingForm /></main>;
}
