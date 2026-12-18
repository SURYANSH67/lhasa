export const designTools = [
  {
    name: 'Vastu Planner',
    href: '/vastu-planner',
    image: '/luxury-forecourt-plum.webp',
    description: 'Check room placements and explore traditional Vastu guidance.',
    action: 'Check My Vastu',
  },
  {
    name: '2D & 3D Interior Designer',
    href: '/interior-designer',
    image: '/designer-kitchen-plum.webp',
    description: 'Arrange furniture, choose finishes and walk through your plan.',
    action: 'Design My Home',
  },
];
export const toolLinks = [...designTools, { name: 'My Projects', href: '/my-projects' }];
export function projectUrl(tool: 'vastu-planner' | 'interior-designer', key: string) {
  return '/' + tool + '?project=' + encodeURIComponent(key);
}
