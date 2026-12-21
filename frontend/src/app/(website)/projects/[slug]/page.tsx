import { notFound } from 'next/navigation';
import { projectsData } from '@/lib/projectsData';
import { ProjectDetail } from '@/components/website/ProjectDetail';

export function generateStaticParams() {
  return projectsData.map((project) => ({
    slug: project.slug,
  }));
}

export default function ProjectDetailPage({ params }: { params: { slug: string } }) {
  const project = projectsData.find((p) => p.slug === params.slug);

  if (!project) {
    notFound();
  }

  return <ProjectDetail project={project}/>;
}
