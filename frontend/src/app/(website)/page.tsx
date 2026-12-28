import { WorkTour } from '@/components/website/WorkTour';
import { TrustStats } from '@/components/website/TrustStats';
import { ToolsSection } from '@/components/website/ToolsSection';
import { PublicScrollReveals } from '@/components/layout/PublicScrollReveals';
import { EditorialHero } from '@/components/website/EditorialHero';
import { SelectedProjectsRow } from '@/components/website/SelectedProjectsRow';
import { ServicesShowcase } from '@/components/website/ServicesShowcase';
import { StudioStory } from '@/components/website/StudioStory';
import { ProcessWalkthrough } from '@/components/website/ProcessWalkthrough';
import { Testimonial } from '@/components/website/Testimonial';
import { CtaBanner } from '@/components/website/CtaBanner';
import { FaqSection } from '@/components/website/FaqSection';

export const metadata = {
  title: 'Interior Designers in Delhi NCR',
  description: 'Explore residential and commercial interiors by Lhasa Interiors in Delhi NCR. Browse projects, plan your rooms and book a design consultation.',
  alternates: { canonical: '/' },
};

export default function HomePage() {
  return (
    <main id="home-content" tabIndex={-1} className="flex-1 bg-soft-cream">
      <PublicScrollReveals />
      <EditorialHero />
      <WorkTour />
      <TrustStats />
      <SelectedProjectsRow />
      <ServicesShowcase />
      <StudioStory />
      <ToolsSection />
      <ProcessWalkthrough />
      <Testimonial />
      <FaqSection />
      <CtaBanner />
    </main>
  );
}
