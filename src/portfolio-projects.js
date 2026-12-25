export const contactLinks = [
  ['Email', 'alnanraed@gmail.com', 'mailto:alnanraed@gmail.com'],
  ['WhatsApp', '+971562775661', 'https://wa.me/971562775661'],
  ['GitHub', 'github.com/raedalnan', 'https://github.com/raedalnan'],
  ['LinkedIn', 'Raed Alnen', 'https://www.linkedin.com/in/raed-alnen-084122447'],
];

export const projectThumbnails = {
  'qr-paper': {
    src: '/previews/thumb-qr-paper.webp', width: 1920, height: 960,
    alt: '3D illustration of a QR code built from small blocks beside a phone',
  },
  'passport-photo': {
    src: '/previews/thumb-passport-photo.webp', width: 1296, height: 960,
    alt: '3D illustration of a portrait inside passport photo guides',
  },
  'home-design': {
    src: '/previews/thumb-home-designer.webp', width: 1296, height: 960,
    alt: '3D illustration of a furnished living room',
  },
  'little-city': {
    src: '/previews/thumb-little-city.webp', width: 1296, height: 960,
    alt: '3D illustration of a small city with a scooter rider',
  },
};

export const featuredProjects = [
  {
    slug: 'home-design',
    title: 'Home Designer',
    category: 'Browser-based 3D tool',
    description: 'A focused room-planning experience for arranging furniture and exploring a space directly in the browser.',
    detailDescription: 'A browser-based room planner for arranging furniture and exploring spatial ideas in an immediate, visual way.',
    tools: ['React', 'Three.js', 'React Three Fiber'],
    overviewTitle: 'Planning a room should feel as direct as moving through one.',
    overview: 'Home Designer lets you shape a room, add interior walls and openings, choose finishes, and arrange furniture on a collision-aware grid.',
    contributions: [
      'Built the room editor and its grid-snapped furniture placement, movement, and rotation.',
      'Implemented the orbiting 3D room view, adjustable dimensions, and wall and floor finishes.',
      'Added local layout persistence and a searchable catalog of original Blender models.',
    ],
    challengeTitle: 'Keeping a 3D workspace responsive and understandable.',
    challenge: 'Exterior walls can hide the furniture you are trying to place, and layout edits can cause objects and walls to overlap.',
    approach: 'The room fades obstructing exterior walls based on the camera position and checks collisions between furniture, walls, and openings.',
    demo: 'https://home-designer.raed-alnen.com/',
    source: 'https://github.com/raedalnan/home-designer',
  },
  {
    slug: 'little-city',
    title: 'Little City',
    category: 'Interactive experiment',
    description: 'A playful standalone city experience built around movement, discovery, and small environmental details.',
    tools: ['React', 'Three.js', 'Rapier'],
    overviewTitle: 'Explore a miniature city in the browser.',
    overview: 'Little City is a low-poly 3D world with third-person movement and a rideable scooter.',
    contributions: ['Created a custom city environment.', 'Added keyboard and touch controls for movement and riding.', 'Displayed speed and position in a real-time HUD.'],
    challengeTitle: 'Supporting movement across a 3D city.',
    challenge: 'The same streets need to support both walking and riding across desktop and touch devices.',
    approach: 'The game uses Rapier for collisions, a follow camera, and input controls for each device.',
    demo: 'https://little-city.raed-alnen.com/',
    source: 'https://github.com/raedalnan/littleCity',
  },
];

export const projectCards = [
  {
    slug: 'qr-paper',
    interactive: false,
    title: 'QR Paper',
    category: 'Full-stack web app',
    description: 'Free QR codes made in the browser, plus dynamic codes that can point to a new address after they are printed.',
    tools: ['React', 'Node.js', 'PostgreSQL', 'Docker'],
    demo: 'https://smart-qr.raed-alnen.com',
    source: 'https://github.com/RaedAlan/qr.raedgenerator',
  },
  {
    slug: 'passport-photo',
    interactive: false,
    title: 'Passport & Visa Photo Maker',
    category: 'In-browser photo tool',
    description: 'Crops a photo to official passport and visa sizes and checks it, without uploading it anywhere.',
    tools: ['Astro', 'React', 'TypeScript', 'MediaPipe'],
    demo: 'https://passport-photo.raed-alnen.com',
  },
  ...featuredProjects.map(project => ({ ...project, interactive: true })),
];

export const levelUae = {
  title: 'Level UAE',
  category: 'Frontend project',
  description: 'A frontend website for an architecture company in Dubai.',
  demo: 'https://level-uae.raed-alnen.com/',
};
