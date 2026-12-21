export const designTools = [
  {
    name: 'Vastu Consultation',
    href: '/vastu-consultation',
    image: '/luxury-forecourt-plum.webp',
    description: 'Plan your space with guidance from a Vastu expert. Choose an online consultation, studio appointment or on-site visit.',
    action: 'Book a Consultation',
  },
  {
    name: '2D & 3D Interior Designer',
    href: '/interior-designer',
    image: '/designer-kitchen-plum.webp',
    description: 'Explore your interiors in 2D and 3D. Experiment with furniture, colours, materials and layouts before bringing your design to life.',
    action: 'Start Designing',
  },
];
export const toolLinks = [...designTools, { name: 'My Projects', href: '/my-projects' }];
export function projectUrl(tool: 'vastu-planner' | 'interior-designer', key: string) {
  return '/' + tool + '?project=' + encodeURIComponent(key);
}
