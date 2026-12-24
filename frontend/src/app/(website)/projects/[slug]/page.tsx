import { notFound } from 'next/navigation';
import { projectsData } from '@/lib/projectsData';
import { ProjectDetail } from '@/components/website/ProjectDetail';

export function generateStaticParams() {
  return projectsData.map((project) => ({
    slug: project.slug,
  }));
}

export default async function ProjectDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const {slug} = await params;
  const project = projectsData.find((p) => p.slug === slug);

  if (!project) {
    notFound();
  }

  return <ProjectDetail project={project}/>;
}

export async function generateMetadata({params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params;
  const entry=projectsData.find(item=>item.slug===slug);
  if(!entry) notFound();
  return {title:entry.title,description:entry.description,alternates:{canonical:'/projects/'+slug}};
}
