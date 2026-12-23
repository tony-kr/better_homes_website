/*
  The room landing pages: /livingroom, /modularkitchen, /bedroom.

  Everything on a page is written here: search title and description, copy,
  the slices of the dial, and which site photographs to show. The build
  (prerender.mjs) reads the same file, so what Google sees is what people see.

  Copy rule from the client brief: no numerical claims.

  slices: `at` is a point in the 3D house (three.js metres) the camera turns
  to while that slice is chosen; `to` is the section the slice opens.
*/
export const SITE = 'https://www.betterhomesindia.com';

export const roomPages = [
  {
    slug: 'livingroom',
    room: 'living',
    name: 'Living room',
    scope: 'Living',
    title: 'Living Room Interior Design in Bengaluru | Better Homes',
    description:
      'Living room interiors in Bengaluru: seating layouts, TV units and panelling, false ceilings and lighting. Explore the room in 3D, see our work and ask for a free estimate.',
    h1: 'Living room interior',
    lede: 'Seating, TV wall, ceiling and lighting, designed as one room and built by one team.',
    stillAlt: 'Living room with a cream sofa, round stone coffee table, walnut slat panels and a marble wall lit from above',
    view: { position: [7.2, 1.6, -0.9], target: [2.2, 1.2, -3.7], fov: 50 },
    slices: [
      { label: 'Layouts', note: 'Where the sofa goes decides how everyone moves.', to: 'layouts', at: [3.6, 0.65, -4.2] },
      { label: 'TV wall', note: 'Panelling, storage and wiring, planned as one unit.', to: 'tv-wall', at: [0.2, 1.3, -3.0] },
      { label: 'Lighting', note: 'Ceiling, wall and lamp light, on separate switches.', to: 'lighting', at: [0.3, 2.75, -4.7] },
      { label: 'Materials', note: 'Laminate, veneer, stone and fabric, compared.', to: 'materials', at: [0.2, 1.7, -4.7] },
      { label: 'Our work', note: 'Living rooms photographed on site.', to: 'projects', at: [1.2, 1.6, -5.9] },
      { label: 'Estimate', note: 'Tell us about your room and get a free estimate.', to: 'estimate', at: [3.4, 0.45, -2.6] }
    ],
    sections: [
      {
        id: 'layouts',
        kind: 'plans',
        title: 'Start with where people sit',
        intro:
          'A living room works when you can walk through it without crossing in front of the television, and talk without raising your voice. These are the arrangements we draw most often for apartments and houses in Bengaluru.',
        items: [
          { plan: 'l-sofa', name: 'L-shaped sofa', body: 'Tucks into a corner and leaves the middle of the room open. A good fit when the living room is also the way to the balcony.', watch: 'Keep the short arm away from the main walkway.' },
          { plan: 'facing', name: 'Two sofas, face to face', body: 'Made for families who host. Everyone sees each other, and the television becomes secondary.', watch: 'Needs a wider room, so there is space to walk behind.' },
          { plan: 'sofa-chairs', name: 'Sofa with two chairs', body: 'The most flexible option. The chairs turn towards the television, the window or the conversation.', watch: 'Choose chairs light enough to move by hand.' },
          { plan: 'open-plan', name: 'Open living and dining', body: 'A rug, a low console or a slatted partition marks where one room ends and the next begins, without a wall.', watch: 'Repeat one wood or stone in both halves so they read as one home.' }
        ]
      },
      {
        id: 'tv-wall',
        kind: 'story',
        title: 'A TV wall that hides the wires',
        photo: 40,
        photoAlt: 'Wall-mounted TV unit with a white marble-look panel, wood slats and an open shelf partition beside it',
        body: [
          'The TV unit is usually the largest piece of joinery in a living room, so it sets the tone for everything else. We plan the panel, the storage and the electrical points together, before any wood is cut.',
          'A floating base unit keeps the floor clear and easy to mop. A back panel in laminate, veneer or a stone finish carries the wiring behind it. Slats or an open shelf at one side soften the edge, and can double as a partition to the dining area.'
        ],
        points: ['Television height set from your sofa, not from a standard', 'Sockets, set-top box and router placed inside the unit', 'Closed storage for the things you would rather not see', 'Access panels, so a cable can be changed later']
      },
      {
        id: 'lighting',
        kind: 'notes',
        title: 'Light it in layers',
        intro: 'One bright ceiling light flattens a room. Several softer ones give it depth, and let the same space suit a family evening, a film or a festival.',
        items: [
          { name: 'Ceiling light', body: 'A false ceiling with a cove hides the source and washes the room evenly. Keep the profile simple, and the ceiling will feel higher.' },
          { name: 'Wall light', body: 'Spotlights aimed at a textured panel, a slatted wall or a painting pull the eye to the best part of the room.' },
          { name: 'Lamp light', body: 'A floor or table lamp beside the sofa is the light you will use most after dinner.' },
          { name: 'Daylight', body: 'Sheer curtains behind heavier ones let you soften the afternoon sun without losing the view.' }
        ]
      },
      {
        id: 'materials',
        kind: 'table',
        title: 'What to use, and where',
        intro: 'No single finish is best everywhere. This is how the common ones behave in a living room.',
        head: ['Finish', 'Works well for', 'Worth knowing'],
        rows: [
          ['Laminate', 'TV units, storage, everyday surfaces', 'Hard-wearing and easy to wipe. Edges need careful finishing.'],
          ['Veneer', 'Feature panels, partitions, doors', 'Real wood grain, so every sheet differs. Needs polish and some care in direct sun.'],
          ['PU paint', 'Smooth, seamless units in any colour', 'A refined finish. Deep scratches are harder to repair on site.'],
          ['Marble and stone', 'Feature walls, table tops, flooring', 'Cool and lasting. Natural marble can stain, so seal it and wipe spills early.'],
          ['Slatted and fluted panels', 'TV walls, partitions, column covers', 'Adds texture and hides joints. Grooves need regular dusting.']
        ]
      }
    ],
    work: {
      title: 'Living rooms we have built',
      intro: 'Photographed on site, in homes we worked on.',
      photos: [
        [40, 'TV unit with marble-look panel, floating wood base and slatted partition'],
        [65, 'Panelled TV wall with backlit wood slats and a long base unit'],
        [44, 'Living room with a marble-finish TV wall and an open shelf partition'],
        [57, 'Window wall framed with angled open shelving and a storage bench'],
        [14, 'Two-tone wood TV panel with dark fluted boards and a floating unit'],
        [3, 'Dark wood TV panel with concealed edge lighting and floating storage']
      ]
    },
    faqs: [
      ['How do I plan a small living room?', 'Leave the walking route clear first, then place the seating around it. Wall-mounted units, a sofa with visible legs and one large rug make a small room feel calmer than several small pieces.'],
      ['Is a false ceiling necessary?', 'No. It is useful for hiding wiring, beams and cove lighting, but in a room with a low ceiling, a partial false ceiling or simple surface lights can look better.'],
      ['Which finish is best for a TV unit?', 'Laminate suits most homes because it is durable and simple to clean. Veneer or PU paint gives a richer look for panels that are not touched as often.'],
      ['Can the living room and dining area be designed together?', 'Yes, and in an open plan it helps. Designing both at once lets the lighting, flooring and wood tones carry across, with a partition or console marking the change.'],
      ['Can I see the design before work starts?', 'Yes. We work from a measured plan and a 3D view, so you can approve the layout and finishes before anything is made.']
    ],
    estimate: { title: 'Planning your living room?', body: 'Send us a floor plan or a few photos of the room as it is today. We will call you back to understand what you need and share a free estimate.' }
  },

  {
    slug: 'modularkitchen',
    room: 'kitchen',
    name: 'Modular kitchen',
    scope: 'Kitchen',
    title: 'Modular Kitchen Design in Bengaluru | Better Homes',
    description:
      'Modular kitchens in Bengaluru: L-shaped, U-shaped, parallel and island layouts, cabinet finishes, worktops and storage. Explore one in 3D and ask for a free estimate.',
    h1: 'Modular kitchen',
    lede: 'Planned around how you cook, then built with cabinets, stone, wiring and plumbing handled together.',
    stillAlt: 'Modular kitchen with walnut tall units, a marble island, built-in hob and stone pendant lights',
    view: { position: [12.6, 1.6, -5.4], target: [15.6, 1.15, -2.7], fov: 56 },
    slices: [
      { label: 'Layouts', note: 'Straight, L, U, parallel or island: what suits your room.', to: 'layouts', at: [14.1, 0.6, -2.9] },
      { label: 'Cabinets', note: 'The box, the door and the finish, explained simply.', to: 'cabinets', at: [16.1, 1.5, -1.6] },
      { label: 'Worktops', note: 'Granite, quartz and more, compared for Indian cooking.', to: 'worktops', at: [14.1, 0.95, -2.2] },
      { label: 'Storage', note: 'Drawers, corners and tall units that earn their space.', to: 'storage', at: [16.2, 0.6, -4.8] },
      { label: 'Our work', note: 'Kitchens photographed on site.', to: 'projects', at: [16.8, 1.7, -4.9] },
      { label: 'Estimate', note: 'Share your kitchen plan and get a free estimate.', to: 'estimate', at: [15.3, 1.25, -2.2] }
    ],
    sections: [
      {
        id: 'layouts',
        kind: 'plans',
        title: 'Which layout fits your kitchen?',
        intro:
          'The hob, the sink and the fridge are the three places you walk between all day. A good layout keeps them close, with clear counter space in between.',
        items: [
          { plan: 'k-straight', name: 'Straight', body: 'Everything on one wall. Right for compact apartments and open kitchens that share space with the dining area.', watch: 'Go up to the ceiling to make up for the shorter counter.' },
          { plan: 'k-l', name: 'L-shaped', body: 'Two walls meet at a corner, leaving the floor open. It suits most Bengaluru apartments and leaves space for a small table.', watch: 'Plan the corner early. It is the easiest place to lose storage.' },
          { plan: 'k-parallel', name: 'Parallel', body: 'Two counters face each other. Cooking on one side and washing on the other makes it very efficient.', watch: 'Leave enough space for two people to pass with drawers open.' },
          { plan: 'k-u', name: 'U-shaped', body: 'Three walls of counter and storage. The best choice when more than one person cooks.', watch: 'Needs a wider room, and good light in both corners.' },
          { plan: 'k-island', name: 'Island', body: 'A free-standing counter for preparing, serving and sitting. It turns the kitchen into the place where everyone gathers.', watch: 'Decide early if it carries a hob or sink, because wiring and pipes go under the floor.' }
        ]
      },
      {
        id: 'cabinets',
        kind: 'table',
        title: 'Cabinets: the box and the door',
        intro: 'A modular cabinet has two parts. The box takes the weight and the moisture. The door, or shutter, is what you see and touch.',
        head: ['Material', 'Where we suggest it', 'Worth knowing'],
        rows: [
          ['Boiling water proof plywood', 'Sink unit and base cabinets', 'The safest choice where water is likely.'],
          ['Moisture resistant plywood', 'Wall units and tall units', 'Strong and holds screws well. Keep it away from standing water.'],
          ['High density moisture resistant board', 'Shutters and dry cabinets', 'Very smooth, so it takes paint and acrylic neatly.'],
          ['Laminate shutters', 'Everyday kitchens', 'Tough, easy to clean and available in many textures.'],
          ['Acrylic shutters', 'Glossy, bright kitchens', 'Reflective and colourful. Shows fingerprints more than matt finishes.'],
          ['PU painted shutters', 'Matt or shaped doors', 'Seamless edges and any colour. Treat it gently around heavy vessels.'],
          ['Glass shutters', 'Display and wall units', 'Lightens a run of closed cabinets. Best for things you like to see.']
        ]
      },
      {
        id: 'worktops',
        kind: 'notes',
        title: 'Worktops for real Indian cooking',
        intro: 'Turmeric, hot kadais, wet grinding and daily scrubbing: the counter takes all of it.',
        items: [
          { name: 'Granite', body: 'Handles heat well and hides marks, especially in darker shades. Each slab is different, so choose yours in person.' },
          { name: 'Quartz', body: 'Even colour and very low absorption, so stains wipe off more easily. Use a trivet, because strong direct heat can mark it.' },
          { name: 'Sintered stone', body: 'Thin, dense and resistant to heat and stains. It needs skilled cutting and well-supported edges.' },
          { name: 'Marble', body: 'Beautiful on an island used for serving. Lemon, tamarind and turmeric can mark it, so it is less suited beside the hob.' }
        ]
      },
      {
        id: 'storage',
        kind: 'story',
        title: 'Storage you can reach',
        photo: 34,
        photoAlt: 'L-shaped modular kitchen with sage green base units, cream wall cabinets, patterned tiles and a built-in oven tower',
        body: [
          'Before drawing a cabinet, we ask what goes inside it: the pressure cookers, the tins of atta and rice, the mixer, the gas cylinder. The kitchen is then divided around those things.',
          'Drawers bring everything to you, so they work better than shelves below the counter. Wall units suit what you use often and what is light. Lofts are for the vessels that come out at festivals.'
        ],
        points: ['Deep drawers for vessels, shallow ones for cutlery and spices', 'A corner unit that swings or slides out', 'A tall pantry unit for groceries', 'A ventilated space for the gas cylinder', 'Points for the mixer, oven, chimney and water purifier']
      }
    ],
    work: {
      title: 'Kitchens we have built',
      intro: 'Photographed on site, in homes we worked on.',
      photos: [
        [34, 'L-shaped kitchen in sage green and cream with a built-in oven tower'],
        [16, 'Straight kitchen in walnut finish with black glass units and a built-in oven'],
        [22, 'L-shaped kitchen with dark wood base units, white wall units and a pale worktop'],
        [18, 'Glossy white L-shaped kitchen with a dark worktop and cove lighting'],
        [58, 'Sage green kitchen with a dark stone worktop and open display units'],
        [10, 'Turquoise and white kitchen with a dark stone worktop']
      ]
    },
    faqs: [
      ['What is a modular kitchen?', 'A kitchen made from separate cabinet units, built to measure in a workshop and assembled in your home. Units can be repaired or replaced one at a time.'],
      ['Which layout is best for a small kitchen?', 'A straight or L-shaped layout usually works best, with wall units up to the ceiling. If the room is long and narrow, a parallel kitchen gives more counter space.'],
      ['Is plywood or MDF better for kitchen cabinets?', 'Use water-resistant plywood for base units and around the sink. MDF and denser boards have a smoother face, so they suit painted shutters in dry areas.'],
      ['Granite or quartz: which should I choose?', 'Granite is more forgiving with hot vessels. Quartz has a more even look and resists stains well. If you cook on high heat daily and rarely use a trivet, granite is the simpler choice.'],
      ['Can you renovate an existing kitchen?', 'Yes. Renovation is one of our services. We check the plumbing, wiring and walls first, then plan what can stay and what should change.'],
      ['Do you handle plumbing and electrical work too?', 'Yes. Electrical, plumbing, tiling, false ceiling and painting are all part of what we do, so the points are placed to match the cabinets.']
    ],
    estimate: { title: 'Planning a new kitchen?', body: 'Send us your floor plan or a few photos of the kitchen as it is today. We will call you back to understand how you cook and share a free estimate.' }
  },

  {
    slug: 'bedroom',
    room: 'bedroom',
    name: 'Bedroom',
    scope: 'Bedroom',
    title: 'Bedroom Interior Design in Bengaluru | Better Homes',
    description:
      'Bedroom interiors in Bengaluru: bed layouts, sliding and hinged wardrobes, headboards, lighting and finishes. Explore a bedroom in 3D and ask for a free estimate.',
    h1: 'Bedroom interior',
    lede: 'A calm room with a place for everything: bed, wardrobe, dresser and light, planned together.',
    stillAlt: 'Bedroom with an upholstered headboard, white bedding, a terracotta throw and warm bedside lamps',
    view: { position: [12.6, 1.6, -9.0], target: [15.0, 1.05, -12.9], fov: 56 },
    slices: [
      { label: 'Layouts', note: 'Place the bed first. Everything else follows.', to: 'layouts', at: [14.5, 0.55, -12.0] },
      { label: 'Wardrobes', note: 'Sliding, hinged or walk-in, and what goes inside.', to: 'wardrobes', at: [17.6, 1.35, -9.5] },
      { label: 'Lighting', note: 'Soft, low and within reach of the bed.', to: 'lighting', at: [15.9, 0.85, -13.0] },
      { label: 'Materials', note: 'Finishes that feel warm and stay quiet.', to: 'materials', at: [14.0, 1.0, -13.5] },
      { label: 'Our work', note: 'Bedrooms and wardrobes photographed on site.', to: 'projects', at: [14.5, 2.1, -13.5] },
      { label: 'Estimate', note: 'Tell us about your bedroom and get a free estimate.', to: 'estimate', at: [14.6, 0.5, -10.9] }
    ],
    sections: [
      {
        id: 'layouts',
        kind: 'plans',
        title: 'Place the bed first',
        intro: 'The bed is the largest thing in the room. Once it has the right wall, the wardrobe, dresser and desk usually fall into place.',
        items: [
          { plan: 'b-centre', name: 'Bed in the centre', body: 'Walking space and a bedside table on both sides. The most comfortable choice for a couple.', watch: 'Check that wardrobe doors can open fully at the foot of the bed.' },
          { plan: 'b-corner', name: 'Bed against a wall', body: 'Frees the floor for play or a desk. It suits children’s rooms and guest rooms.', watch: 'Drawers under the bed should open on the free side.' },
          { plan: 'b-dresser', name: 'Wardrobe with a dresser', body: 'One wall holds the wardrobe, mirror and dressing table as a single unit, so the other walls stay calm.', watch: 'Put the mirror where daylight falls on your face, not behind you.' },
          { plan: 'b-walkin', name: 'Walk-in wardrobe', body: 'A partition or a short passage gives clothes their own space, and keeps clutter out of sight.', watch: 'It needs its own light and some ventilation.' }
        ]
      },
      {
        id: 'wardrobes',
        kind: 'story',
        title: 'Wardrobes, from the inside out',
        photo: 33,
        photoAlt: 'Walk-in wardrobe with dark glass sliding doors, warm wood frame and lit display shelves',
        body: [
          'Sliding doors save space, because nothing swings into the room. Hinged doors show you the whole wardrobe at once and cost you some floor in front. If the gap beside the bed is narrow, sliding is usually the answer.',
          'The inside matters more than the door. We plan it from what you own: sarees and long dresses need tall hanging space, shirts need less, and folded clothes do best on shelves you can see.'
        ],
        points: ['Long and short hanging, side by side', 'Drawers at a comfortable height, with one that locks', 'Lofts above for suitcases and blankets', 'A mirror inside the door or on the sliding panel', 'Light inside deep or dark wardrobes']
      },
      {
        id: 'lighting',
        kind: 'notes',
        title: 'Lighting that helps you slow down',
        intro: 'Bedrooms need less light than most people plan for, but it has to be in the right places.',
        items: [
          { name: 'Bedside', body: 'A lamp or wall light on each side, with its own switch, so one person can read while the other sleeps.' },
          { name: 'Cove', body: 'A warm glow around the ceiling or behind the headboard lights the room without shining in your eyes.' },
          { name: 'Wardrobe and dresser', body: 'Light the face from both sides of the mirror, and put a light inside the wardrobe, not only on the ceiling.' },
          { name: 'Curtains', body: 'A blackout layer for sleep and a sheer one for the morning. Plan the curtain track with the ceiling, not after it.' }
        ]
      },
      {
        id: 'materials',
        kind: 'table',
        title: 'Finishes for a quieter room',
        intro: 'Softer surfaces absorb sound and feel warmer to touch. Use the harder ones where hands and suitcases land.',
        head: ['Finish', 'Works well for', 'Worth knowing'],
        rows: [
          ['Matt laminate', 'Wardrobes and bedside units', 'Easy to clean and hides fingerprints.'],
          ['Veneer', 'Headboard walls and doors', 'Warm natural grain. Needs polish and care in direct sun.'],
          ['Upholstered panels', 'Headboards', 'Comfortable to lean on and softens sound. Choose a fabric that can be wiped or removed.'],
          ['Tinted or fluted glass', 'Sliding wardrobe doors', 'Feels light and reflective. Shows more of what is inside.'],
          ['Wood-look flooring', 'Bedroom floors', 'Warmer underfoot than tile. Keep it away from wet areas.']
        ]
      }
    ],
    work: {
      title: 'Bedrooms and wardrobes we have built',
      intro: 'Photographed on site, in homes we worked on.',
      photos: [
        [33, 'Walk-in wardrobe with dark glass sliding doors and lit wood shelves'],
        [1, 'Two-tone wood wardrobe with open shelves, dresser and cove-lit ceiling'],
        [43, 'Grey bedroom with sliding wardrobe, dresser and upholstered headboard'],
        [32, 'Cream and peach wardrobe with gold inlay beside a fluted wood wall'],
        [37, 'White hinged wardrobe with wood drawers, dresser and open shelves'],
        [25, 'Sliding wardrobe in dark wood with a full-height mirror panel']
      ]
    },
    faqs: [
      ['Sliding or hinged wardrobe: which is better?', 'Choose sliding when space in front of the wardrobe is tight. Choose hinged when you want to see everything at once and have the floor space for the doors to open.'],
      ['How do I make a small bedroom feel larger?', 'Take the wardrobe up to the ceiling, use light matt finishes, and keep the floor visible with wall-mounted bedside units. A mirrored panel also helps.'],
      ['Can a dressing table be part of the wardrobe?', 'Yes. Building the mirror, drawers and dresser into the same unit saves space and keeps the room tidy.'],
      ['Which wardrobe finish is easiest to maintain?', 'Matt laminate. It hides fingerprints, resists scratches well and only needs a damp cloth.'],
      ['Can you design a children’s bedroom?', 'Yes. We plan for study, sleep and play, and choose units that can be changed as the child grows.']
    ],
    estimate: { title: 'Planning a bedroom?', body: 'Send us a floor plan or a few photos of the room as it is today. We will call you back to understand what you need and share a free estimate.' }
  }
];

export const roomPageFor = (path) => {
  const slug = path.replace(/^\/|\/$/g, '').toLowerCase();
  return roomPages.find((p) => p.slug === slug);
};
export const roomPageByRoom = (room) => roomPages.find((p) => p.room === room);
