import { VastuPlanner } from '@/components/website/VastuPlanner';
export const metadata = { alternates: { canonical: '/interior-designer' }, title: '2D & 3D Interior Designer' };
export default async function Designer({ searchParams }: { searchParams: Promise<{ project?: string }> }) {
  const {project} = await searchParams;
  return (
    <main className="flex-1 bg-soft-cream">
      <VastuPlanner key={project} designer projectKey={project} />
    </main>
  );
}
