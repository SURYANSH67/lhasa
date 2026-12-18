import { VastuPlanner } from '@/components/website/VastuPlanner';
export const metadata = { title: '2D & 3D Interior Designer | Lhasa Interiors' };
export default function Designer({ searchParams }: { searchParams: { project?: string } }) {
  return (
    <main className="flex-1 bg-soft-cream">
      <VastuPlanner key={searchParams.project} designer projectKey={searchParams.project} />
    </main>
  );
}
