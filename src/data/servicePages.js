/*
  The service landing pages, one per category in the client's list
  (December 2026). Modular Kitchen already has its page in roomPages.js.

  Same shape as a room page, with pictures in place of the live 3D room: each
  slice of the dial shows a `shot`, a picture made by
  blender/premium-home/service_sets.py and stored in /public/services.
  serviceShots.json says where each picture's marker sits.

  Copy rule from the client brief: no numerical claims. Only promise what the
  studio has said it does.
*/
export const servicePages = [
  {
    slug: 'residentialconstruction',
    name: 'Residential construction',
    scope: 'Construction',
    serviceType: 'Residential construction',
    title: 'Residential Construction in Bengaluru | Better Homes',
    description:
      'House construction in Bengaluru, from foundation and structure to finishes and interiors. See how a home is built, stage by stage, and ask for a free estimate.',
    h1: 'Residential construction',
    lede: 'Your house, built from the ground up by one team, with the interiors planned from the first drawing.',
    stillAlt: 'Two-storey house with a stone ground floor, white upper floor, timber screen and glass balcony',
    cover: 'build-done',
    hub: 'the build',
    hint: 'Tap a slice to watch the house go up',
    play: 4,
    slices: [
      { label: 'Ground', note: 'Everything above depends on what is below.', to: 'foundation', shot: 'build-foundation' },
      { label: 'Structure', note: 'Columns, beams and slabs: the bones of the house.', to: 'structure', shot: 'build-frame' },
      { label: 'Walls', note: 'Rooms take shape, and services go in.', to: 'walls', shot: 'build-walls' },
      { label: 'Finishes', note: 'Stone, timber, glass and paint.', to: 'finishes', shot: 'build-done' },
      { label: 'Planning', note: 'What to settle before work begins.', to: 'planning', shot: 'build-done' },
      { label: 'Estimate', note: 'Tell us about your plot and get a free estimate.', to: 'estimate', shot: 'build-done' }
    ],
    sections: [
      {
        id: 'stages',
        kind: 'steps',
        title: 'How a house goes up',
        intro: 'The same house, seen from the same spot, at each stage of the work. Knowing what happens when makes it easier to plan your visits, your decisions and your payments.',
        steps: [
          { id: 'foundation', shot: 'build-foundation', name: 'Foundation', body: 'The plot is cleared and marked out, and the soil is checked so the foundation suits the ground. Footings, plinth beams and column steel follow. Drainage and water lines that pass under the house are placed now, because reaching them later means breaking the floor.' },
          { id: 'structure', shot: 'build-frame', name: 'Structure', body: 'Columns, beams and slabs rise floor by floor. Each pour of concrete needs time to cure before the next load goes on. This is also the last easy moment to move a staircase or a large opening.' },
          { id: 'walls', shot: 'build-walls', name: 'Walls and services', body: 'Blockwork divides the floors into rooms. Lintels go over the openings, and conduits and pipes are run inside the walls. We mark switches and taps from the furniture layout, so nothing ends up behind a wardrobe.' },
          { id: 'finishes', shot: 'build-done', name: 'Finishes', body: 'Plaster, waterproofing, windows, flooring, paint and joinery complete the house. Because the interiors were planned with the structure, the kitchen, wardrobes and lighting fit without rework.' }
        ]
      },
      {
        id: 'planning',
        kind: 'notes',
        title: 'Settle these before you break ground',
        intro: 'Most delays on a house begin as a decision that was left open. These are the ones worth closing early.',
        items: [
          { name: 'Plot and papers', body: 'Keep the title documents, survey sketch and any existing sanction together. They decide what can be built and how close to the boundary.' },
          { name: 'Light and air', body: 'Decide which rooms want the morning sun and which need shade. In Bengaluru, a shaded west wall and openings on two sides keep a room comfortable.' },
          { name: 'Room to grow', body: 'If another floor is likely one day, say so now. The foundation and columns can be designed to carry it.' },
          { name: 'Water', body: 'Sump, overhead tank, rainwater harvesting and borewell all need a place on the plan, not a corner found later.' }
        ]
      },
      {
        id: 'choices',
        kind: 'table',
        title: 'Materials, compared simply',
        intro: 'There is a right place for each of these. We explain the trade-offs and price the options side by side.',
        head: ['Material', 'Works well for', 'Worth knowing'],
        rows: [
          ['Solid concrete blocks', 'Outer walls and load-heavy areas', 'Strong and familiar to every mason. Heavier, so the structure must allow for it.'],
          ['Hollow clay blocks', 'Walls where heat is a concern', 'Lighter and cooler. Needs care when fixing heavy items.'],
          ['Aerated concrete blocks', 'Inner walls and upper floors', 'Light and quick to lay. Use the right plugs and joint mortar.'],
          ['Natural stone cladding', 'Fronts, plinths and feature walls', 'Ages well. Needs good fixing and sealing against damp.'],
          ['Aluminium and uPVC windows', 'Most openings', 'Low upkeep. Ask about seals and mesh before colour.']
        ]
      }
    ],
    faqs: [
      ['Do you handle both construction and interiors?', 'Yes. We plan and build the house and its interiors as one project, so the structure, services and furniture are drawn together.'],
      ['Can you work with my architect’s drawings?', 'Yes. If you already have drawings, we go through them with you, point out anything that affects cost or timing, and prepare an estimate from them.'],
      ['What decides the cost of building a house?', 'The built-up area, the soil, the structure, and above all the finishes. We break the estimate into these parts so you can see where a change makes a difference.'],
      ['How long does it take to build a house?', 'It depends on the size, the ground, the approvals and the finishes. We share a stage-by-stage schedule with your estimate rather than a single promise.'],
      ['What should I bring to the first meeting?', 'The plot dimensions, its location, any drawings you have, and a list of the rooms you need. Photos of houses you like are helpful too.']
    ],
    estimate: { title: 'Building on your plot?', body: 'Tell us where the plot is and what you would like to build. We will call you back to understand your plans and share a free estimate.' },
    next: ['turnkeyconstruction', 'interiordesign', 'homeextension']
  },

  {
    slug: 'homerenovation',
    name: 'Home renovation',
    scope: 'Renovation',
    serviceType: 'Home renovation',
    title: 'Home Renovation in Bengaluru | Better Homes',
    description:
      'Home renovation in Bengaluru: kitchens, bathrooms, flooring, ceilings, wiring and full-home makeovers, managed by one team. See a room transform and ask for a free estimate.',
    h1: 'Home renovation',
    lede: 'Keep the address and change how it feels. One room or the whole home, stripped back and rebuilt properly.',
    stillAlt: 'Renovated living room with a cream sofa, walnut slat panels, marble wall and warm ceiling light',
    cover: 'reno-done',
    hub: 'the change',
    hint: 'Tap a slice to see the room change',
    play: 3,
    slices: [
      { label: 'Strip out', note: 'Back to sound walls, so nothing is hidden.', to: 'strip-out', shot: 'reno-strip' },
      { label: 'Services', note: 'New wiring, plumbing and ceiling frame.', to: 'first-fix', shot: 'reno-services' },
      { label: 'Finish', note: 'Surfaces, joinery and light.', to: 'finish', shot: 'reno-done' },
      { label: 'Compare', note: 'Drag between the bare room and the finished one.', to: 'compare', shot: 'reno-strip' },
      { label: 'Our work', note: 'Interiors photographed on site.', to: 'projects', shot: 'reno-done' },
      { label: 'Estimate', note: 'Send photos of your home and get a free estimate.', to: 'estimate', shot: 'reno-done' }
    ],
    sections: [
      {
        id: 'compare',
        kind: 'compare',
        title: 'One room, two lives',
        intro: 'Drag the handle. This is our 3D model of a living room, taken back to its walls and then finished. The windows and doors never moved.',
        before: 'reno-strip',
        after: 'reno-done',
        alt: 'Living room renovation'
      },
      {
        id: 'stages',
        kind: 'steps',
        title: 'What happens, in order',
        intro: 'Renovation goes wrong when the order goes wrong. Work that makes dust comes first, and anything you will touch every day comes last.',
        steps: [
          { id: 'strip-out', shot: 'reno-strip', name: 'Strip out', body: 'Old tiles, panels and loose plaster come off. This shows damp, cracks and tired wiring while they are still simple to put right. Everything you are keeping is covered or moved first.' },
          { id: 'first-fix', shot: 'reno-services', name: 'Services', body: 'Wiring, plumbing and air-conditioning lines go in, then the ceiling frame. We place each point from the new furniture plan, and photograph the walls before closing them so you know what runs where.' },
          { id: 'finish', shot: 'reno-done', name: 'Finish', body: 'Floors, paint, joinery and lights complete the room. We walk through it with you and note anything that needs another touch before handover.' }
        ]
      },
      {
        id: 'where',
        kind: 'table',
        title: 'Where to start',
        intro: 'If you are not changing everything at once, these are the places where work makes the most difference.',
        head: ['Room', 'What usually changes', 'Worth knowing'],
        rows: [
          ['Kitchen', 'Cabinets, worktop, chimney, plumbing points', 'Plan a temporary kitchen for the weeks yours is closed.'],
          ['Bathrooms', 'Waterproofing, tiles, fittings, drainage', 'Do the waterproofing properly. Everything else sits on top of it.'],
          ['Living room', 'Ceiling, lighting, flooring, TV wall', 'Fix the wiring before the ceiling closes.'],
          ['Bedrooms', 'Wardrobes, flooring, paint', 'The quickest rooms to finish, so good ones to move into first.'],
          ['Whole home', 'Wiring, plumbing, floors and all of the above', 'Often easier with the home empty, even for part of the work.']
        ]
      },
      {
        id: 'living-through-it',
        kind: 'notes',
        title: 'If you are staying during the work',
        intro: 'Many families do. It takes a little planning.',
        items: [
          { name: 'Work in zones', body: 'Finish and hand back one part of the home before opening the next, so there is always a bedroom and a bathroom in use.' },
          { name: 'Keep dust out', body: 'Seal doorways, cover the floors on the way in and out, and cut tiles outdoors where possible.' },
          { name: 'Know the rules', body: 'Apartment associations often set working hours and ask for a deposit. Check before the first day.' },
          { name: 'Choose early', body: 'Tiles, fittings and laminates picked before work begins keep the site from waiting for them.' }
        ]
      }
    ],
    work: {
      title: 'Finished interiors',
      intro: 'Photographed on site, in homes we worked on.',
      photos: [
        [18, 'Glossy white L-shaped kitchen with a dark worktop and cove lighting'],
        [40, 'TV unit with marble-look panel, floating wood base and slatted partition'],
        [34, 'L-shaped kitchen in sage green and cream with a built-in oven tower'],
        [32, 'Cream and peach wardrobe with gold inlay beside a fluted wood wall'],
        [65, 'Panelled TV wall with backlit wood slats and a long base unit'],
        [16, 'Wood-finish kitchen with a black worktop, chimney and built-in oven']
      ]
    },
    faqs: [
      ['Can you renovate one room at a time?', 'Yes. We can work on a single room, or plan the whole home and complete it in phases so each part matches the next.'],
      ['Do I need to move out during a renovation?', 'Not always. For one or two rooms, most families stay. For new flooring, wiring or plumbing across the home, moving out for part of the work is easier on everyone.'],
      ['Can walls be removed?', 'Some can. We first check whether a wall carries load. In an apartment, structural walls and beams must stay, and the association may need to approve other changes.'],
      ['Why do renovation costs change midway?', 'Usually because of what is found behind old tiles and plaster, or a change of finish. We inspect first, list what we cannot yet see, and agree any extra work with you before doing it.'],
      ['Can you reuse my existing furniture and cabinets?', 'Often, yes. Sound carcasses can take new shutters and hardware, and good furniture can be worked into the new plan.']
    ],
    estimate: { title: 'Ready to change your home?', body: 'Send us a few photos and tell us what is not working. We will call you back to understand what you need and share a free estimate.' },
    next: ['homeextension', 'interiordesign', 'modularkitchen']
  },

  {
    slug: 'interiordesign',
    name: 'Interior design',
    scope: 'Interiors',
    serviceType: 'Interior design',
    title: 'Interior Design in Bengaluru | Better Homes',
    description:
      'Home interior design in Bengaluru: space planning, 3D views, materials, lighting and custom furniture for apartments and villas. See our work and ask for a free estimate.',
    h1: 'Interior design',
    lede: 'We plan the whole home at once, so every room works on its own and belongs with the rest.',
    stillAlt: 'Cutaway view of a furnished home from above, showing living, dining, kitchen, bedrooms and bath',
    cover: 'plan-cutaway',
    hub: 'the home',
    hint: 'Tap a slice to look inside the home',
    slices: [
      { label: 'Plan', note: 'The whole home, seen at once.', to: 'plan', shot: 'plan-cutaway' },
      { label: 'Materials', note: 'Wood, stone and fabric, chosen together.', to: 'materials', shot: 'materials' },
      { label: 'Lighting', note: 'Layers of light, from ceiling to lamp.', to: 'lighting', shot: 'living' },
      { label: 'Rooms', note: 'What each room needs from the design.', to: 'rooms', shot: 'bedroom' },
      { label: 'Our work', note: 'Homes photographed on site.', to: 'projects', shot: 'living' },
      { label: 'Estimate', note: 'Share your floor plan and get a free estimate.', to: 'estimate', shot: 'plan-cutaway' }
    ],
    sections: [
      {
        id: 'design',
        kind: 'steps',
        title: 'From floor plan to finished rooms',
        intro: 'Good interiors are decided on paper long before furniture arrives. This is the order we work in.',
        steps: [
          { id: 'plan', shot: 'plan-cutaway', name: 'Plan the home', body: 'We measure every room and draw it with furniture to scale. You see how people move, where doors open and what fits, before spending on anything.' },
          { id: 'materials', shot: 'materials', name: 'Choose the materials', body: 'A small family of finishes runs through the home: a wood, a stone, a neutral and an accent. We lay samples side by side, because a laminate that looks right alone can clash beside your floor.' },
          { id: 'lighting', shot: 'living', name: 'Set the light', body: 'Ceiling, wall and lamp light are planned together and put on separate switches. The electrical drawing comes from this, so points land where they are needed.' },
          { id: 'rooms-step', shot: 'bedroom', name: 'Build and place', body: 'Joinery, panelling, curtains and furniture come together on site. We check each piece against the drawing and hand over a home that is ready to live in.' }
        ]
      },
      {
        id: 'rooms',
        kind: 'notes',
        title: 'What each room asks for',
        intro: 'A home feels designed when each room does its own job well.',
        items: [
          { name: 'Living room', body: 'Comfortable seating, a TV wall that hides its wires, and light that can change with the evening.', link: ['/livingroom', 'See living rooms'] },
          { name: 'Kitchen', body: 'Hob, sink and fridge within easy reach, and storage planned around what you cook.', link: ['/modularkitchen', 'See modular kitchens'] },
          { name: 'Bedroom', body: 'Clear space around the bed, soft light, and a wardrobe that suits what you own.', link: ['/bedroom', 'See bedrooms'] },
          { name: 'Storage', body: 'Full-height wardrobes, lofts and utility units that keep everyday things out of sight.', link: ['/wardrobes', 'See wardrobes'] },
          { name: 'Pooja', body: 'A calm corner or a separate room, with a good shelf height, warm light and an easy-to-clean base.' },
          { name: 'Study', body: 'A desk by daylight, sockets at desk height, and shelves you can reach from the chair.' }
        ]
      }
    ],
    work: {
      title: 'Homes we have worked on',
      intro: 'Photographed on site. No renders and no stock pictures in this part.',
      photos: [
        [65, 'Panelled TV wall with backlit wood slats and a long base unit'],
        [2, 'Backlit pooja unit with a carved Krishna panel'],
        [33, 'Walk-in wardrobe with dark glass sliding doors and lit wood shelves'],
        [53, 'Navy and wood study desk with open shelves above'],
        [34, 'L-shaped kitchen in sage green and cream with a built-in oven tower'],
        [43, 'Grey bedroom with sliding wardrobe and upholstered headboard']
      ]
    },
    faqs: [
      ['Do you design full homes or single rooms?', 'Both. Many people start with a kitchen or a bedroom. If you plan to do more later, we draw the whole home first so the rooms belong together.'],
      ['Will I see the design before work starts?', 'Yes. We share the layout and 3D views, and you approve the finishes before anything is made.'],
      ['When should I involve an interior designer?', 'As early as you can. Before the wiring and plumbing are closed is ideal, because moving a point on paper costs nothing.'],
      ['Can you design around furniture I already own?', 'Yes. Tell us what you are keeping, with sizes if possible, and we will plan the rooms around it.'],
      ['Do you also build what you design?', 'Yes. Our team handles the joinery, electrical, ceiling, painting and installation, so the drawing and the finished room match.']
    ],
    estimate: { title: 'Planning your interiors?', body: 'Send us your floor plan and tell us who lives in the home. We will call you back to understand what you need and share a free estimate.' },
    next: ['wardrobes', 'modularkitchen', 'turnkeyconstruction']
  },

  {
    slug: 'wardrobes',
    name: 'Wardrobes and storage',
    scope: 'Wardrobes',
    serviceType: 'Wardrobe and storage design',
    title: 'Wardrobes & Storage Design in Bengaluru | Better Homes',
    description:
      'Custom wardrobes in Bengaluru: sliding, hinged and walk-in wardrobes, lofts and storage units made to fit your room. See our work and ask for a free estimate.',
    h1: 'Wardrobes and storage',
    lede: 'Made to fit your wall, and planned around what you own.',
    stillAlt: 'Full-height walnut wardrobe with fluted and mirrored doors, brass handles and lit open shelves',
    cover: 'wardrobe-closed',
    hub: 'inside',
    hint: 'Tap a slice to open the wardrobe',
    slices: [
      { label: 'Doors', note: 'Hinged, sliding or walk-in: what suits your room.', to: 'types', shot: 'wardrobe-closed' },
      { label: 'Inside', note: 'Rails, shelves and drawers, each at the right height.', to: 'inside', shot: 'wardrobe-open' },
      { label: 'Details', note: 'The parts you touch every day.', to: 'details', shot: 'wardrobe-detail' },
      { label: 'Finishes', note: 'Laminate, veneer, glass and more, compared.', to: 'finishes', shot: 'wardrobe-closed' },
      { label: 'Our work', note: 'Wardrobes photographed on site.', to: 'projects', shot: 'wardrobe-open' },
      { label: 'Estimate', note: 'Send your wall size and get a free estimate.', to: 'estimate', shot: 'wardrobe-closed' }
    ],
    sections: [
      {
        id: 'types',
        kind: 'table',
        title: 'Which type suits your room?',
        intro: 'Start with the space in front of the wardrobe. It decides more than the style does.',
        head: ['Type', 'Works well for', 'Worth knowing'],
        rows: [
          ['Hinged doors', 'Bedrooms with clear floor space in front', 'You see everything at once. Doors need room to swing.'],
          ['Sliding doors', 'Narrow rooms and beds close to the wardrobe', 'Saves floor space. Only one side is open at a time.'],
          ['Walk-in', 'A spare corner, passage or dressing room', 'Everything on view, so good lighting matters.'],
          ['Open units', 'Display shelves, daily-use items, hall storage', 'Light on the eye. Needs to be kept tidy.'],
          ['Loft storage', 'The space between wardrobe and ceiling', 'Good for suitcases and seasonal bedding. Also stops dust settling on top.']
        ]
      },
      {
        id: 'inside',
        kind: 'story',
        title: 'Plan the inside first',
        shot: 'wardrobe-open',
        photoAlt: 'Open wardrobe with long and short hanging, drawers, folded clothes and lit shelves',
        body: [
          'A wardrobe is only as good as its inside. Before we choose a door, we ask what goes in it: how many saris and long dresses, how many shirts, what gets folded, and where the suitcases go.',
          'Then each section gets its own height. Long hanging on one side, two short rails or a rail above drawers on the other, and open shelves for what you fold.'
        ],
        points: ['Long hanging for saris, gowns and coats', 'Drawers at waist height for what you use every day', 'A lockable drawer for documents and jewellery', 'Shelf lighting that comes on with the door']
      },
      {
        id: 'details',
        kind: 'story',
        flip: true,
        title: 'Details you feel every day',
        shot: 'wardrobe-detail',
        photoAlt: 'Close view of wooden wardrobe drawers with a slim brass edge and clothes hanging above',
        body: [
          'Hinges, channels and handles do the hard work. Soft-close fittings keep a quiet bedroom quiet. Full-extension drawers let you reach the back.',
          'We finish the edges with care, because that is where moisture gets in and where wear shows first.'
        ],
        points: ['Soft-close hinges and drawer channels', 'Edge banding on every exposed side', 'A raised base, so mopping never wets the wood', 'Handles set at a height that suits you']
      },
      {
        id: 'finishes',
        kind: 'table',
        title: 'Door finishes, compared',
        intro: 'The door is what you see from the bed, so it sets the mood of the room.',
        head: ['Finish', 'Works well for', 'Worth knowing'],
        rows: [
          ['Matt laminate', 'Everyday wardrobes in any colour or wood tone', 'Hides fingerprints and wipes clean.'],
          ['Acrylic', 'Small rooms that need more light', 'Glossy and reflective. Shows marks sooner.'],
          ['Veneer', 'Main bedrooms and dressing rooms', 'Real wood grain. Needs polish and some care.'],
          ['Tinted or fluted glass', 'Walk-ins and display sections', 'Elegant with inside lighting. Keep the shelves neat.'],
          ['Mirror panel', 'Rooms without space for a separate mirror', 'Makes a room feel larger. Best on one door, not all.']
        ]
      }
    ],
    work: {
      title: 'Wardrobes we have built',
      intro: 'Photographed on site, in homes we worked on.',
      photos: [
        [33, 'Walk-in wardrobe with dark glass sliding doors and lit wood shelves'],
        [32, 'Cream and peach wardrobe with gold inlay beside a fluted wood wall'],
        [7, 'Wood-finish wardrobe with slim black handles and open side shelves'],
        [36, 'Charcoal wardrobe wall with white drawers along the base'],
        [25, 'Sliding wardrobe in dark wood with a full-height mirror panel'],
        [19, 'White and wood wardrobe, open to show its shelves and drawers'],
        [23, 'Rosewood-finish wardrobe with slim metal lines and side shelves'],
        [9, 'Two-tone wood wardrobe with a tall mirror']
      ]
    },
    faqs: [
      ['Sliding or hinged wardrobe: which is better?', 'Choose sliding when space in front is tight. Choose hinged when you want to see everything at once and have floor space for the doors to open.'],
      ['Can a wardrobe go all the way to the ceiling?', 'Yes, and it usually should. The loft section stores things you rarely use, and there is no ledge on top to gather dust.'],
      ['Which material is best for wardrobes?', 'Good plywood with a laminate finish suits most homes. We suggest the board and finish after looking at the wall, the damp conditions and how the wardrobe will be used.'],
      ['Can you build a wardrobe around a beam or column?', 'Yes. Because each one is made to measure, we can box in a beam or turn an awkward column into open shelves.'],
      ['Do you make storage for other rooms?', 'Yes. We make shoe cabinets, utility units, study storage, crockery units and lofts, in finishes that match the rest of the home.']
    ],
    estimate: { title: 'Need better storage?', body: 'Send us a photo and rough measurements of the wall. We will call you back to understand what you need and share a free estimate.' },
    next: ['interiordesign', 'modularkitchen', 'homerenovation']
  },

  {
    slug: 'commercialconstruction',
    name: 'Commercial construction and interiors',
    scope: 'Commercial',
    serviceType: 'Commercial construction and interior fit-out',
    title: 'Commercial Construction & Interiors in Bengaluru | Better Homes',
    description:
      'Commercial construction and interiors in Bengaluru for offices, shops, clinics and cafes. Civil work, services, partitions and furniture by one team. Get a free estimate.',
    h1: 'Commercial construction and interiors',
    lede: 'Offices, shops and clinics, taken from bare shell to opening day by one team.',
    stillAlt: 'Finished office with oak desks, black-framed glass meeting room, green felt ceiling baffles and large windows',
    cover: 'office-done',
    hub: 'the space',
    hint: 'Tap a slice to see the office take shape',
    play: 5,
    slices: [
      { label: 'Shell', note: 'What a bare unit gives you, and what it does not.', to: 'shell', shot: 'office-shell' },
      { label: 'Services', note: 'Air, power, data and fire lines go in first.', to: 'first-fix', shot: 'office-services' },
      { label: 'Workspace', note: 'Desks, light and sound, planned together.', to: 'workspace', shot: 'office-done' },
      { label: 'Meeting', note: 'Glass keeps the light. Good seals keep it quiet.', to: 'spaces', shot: 'office-meeting' },
      { label: 'Reception', note: 'The first thing a visitor sees.', to: 'reception', shot: 'office-reception' },
      { label: 'Estimate', note: 'Share your floor area and get a free estimate.', to: 'estimate', shot: 'office-done' }
    ],
    sections: [
      {
        id: 'stages',
        kind: 'steps',
        title: 'From bare shell to first day',
        intro: 'In a commercial space, every week before opening has a cost. The way to save time is to settle the services early and let the trades follow each other cleanly.',
        steps: [
          { id: 'shell', shot: 'office-shell', name: 'Read the shell', body: 'We survey the unit: ceiling height, columns, water points, power supply and where the air-conditioning can go. We also ask the building for its fit-out rules, which decide working hours and what may be fixed where.' },
          { id: 'first-fix', shot: 'office-services', name: 'Run the services', body: 'Ducts, cable trays, data points, sprinklers and partition frames go in together. These are coordinated on one drawing, so a duct does not meet a light on site.' },
          { id: 'workspace', shot: 'office-done', name: 'Finish the workspace', body: 'Floors, partitions, desks and lighting complete the space. Felt baffles and carpet take the edge off noise, and desks are placed so screens do not face the glare.' },
          { id: 'reception', shot: 'office-reception', name: 'Set the welcome', body: 'Reception, signage and planting come last, when the dust has gone. We then test every light, socket and lock with you before handover.' }
        ]
      },
      {
        id: 'spaces',
        kind: 'notes',
        title: 'Spaces we plan for',
        intro: 'Each type of business uses its floor differently. The plan should start there.',
        items: [
          { name: 'Offices', body: 'A balance of open desks, quiet rooms and places to talk. Glass partitions share daylight, and good door seals keep conversations private.' },
          { name: 'Shops and showrooms', body: 'A clear path from the door, lighting on the product, and storage close to the counter.' },
          { name: 'Clinics', body: 'Private consulting rooms, surfaces that are easy to clean, and a waiting area that feels calm.' },
          { name: 'Cafes and restaurants', body: 'Kitchen, exhaust and drainage first. Then seating that works on both busy and quiet days.' }
        ]
      },
      {
        id: 'checks',
        kind: 'table',
        title: 'Check before you sign the lease',
        intro: 'These are quick to check, and costly to discover later. We are happy to look at a space with you.',
        head: ['Check', 'Why it matters', 'What to ask'],
        rows: [
          ['Power supply', 'Air-conditioning and equipment may need more than the unit has', 'What is the sanctioned load, and can it be increased?'],
          ['Ceiling height', 'Ducts and lights take up space', 'What is the clear height below the beams?'],
          ['Water and drainage', 'Decides where a pantry or toilet can go', 'Where are the nearest inlet and drain?'],
          ['Fire safety', 'Partitions can change sprinkler and exit needs', 'Which approvals does the building expect from tenants?'],
          ['Working hours', 'Night-only work changes the schedule', 'When may materials and workers come in?']
        ]
      }
    ],
    faqs: [
      ['Do you take on both construction and interiors for commercial projects?', 'Yes. We can build from the ground up, fit out a bare unit, or renovate a space you already use.'],
      ['Can you work while our office stays open?', 'Often, yes. We divide the floor into zones and plan noisy work outside office hours, where the building allows it.'],
      ['How is an office fit-out priced?', 'By area, services and finishes. We separate the estimate into civil work, services, partitions and furniture, so you can compare and decide where to spend.'],
      ['Can you match our brand?', 'Yes. Share your brand colours, logo files and any guidelines. We work them into signage, materials and lighting without turning every wall into an advertisement.'],
      ['Who handles landlord and building approvals?', 'It varies by building. We go through the fit-out rules with you at the start and prepare the drawings that are asked for.']
    ],
    estimate: { title: 'Opening a new space?', body: 'Tell us the location, the floor area and what the space is for. We will call you back to understand your plans and share a free estimate.' },
    next: ['turnkeyconstruction', 'interiordesign', 'homerenovation']
  },

  {
    slug: 'homeextension',
    name: 'Home extension and remodelling',
    scope: 'Extension',
    serviceType: 'Home extension and remodelling',
    title: 'Home Extension & Remodelling in Bengaluru | Better Homes',
    description:
      'Home extension and remodelling in Bengaluru: add a floor, a room or a balcony, or change the layout you have. See how it works and ask for a free estimate.',
    h1: 'Home extension and remodelling',
    lede: 'More room, without leaving the street you know. Add a floor, add a room, or open up the space you have.',
    stillAlt: 'House with a new white upper floor, timber screen and glass balcony built above a stone ground floor',
    cover: 'extend-done',
    hub: 'the house',
    hint: 'Tap a slice to see the new floor go up',
    play: 3,
    slices: [
      { label: 'Today', note: 'We start with what the house can carry.', to: 'today', shot: 'extend-before' },
      { label: 'New floor', note: 'Structure and walls rise above the old roof.', to: 'new-floor', shot: 'extend-frame' },
      { label: 'Joined', note: 'Old and new, finished as one house.', to: 'joined', shot: 'extend-done' },
      { label: 'Compare', note: 'Drag between before and after.', to: 'compare', shot: 'extend-before' },
      { label: 'Options', note: 'Up, out or within: ways to gain space.', to: 'options', shot: 'extend-done' },
      { label: 'Estimate', note: 'Send photos of your house and get a free estimate.', to: 'estimate', shot: 'extend-done' }
    ],
    sections: [
      {
        id: 'compare',
        kind: 'compare',
        title: 'The same house, one floor taller',
        intro: 'Drag the handle to add the new floor. This is our own 3D model, shown from the same spot before and after.',
        before: 'extend-before',
        after: 'extend-done',
        alt: 'House extended with a new upper floor'
      },
      {
        id: 'stages',
        kind: 'steps',
        title: 'How a new floor is added',
        intro: 'Building on top of a home is different from building on open ground. The house below has to be understood, protected and, often, lived in.',
        steps: [
          { id: 'today', shot: 'extend-before', name: 'Check the house', body: 'A structural engineer looks at the foundation, columns and roof slab, along with any old drawings. This tells us whether the house can take another floor as it is, needs strengthening, or is better extended sideways.' },
          { id: 'new-floor', shot: 'extend-frame', name: 'Build above', body: 'New columns are tied into the old ones, and the walls go up. The existing roof is protected from rain throughout, and materials come up from outside so the home below is disturbed as little as possible.' },
          { id: 'joined', shot: 'extend-done', name: 'Join old and new', body: 'The staircase, wiring and plumbing are linked, and the outside is finished as one. A good extension should not look like one.' }
        ]
      },
      {
        id: 'options',
        kind: 'table',
        title: 'Ways to gain space',
        intro: 'Adding a floor is only one answer. Sometimes the space you need is already inside.',
        head: ['Option', 'Works well for', 'Worth knowing'],
        rows: [
          ['Add a floor', 'Growing families, a separate unit for parents or rent', 'Needs a structural check and approval before design is fixed.'],
          ['Add a room', 'A ground-floor bedroom, study or larger kitchen', 'Setback rules decide how close to the boundary you can go.'],
          ['Cover a terrace', 'A family room, gym or laundry', 'Lighter structures suit older roofs. Plan for heat and rain.'],
          ['Open the layout', 'Dark, divided rooms', 'Removing a wall may need a beam in its place.'],
          ['Rework the stairs', 'Homes being split into separate floors', 'Best decided first, since everything else moves around it.']
        ]
      },
      {
        id: 'before-you-start',
        kind: 'notes',
        title: 'Before you start',
        intro: 'A little preparation saves a lot of stopping and starting.',
        items: [
          { name: 'Find the old drawings', body: 'The sanctioned plan and structural drawings help the engineer. If they are lost, the house can be measured and tested.' },
          { name: 'Check what is allowed', body: 'Floor area, height and setbacks are set by the local authority. Confirm them before falling in love with a design.' },
          { name: 'Plan for the monsoon', body: 'Opening a roof in the rainy season is avoidable. Time the work so the new slab is in place first.' },
          { name: 'Talk to the neighbours', body: 'Let them know about deliveries and noise. It makes the months ahead easier for everyone.' }
        ]
      }
    ],
    faqs: [
      ['Can another floor be added to my house?', 'It depends on the foundation, the columns and local rules. A structural engineer needs to inspect the house before anyone can say yes.'],
      ['Can we live in the house during the work?', 'In many cases, yes, when the work is above or beside the home. There will be some days when water or power is off, and we plan those with you.'],
      ['Do I need approval for an extension?', 'Adding a floor or built-up area generally needs approval from the local authority. Changes inside the home often do not, unless they affect the structure.'],
      ['Will the new part match the old house?', 'It can match, or it can be a clear contrast. We usually repaint and refresh the older part too, so the house reads as one.'],
      ['What is the difference between an extension and remodelling?', 'An extension adds area. Remodelling changes the layout within the area you have. Many projects do a little of both.']
    ],
    estimate: { title: 'Need more room?', body: 'Send us photos of the house and tell us what is missing. We will call you back to understand your plans and share a free estimate.' },
    next: ['homerenovation', 'residentialconstruction', 'interiordesign']
  },

  {
    slug: 'turnkeyconstruction',
    name: 'Turnkey construction and interiors',
    scope: 'Full home',
    serviceType: 'Turnkey construction and interiors',
    title: 'Turnkey Construction & Interiors in Bengaluru | Better Homes',
    description:
      'Turnkey construction and interiors in Bengaluru: design, construction, electrical, plumbing, interiors and handover under one contract. Ask for a free estimate.',
    h1: 'Turnkey construction and interiors',
    lede: 'One contract and one team, from the first drawing to the day you turn the key.',
    stillAlt: 'Two-storey house at dusk with warm light in the windows and a lit path to the front door',
    cover: 'keys-dusk',
    hub: 'the journey',
    hint: 'Tap a slice to follow the project',
    play: 5,
    slices: [
      { label: 'Design', note: 'The whole home, agreed on paper first.', to: 'design', shot: 'plan-cutaway' },
      { label: 'Structure', note: 'Foundation, frame and walls.', to: 'structure', shot: 'build-frame' },
      { label: 'Services', note: 'Wiring, plumbing and ceilings.', to: 'first-fix', shot: 'reno-services' },
      { label: 'Interiors', note: 'Joinery, finishes and furniture.', to: 'interiors', shot: 'living' },
      { label: 'Keys', note: 'Checked, cleaned and ready to live in.', to: 'keys', shot: 'keys-dusk' },
      { label: 'Estimate', note: 'Tell us about your project and get a free estimate.', to: 'estimate', shot: 'keys-dusk' }
    ],
    sections: [
      {
        id: 'stages',
        kind: 'steps',
        title: 'One project, start to finish',
        intro: 'Turnkey means you deal with one team for all of it. You make the decisions that matter, and we look after everything in between.',
        steps: [
          { id: 'design', shot: 'plan-cutaway', name: 'Design', body: 'Layout, structure, services and interiors are drawn as one set. You see the home in plan and in 3D, and agree the materials and estimate before work begins.' },
          { id: 'structure', shot: 'build-frame', name: 'Structure', body: 'Foundation, columns, slabs and walls. Because the interiors are already drawn, the openings, levels and points are placed right the first time.' },
          { id: 'first-fix', shot: 'reno-services', name: 'Services', body: 'Electrical, plumbing, waterproofing and false ceilings, all by the same team. Nobody has to break a finished wall because someone else was late.' },
          { id: 'interiors', shot: 'living', name: 'Interiors', body: 'Kitchen, wardrobes, flooring, panelling, paint and lighting. The joinery is made to the drawings while the site is being prepared, then installed.' },
          { id: 'keys', shot: 'keys-dusk', name: 'Keys', body: 'We go through the home with you room by room, put right anything on the list, clean it and hand over the keys.' }
        ]
      },
      {
        id: 'trades',
        kind: 'notes',
        title: 'Everything under one roof',
        intro: 'These are the trades a home needs. On a turnkey project, coordinating them is our job.',
        items: [
          { name: 'Civil and structure', body: 'Foundation, columns, slabs, blockwork, plaster and waterproofing.' },
          { name: 'Electrical', body: 'Wiring, points and lighting circuits, planned from the furniture layout.' },
          { name: 'Plumbing', body: 'Concealed supply and drainage for kitchens and bathrooms, laid before the tiles.' },
          { name: 'False ceilings', body: 'Gypsum and POP ceilings with coves, profiles and concealed light.' },
          { name: 'Tiling and flooring', body: 'Vitrified tile, marble, natural stone and wood finishes.' },
          { name: 'Painting', body: 'Interior and exterior finishes and textures, from primer to the last coat.' },
          { name: 'Metal fabrication', body: 'Gates, grills, railings, staircases and custom steelwork.' },
          { name: 'Joinery and furniture', body: 'Kitchens, wardrobes, TV units, partitions and storage, made to fit.' }
        ]
      },
      {
        id: 'compare-ways',
        kind: 'table',
        title: 'Turnkey, or separate contractors?',
        intro: 'Both can work. The difference is who carries the coordination.',
        head: ['', 'Turnkey', 'Separate contractors'],
        rows: [
          ['Who you call', 'One team for everything', 'A different person for each trade'],
          ['Drawings', 'Structure, services and interiors in one set', 'Drawn separately, and matched on site'],
          ['Cost', 'One estimate, broken into parts', 'Several quotes, with gaps to watch for'],
          ['When something slips', 'We rearrange the work', 'You rearrange the work'],
          ['Suits you if', 'You have a job, a family or live elsewhere', 'You have time to manage the site yourself']
        ]
      }
    ],
    work: {
      title: 'Interiors we have finished',
      intro: 'Photographed on site, in homes we worked on.',
      photos: [
        [40, 'TV unit with marble-look panel, floating wood base and slatted partition'],
        [34, 'L-shaped kitchen in sage green and cream with a built-in oven tower'],
        [1, 'Two-tone wood wardrobe with open shelves, dresser and cove-lit ceiling'],
        [2, 'Backlit pooja unit with a carved Krishna panel'],
        [33, 'Walk-in wardrobe with dark glass sliding doors and lit wood shelves'],
        [65, 'Panelled TV wall with backlit wood slats and a long base unit']
      ]
    },
    faqs: [
      ['What does turnkey construction include?', 'Design, construction, electrical, plumbing, finishes and interiors, handled by one team under one contract. You receive a home that is ready to move into.'],
      ['Can I choose my own materials?', 'Yes. We suggest options for each item and you approve them. If you would like to buy something yourself, such as lights or fittings, we plan around it.'],
      ['Is turnkey more expensive?', 'Not necessarily. You pay for coordination, but you also avoid gaps between quotes, repeated work and idle days on site. We show you the parts of the estimate so you can judge.'],
      ['Can I manage a turnkey project from another city?', 'Yes. It suits people living away from Bengaluru, because there is one team to speak to and photos can be shared as work moves along.'],
      ['Can you take over a half-built house?', 'We can look at it. We inspect what has been done, tell you what is sound and what needs correcting, and estimate the rest.']
    ],
    estimate: { title: 'Want one team for all of it?', body: 'Tell us about your plot or your home and what you have in mind. We will call you back to understand your plans and share a free estimate.' },
    next: ['residentialconstruction', 'interiordesign', 'commercialconstruction']
  }
];

/*
  The client's eight categories, in their order: the Services section of the
  home page and the footer both read this list.
*/
export const services = [
  { slug: 'residentialconstruction', title: 'Residential Construction', line: 'New houses, from foundation and structure to the last coat of paint.' },
  { slug: 'homerenovation', title: 'Home Renovation', line: 'One room or the whole home, stripped back and rebuilt around how you live now.' },
  { slug: 'interiordesign', title: 'Interior Design', line: 'Layout, materials, light and furniture, planned for the whole home at once.' },
  { slug: 'modularkitchen', title: 'Modular Kitchen', line: 'Cabinets, worktops and storage, planned around how you cook.' },
  { slug: 'wardrobes', title: 'Wardrobes & Storage', line: 'Sliding, hinged and walk-in wardrobes, made to fit your wall.' },
  { slug: 'commercialconstruction', title: 'Commercial Construction & Interiors', line: 'Offices, shops and clinics, from bare shell to opening day.' },
  { slug: 'homeextension', title: 'Home Extension & Remodelling', line: 'Add a floor, add a room, or open up the space you have.' },
  { slug: 'turnkeyconstruction', title: 'Turnkey Construction & Interiors', line: 'One contract and one team, from first drawing to handing you the keys.' }
];
