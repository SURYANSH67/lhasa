import { redirect } from 'next/navigation';
import { isStudioAdmin } from '@/lib/studioSession';

export default async function ProjectsLayout({ children }: { children: React.ReactNode }) {
  if (!(await isStudioAdmin())) redirect('/interior-designer');
  return children;
}
