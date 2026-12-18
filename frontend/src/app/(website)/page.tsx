import { ToolsSection } from '@/components/website/ToolsSection';
import React from 'react';
import { EditorialHero } from '@/components/website/EditorialHero';
import { SelectedProjectsRow } from '@/components/website/SelectedProjectsRow';
import { ServicesShowcase } from '@/components/website/ServicesShowcase';
import { StudioStory } from '@/components/website/StudioStory';
import { ProcessWalkthrough } from '@/components/website/ProcessWalkthrough';
import { WhyLhasa } from '@/components/website/WhyLhasa';
import { Testimonial } from '@/components/website/Testimonial';
import { CtaBanner } from '@/components/website/CtaBanner';
import { TrustStats } from '@/components/website/TrustStats';
import { FaqSection } from '@/components/website/FaqSection';

export default function HomePage() {
  return (
    <main className="flex-1 bg-soft-cream">
      {/* Section 1: Hero */}
      <EditorialHero />

      <TrustStats />

      {/* Section 2: Featured Projects */}
      <SelectedProjectsRow />

      <ToolsSection />

      {/* Section 4: Services */}
      <ServicesShowcase />

      {/* Section 5: About Lhasa Interiors */}
      <StudioStory />

      {/* Section 6: Design Process */}
      <ProcessWalkthrough />

      {/* Section 7: Why Choose Us */}
      <WhyLhasa />

      {/* Section 8: Testimonials */}
      <Testimonial />

      {/* Section 9: Common Questions */}
      <FaqSection />

      {/* Section 10: Consultation CTA */}
      <CtaBanner />
    </main>
  );
}
