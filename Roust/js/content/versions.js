// The three combat versions differ ONLY in which weapons they hand you.
export const VERSIONS = [
  { id: 'simple', name: 'Lance', icon: 'lance', weapons: ['lance'],
    line: 'Dash through an opened enemy and the lance finishes it by itself.' },
  { id: 'timed', name: 'Blade', icon: 'blade', weapons: ['blade'],
    line: 'Swing in chains, throw attacks back with the shield, dodge late for a flurry.' },
  { id: 'mixed', name: 'All', icon: 'all', weapons: ['lance', 'blade', 'plasma'],
    line: 'Swap between lance, blade and plasma. Each one fights in its own way.' },
];
