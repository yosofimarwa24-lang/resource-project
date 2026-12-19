/**
 * RE:SOURCE local recommendation engine.
 *
 * The scanner combines three signals:
 *   1. the words a user types (or the file name)      -> strongest signal
 *   2. colours sampled from the actual photograph     -> material / family hint
 *   3. edge density + brightness measured on-device   -> texture / wear hint
 *
 * It runs entirely offline, with no API key and no network call. Every figure it
 * returns is an estimate and is labelled as such in the interface. Swap in a
 * hosted vision model later by replacing `analyse()` — the shape of the result
 * is the contract the rest of the app relies on.
 */

export const ENGINE = 'resource-heuristics-v1';

const CATEGORY_NAMES = {
  furniture: 'Furniture & woodwork',
  textiles: 'Clothing & textiles',
  electronics: 'Electronics',
  appliances: 'Appliances',
  kitchenware: 'Kitchen & household',
  'glass-ceramics': 'Glass & ceramics',
  'books-paper': 'Books & paper',
  metal: 'Metal',
  bicycles: 'Bicycles & transport',
  toys: 'Toys & children',
  'shoes-bags': 'Shoes & bags',
  construction: 'Building materials',
  packaging: 'Packaging',
  garden: 'Garden & outdoor',
  other: 'Other',
};

export const ARCHETYPES = [
  {
    id: 'wooden-furniture',
    label: 'Wooden furniture',
    category: 'furniture',
    keywords: ['table', 'chair', 'desk', 'shelf', 'shelves', 'cabinet', 'drawer', 'wardrobe', 'bench', 'stool', 'bed', 'frame', 'wood', 'wooden', 'timber', 'plywood', 'furniture', 'bookshelf', 'nightstand'],
    materials: ['solid wood', 'plywood / MDF', 'steel fixings'],
    hue: [15, 45],
    sat: [0.08, 0.65],
    edge: [0.25, 0.75],
    weight: [7, 32],
    co2PerKg: 2.4,
    price: [600, 7500],
    condition: 'Structure usually intact; surfaces may be scratched or faded.',
    safety: ['Check joints and legs for wobble before it carries weight again.', 'Sand rough edges and seal with a child-safe finish if it will be used by children.'],
    reuse: [
      { title: 'Rebuild it as a wall bookshelf', desc: 'Cut the top and shelves down to fit an empty wall, then re-fix the frame with wood screws and brackets.', difficulty: 'medium', time: '3-4 hours', tools: ['saw', 'drill', 'screwdriver', 'sandpaper'] },
      { title: 'Turn it into a compact work desk', desc: 'Shorten the legs, add a cable hole at the back and mount a small shelf underneath for a router or books.', difficulty: 'easy', time: '1-2 hours', tools: ['saw', 'drill', 'sandpaper'] },
      { title: 'Convert it into under-stair storage', desc: 'Remove the legs and box the frame into a storage unit with two hinged doors made from the old top.', difficulty: 'advanced', time: '1 day', tools: ['saw', 'drill', 'hinges', 'clamps'] },
      { title: 'Reuse the timber for a repair project', desc: 'Sound planks can be re-planed and donated to a workshop that repairs school furniture.', difficulty: 'easy', time: '30 min', tools: ['screwdriver'] },
    ],
  },
  {
    id: 'upholstered-seating',
    label: 'Upholstered seating',
    category: 'furniture',
    keywords: ['sofa', 'couch', 'armchair', 'mattress', 'cushion', 'foam', 'fabric chair', 'padded', 'settee'],
    materials: ['wood frame', 'foam', 'fabric / leather', 'metal springs'],
    hue: [0, 360],
    sat: [0.05, 0.7],
    edge: [0.05, 0.35],
    weight: [12, 45],
    co2PerKg: 3.1,
    price: [900, 9000],
    condition: 'Fabric and foam wear first; the frame is usually still strong.',
    safety: ['Damp or musty foam can carry mould — do not bring it indoors until it is fully dry.', 'Check for bed bugs or pests before donating upholstered items.'],
    reuse: [
      { title: 'Re-cover it instead of replacing it', desc: 'Keep the frame and replace only the worn fabric with a tailored cover — the cheapest route to a like-new seat.', difficulty: 'medium', time: '1 day', tools: ['staple gun', 'scissors', 'fabric'] },
      { title: 'Split it into two reading chairs', desc: 'A long sofa can be cut at the frame and rebuilt as two single armchairs for a small room.', difficulty: 'advanced', time: '2 days', tools: ['saw', 'staple gun', 'drill'] },
      { title: 'Reuse the foam for cushions', desc: 'Clean foam blocks can be re-cut into floor cushions, prayer cushions or workshop padding.', difficulty: 'easy', time: '1 hour', tools: ['knife', 'fabric'] },
      { title: 'Donate to a family setting up home', desc: 'A structurally sound seat is one of the most requested items from resettling families.', difficulty: 'easy', time: '15 min', tools: [] },
    ],
  },
  {
    id: 'clothing-textile',
    label: 'Clothing & fabric',
    category: 'textiles',
    keywords: ['shirt', 'dress', 'trousers', 'pants', 'jacket', 'coat', 'clothes', 'clothing', 'fabric', 'cloth', 'scarf', 'abaya', 'chador', 'sweater', 'jeans', 'textile', 'cotton', 'wool'],
    materials: ['cotton', 'polyester blend', 'wool'],
    hue: [0, 360],
    sat: [0.1, 0.9],
    edge: [0.1, 0.45],
    weight: [0.3, 2.5],
    co2PerKg: 15.2,
    price: [80, 1200],
    condition: 'Wear shows at cuffs, collars and seams first.',
    safety: ['Wash and dry everything before donating or re-sewing.', 'Remove buttons and zips before cutting fabric so they can be reused.'],
    reuse: [
      { title: 'Sew into shopping and market bags', desc: 'A single shirt yields one strong tote; stitch the sleeves closed for handles.', difficulty: 'easy', time: '45 min', tools: ['sewing machine', 'scissors', 'pins'] },
      { title: 'Cut into patchwork covers', desc: 'Combine several worn items into a quilt or cushion cover — good use for stained areas.', difficulty: 'medium', time: '4 hours', tools: ['sewing machine', 'rotary cutter'] },
      { title: 'Make cleaning cloths for a workshop', desc: 'Cotton that is too worn to wear still absorbs well; cut into 30 cm squares.', difficulty: 'easy', time: '10 min', tools: ['scissors'] },
      { title: 'Donate to a tailoring class', desc: 'Tailoring courses in Herat constantly need practice fabric for students.', difficulty: 'easy', time: '15 min', tools: [] },
    ],
  },
  {
    id: 'bedding-curtains',
    label: 'Bedding & curtains',
    category: 'textiles',
    keywords: ['blanket', 'sheet', 'pillow', 'quilt', 'duvet', 'curtain', 'towel', 'bedding', 'carpet', 'rug'],
    materials: ['cotton', 'wool', 'synthetic fill'],
    hue: [0, 360],
    sat: [0.05, 0.8],
    edge: [0.05, 0.35],
    weight: [1, 8],
    co2PerKg: 9.8,
    price: [150, 3000],
    condition: 'Fabric thins and tears at the edges with age.',
    safety: ['Wash at 60°C and dry fully before reuse to remove dust mites.'],
    reuse: [
      { title: 'Repurpose curtains as privacy dividers', desc: 'Hang the panel on a simple rail to divide a shared room without building a wall.', difficulty: 'easy', time: '30 min', tools: ['drill', 'rail', 'hooks'] },
      { title: 'Turn towels into bath mats', desc: 'Layer two worn towels, stitch the edges and add a non-slip backing.', difficulty: 'easy', time: '30 min', tools: ['sewing machine'] },
      { title: 'Stuff cushions and pet beds', desc: 'Cut clean bedding into filling for cushions or animal shelters.', difficulty: 'easy', time: '20 min', tools: ['scissors'] },
      { title: 'Donate to a winter warmth drive', desc: 'Blankets are the single most requested winter item in displacement camps.', difficulty: 'easy', time: '10 min', tools: [] },
    ],
  },
  {
    id: 'phone-electronics',
    label: 'Phone or small device',
    category: 'electronics',
    keywords: ['phone', 'mobile', 'smartphone', 'tablet', 'charger', 'cable', 'headphone', 'speaker', 'radio', 'camera', 'electronic', 'battery', 'power bank'],
    materials: ['glass', 'aluminium', 'lithium battery', 'circuit board'],
    hue: [0, 360],
    sat: [0, 0.35],
    edge: [0.35, 0.95],
    weight: [0.15, 0.6],
    co2PerKg: 42,
    price: [500, 12000],
    condition: 'Screen or battery condition decides almost everything.',
    safety: ['Swollen or damaged batteries must never be punctured or stored indoors — take them to an e-waste point.', 'Wipe personal data before passing the device on.'],
    reuse: [
      { title: 'Keep it as a home camera or clock', desc: 'A working screen makes a fine kitchen timer, security camera or baby monitor on wifi.', difficulty: 'easy', time: '20 min', tools: ['charger'] },
      { title: 'Repair and resell', desc: 'Screen and battery replacement is usually cheaper than a new device; local repair shops handle both.', difficulty: 'medium', time: '1 hour', tools: ['repair kit'] },
      { title: 'Harvest parts for repair shops', desc: 'Cameras, speakers and connectors are reusable even when the board has failed.', difficulty: 'advanced', time: '1 hour', tools: ['precision screwdrivers'] },
      { title: 'Send it to certified e-waste', desc: 'Anything with a lithium cell belongs in formal recycling, never in household waste.', difficulty: 'easy', time: '10 min', tools: [] },
    ],
  },
  {
    id: 'computer-laptop',
    label: 'Computer or laptop',
    category: 'electronics',
    keywords: ['laptop', 'computer', 'pc', 'monitor', 'keyboard', 'mouse', 'printer', 'screen', 'notebook computer'],
    materials: ['aluminium / plastic shell', 'lithium battery', 'circuit boards', 'LCD panel'],
    hue: [0, 360],
    sat: [0, 0.4],
    edge: [0.4, 0.95],
    weight: [1.2, 6],
    co2PerKg: 28,
    price: [3000, 35000],
    condition: 'Most machines fail on storage or battery, not on the processor.',
    safety: ['Remove and back up data before handing the machine to anyone else.', 'Do not open a power supply unless you are trained.'],
    reuse: [
      { title: 'Refurbish it for a student', desc: 'A new SSD and a clean system install gives most five-year-old laptops several more years of life.', difficulty: 'medium', time: '2 hours', tools: ['screwdriver', 'USB installer'] },
      { title: 'Turn it into a study or office terminal', desc: 'Fixed to a desk with a second screen, an old laptop becomes a perfectly good writing station.', difficulty: 'easy', time: '30 min', tools: ['stand', 'monitor'] },
      { title: 'Donate to a school computer lab', desc: 'Schools accept older machines if they boot and hold a charge for an hour.', difficulty: 'easy', time: '20 min', tools: [] },
      { title: 'Recover parts before recycling', desc: 'RAM, drives and chargers are the parts repair shops still need.', difficulty: 'advanced', time: '45 min', tools: ['screwdriver'] },
    ],
  },
  {
    id: 'appliance-small',
    label: 'Small appliance',
    category: 'appliances',
    keywords: ['kettle', 'blender', 'mixer', 'iron', 'heater', 'fan', 'microwave', 'toaster', 'sewing machine', 'vacuum', 'appliance'],
    materials: ['steel / plastic body', 'copper motor', 'power cord'],
    hue: [0, 360],
    sat: [0, 0.6],
    edge: [0.3, 0.8],
    weight: [1, 7],
    co2PerKg: 12,
    price: [400, 4500],
    condition: 'Motors and heating elements outlast the plastic housings.',
    safety: ['Have the wiring checked before reuse — a single damaged cord is a fire risk.', 'Never reuse an appliance with a cracked water tank.'],
    reuse: [
      { title: 'Repair the cord or switch first', desc: 'A large share of "broken" appliances only need a new cord, fuse or switch.', difficulty: 'easy', time: '45 min', tools: ['screwdriver', 'multimeter'] },
      { title: 'Give it a second kitchen', desc: 'Working appliances are ideal for a newly married couple or a small tea shop.', difficulty: 'easy', time: '15 min', tools: [] },
      { title: 'Keep it as a workshop spare', desc: 'Repair shops keep working motors and elements as donor parts.', difficulty: 'easy', time: '20 min', tools: [] },
      { title: 'Scrap the copper and steel properly', desc: 'If it cannot be repaired, a metal recycler recovers the motor copper.', difficulty: 'easy', time: '20 min', tools: [] },
    ],
  },
  {
    id: 'fridge-large',
    label: 'Refrigerator or large appliance',
    category: 'appliances',
    keywords: ['fridge', 'refrigerator', 'freezer', 'washing machine', 'oven', 'stove', 'air conditioner', 'cooler'],
    materials: ['steel shell', 'compressor', 'refrigerant', 'foam insulation'],
    hue: [0, 360],
    sat: [0, 0.3],
    edge: [0.2, 0.6],
    weight: [35, 90],
    co2PerKg: 4.2,
    price: [4000, 30000],
    condition: 'Gas leaks and compressors are the usual failure points.',
    safety: ['Refrigerant gas must be recovered by a technician — never vented.', 'Never let children play inside an empty fridge or freezer.'],
    reuse: [
      { title: 'Regas and repair it', desc: 'A technician can test the compressor and regas the circuit for a fraction of a new unit.', difficulty: 'advanced', time: '2 hours', tools: ['technician'] },
      { title: 'Donate it to a food programme', desc: 'Community kitchens and bakeries often need cold storage more than households do.', difficulty: 'easy', time: '30 min', tools: [] },
      { title: 'Convert the shell into a storage cabinet', desc: 'Once the compressor and gas are professionally removed, the body makes a lockable outdoor store.', difficulty: 'advanced', time: '1 day', tools: ['drill', 'hinges', 'paint'] },
      { title: 'Recycle the steel formally', desc: 'Large appliances are the highest-weight metal stream most households own.', difficulty: 'easy', time: '1 hour', tools: ['transport'] },
    ],
  },
  {
    id: 'kitchenware-metal',
    label: 'Kitchenware',
    category: 'kitchenware',
    keywords: ['pot', 'pan', 'plate', 'bowl', 'cutlery', 'spoon', 'kettle pot', 'cookware', 'dish', 'tray', 'cup', 'utensil', 'pressure cooker'],
    materials: ['aluminium', 'stainless steel', 'enamel'],
    hue: [0, 360],
    sat: [0, 0.5],
    edge: [0.25, 0.7],
    weight: [0.3, 4],
    co2PerKg: 8.5,
    price: [50, 1500],
    condition: 'Dents and coating damage matter more than scratches.',
    safety: ['Do not cook in pans with a damaged non-stick or enamel coating.'],
    reuse: [
      { title: 'Pass it to a new household', desc: 'Complete sets of pots and plates are among the most requested donation items.', difficulty: 'easy', time: '10 min', tools: [] },
      { title: 'Use worn pans as planters', desc: 'Drill a drainage hole and a dented pot becomes a sturdy herb planter.', difficulty: 'easy', time: '20 min', tools: ['drill'] },
      { title: 'Turn tins into storage containers', desc: 'Clean and label them for nails, seeds or spices in a workshop or kitchen.', difficulty: 'easy', time: '15 min', tools: ['paint'] },
      { title: 'Sell the metal by weight', desc: 'Aluminium and steel scrap has a steady local buyer price.', difficulty: 'easy', time: '30 min', tools: [] },
    ],
  },
  {
    id: 'glass-jars',
    label: 'Glass or ceramics',
    category: 'glass-ceramics',
    keywords: ['glass', 'jar', 'bottle', 'vase', 'ceramic', 'porcelain', 'mirror', 'window', 'cup glass', 'lamp'],
    materials: ['soda-lime glass', 'ceramic', 'lead-free glaze'],
    hue: [0, 360],
    sat: [0, 0.4],
    edge: [0.35, 0.9],
    weight: [0.2, 3],
    co2PerKg: 1.4,
    price: [40, 800],
    condition: 'Chips and hairline cracks are the deciding factor.',
    safety: ['Discard anything with a crack that runs into a food-contact area.', 'Handle broken glass with gloves and wrap it before disposal.'],
    reuse: [
      { title: 'Reuse jars for dry storage', desc: 'Washed jars with tight lids keep rice, beans, spices and tea dry and pest-free.', difficulty: 'easy', time: '10 min', tools: [] },
      { title: 'Make lanterns or candle holders', desc: 'A jar, wire handle and candle make a safe, windproof light for outdoor evenings.', difficulty: 'easy', time: '20 min', tools: ['wire', 'pliers'] },
      { title: 'Build a herb or seedling garden', desc: 'Bottles cut in half become self-watering planters for windowsills.', difficulty: 'easy', time: '30 min', tools: ['cutter', 'gloves'] },
      { title: 'Take it to a glass collection point', desc: 'Glass recycles endlessly with no loss of quality.', difficulty: 'easy', time: '15 min', tools: [] },
    ],
  },
  {
    id: 'books-paper',
    label: 'Books & paper',
    category: 'books-paper',
    keywords: ['book', 'books', 'paper', 'notebook', 'magazine', 'newspaper', 'cardboard book', 'school book', 'copybook'],
    materials: ['paper', 'cardboard cover', 'glue binding'],
    hue: [0, 360],
    sat: [0, 0.5],
    edge: [0.3, 0.8],
    weight: [0.3, 12],
    co2PerKg: 1.1,
    price: [20, 400],
    condition: 'Binding and page condition decide reuse value.',
    safety: ['Keep paper dry and away from damp walls to avoid mould.'],
    reuse: [
      { title: 'Stock a school or library shelf', desc: 'Textbooks and readers stay useful for years; schools will take them in good condition.', difficulty: 'easy', time: '15 min', tools: [] },
      { title: 'Start a community reading corner', desc: 'A shelf of donated books in a clinic or teahouse becomes a shared resource.', difficulty: 'easy', time: '1 hour', tools: ['shelf'] },
      { title: 'Turn damaged pages into craft paper', desc: 'Clean pages work for paper-making workshops and children’s art classes.', difficulty: 'medium', time: '2 hours', tools: ['blender', 'frames'] },
      { title: 'Recycle as clean paper waste', desc: 'Keep it dry and bundled — wet or greasy paper has no recycling value.', difficulty: 'easy', time: '10 min', tools: [] },
    ],
  },
  {
    id: 'metal-scrap',
    label: 'Metal items',
    category: 'metal',
    keywords: ['metal', 'iron', 'steel', 'aluminium', 'copper', 'wire', 'pipe', 'gate', 'bar', 'sheet', 'scrap', 'tool'],
    materials: ['steel', 'aluminium', 'copper'],
    hue: [0, 360],
    sat: [0, 0.25],
    edge: [0.4, 0.95],
    weight: [2, 40],
    co2PerKg: 1.9,
    price: [200, 6000],
    condition: 'Rust is usually surface-level and can be treated.',
    safety: ['Wear gloves when handling cut sheet metal.', 'Do not burn coated metal — the fumes are toxic.'],
    reuse: [
      { title: 'Sell it to a fabricator', desc: 'Local workshops buy clean offcuts for gates, frames and repairs.', difficulty: 'easy', time: '30 min', tools: [] },
      { title: 'Rebuild it into shelving', desc: 'Straight lengths of angle iron make strong shelves when welded or bolted.', difficulty: 'advanced', time: '3 hours', tools: ['welder', 'grinder'] },
      { title: 'Make garden tools or stakes', desc: 'Cut pipe and rebar become plant stakes, trellis frames and tool handles.', difficulty: 'medium', time: '1 hour', tools: ['hacksaw', 'file'] },
      { title: 'Take it to a scrap dealer', desc: 'Metal is the most reliably paid recycling stream in the city.', difficulty: 'easy', time: '30 min', tools: [] },
    ],
  },
  {
    id: 'bicycle',
    label: 'Bicycle or transport item',
    category: 'bicycles',
    keywords: ['bicycle', 'bike', 'cycle', 'wheel', 'tyre', 'tire', 'scooter', 'cart', 'handlebar', 'frame bike'],
    materials: ['steel frame', 'rubber tyres', 'aluminium rims'],
    hue: [0, 360],
    sat: [0.1, 0.9],
    edge: [0.4, 0.95],
    weight: [8, 22],
    co2PerKg: 3.3,
    price: [1500, 14000],
    condition: 'Tyres, brake pads and cables are cheap to replace.',
    safety: ['Test brakes and tyres before anyone rides it.', 'Replace a cracked frame — it cannot be safely repaired.'],
    reuse: [
      { title: 'Service it and donate it', desc: 'A working bicycle can cut a student’s daily travel cost to zero.', difficulty: 'easy', time: '1 hour', tools: ['pump', 'spanners'] },
      { title: 'Convert it into a cargo trike', desc: 'A workshop can add a rear box for market deliveries or water transport.', difficulty: 'advanced', time: '1 day', tools: ['welder'] },
      { title: 'Build a pedal-powered tool', desc: 'The drivetrain can run a small pump, grinder or phone charger.', difficulty: 'advanced', time: '1 day', tools: ['welder', 'drill'] },
      { title: 'Reuse parts for repairs', desc: 'Wheels, seats and chains keep other bicycles on the road.', difficulty: 'easy', time: '30 min', tools: ['spanners'] },
    ],
  },
  {
    id: 'toys',
    label: 'Toys & children’s items',
    category: 'toys',
    keywords: ['toy', 'toys', 'doll', 'lego', 'puzzle', 'stroller', 'pram', 'game', 'ball', 'children', 'baby'],
    materials: ['plastic', 'wood', 'fabric'],
    hue: [0, 360],
    sat: [0.2, 0.95],
    edge: [0.2, 0.7],
    weight: [0.3, 6],
    co2PerKg: 6.4,
    price: [80, 2500],
    condition: 'Missing pieces and small breakages are normal.',
    safety: ['Check for small detachable parts before giving toys to children under three.', 'Clean and disinfect everything first.'],
    reuse: [
      { title: 'Donate to a kindergarten', desc: 'Nurseries and clinics with children’s corners take clean, complete toys.', difficulty: 'easy', time: '20 min', tools: [] },
      { title: 'Build a shared toy library', desc: 'Families can swap toys monthly instead of buying new ones.', difficulty: 'easy', time: '1 hour', tools: [] },
      { title: 'Repaint and repair wooden toys', desc: 'Sand, repaint with child-safe paint and replace missing wheels or pegs.', difficulty: 'medium', time: '2 hours', tools: ['sandpaper', 'paint', 'glue'] },
      { title: 'Sort plastic parts for recycling', desc: 'Broken plastic toys belong in a plastic recycling stream, not in the street.', difficulty: 'easy', time: '15 min', tools: [] },
    ],
  },
  {
    id: 'shoes-bags',
    label: 'Shoes or bags',
    category: 'shoes-bags',
    keywords: ['shoe', 'shoes', 'sandal', 'boot', 'bag', 'handbag', 'backpack', 'suitcase', 'leather', 'belt'],
    materials: ['leather', 'synthetic upper', 'rubber sole'],
    hue: [0, 60],
    sat: [0.05, 0.6],
    edge: [0.25, 0.7],
    weight: [0.3, 3],
    co2PerKg: 14,
    price: [100, 2500],
    condition: 'Soles and stitching wear out before the upper does.',
    safety: ['Clean and dry thoroughly before donating; fungal growth spreads easily.'],
    reuse: [
      { title: 'Resole instead of replacing', desc: 'A cobbler can replace the sole for a fraction of a new pair’s price.', difficulty: 'easy', time: '1 day', tools: ['cobbler'] },
      { title: 'Donate pairs in wearable condition', desc: 'Footwear is one of the least donated and most needed items.', difficulty: 'easy', time: '10 min', tools: [] },
      { title: 'Reuse leather for repairs', desc: 'A leather upper can be cut into patches for bags, belts and upholstery.', difficulty: 'medium', time: '1 hour', tools: ['knife', 'awl'] },
      { title: 'Recycle the rubber and textile', desc: 'Soles go to rubber crumb, uppers to textile recovery.', difficulty: 'easy', time: '15 min', tools: [] },
    ],
  },
  {
    id: 'construction',
    label: 'Building materials',
    category: 'construction',
    keywords: ['brick', 'cement', 'tile', 'pipe pvc', 'beam', 'lumber', 'plaster', 'insulation', 'door', 'window frame', 'roof', 'sand', 'gravel', 'construction'],
    materials: ['concrete', 'fired clay', 'PVC', 'steel rebar'],
    hue: [0, 60],
    sat: [0, 0.4],
    edge: [0.3, 0.8],
    weight: [10, 120],
    co2PerKg: 0.9,
    price: [200, 9000],
    condition: 'Clean, dry and uncracked material keeps most of its value.',
    safety: ['Stack heavy material safely and away from walkways.', 'Do not reuse material from a demolished structure without an engineer’s check.'],
    reuse: [
      { title: 'Offer it to a nearby build', desc: 'Leftover bricks, tiles and timber are bought by small builders at half the new price.', difficulty: 'easy', time: '30 min', tools: [] },
      { title: 'Use offcuts for a community repair', desc: 'Mosques, schools and clinics often need small quantities for repairs.', difficulty: 'easy', time: '1 hour', tools: [] },
      { title: 'Build planters and benches', desc: 'Bricks and tiles make durable outdoor seating and raised beds.', difficulty: 'medium', time: '3 hours', tools: ['trowel', 'level'] },
      { title: 'Crush clean rubble for fill', desc: 'Clean concrete rubble replaces gravel in paths and foundations.', difficulty: 'medium', time: '2 hours', tools: ['hammer'] },
    ],
  },
  {
    id: 'packaging',
    label: 'Packaging & cartons',
    category: 'packaging',
    keywords: ['box', 'carton', 'cardboard', 'crate', 'pallet', 'packaging', 'bubble wrap', 'bag plastic', 'container plastic'],
    materials: ['corrugated cardboard', 'LDPE film', 'wood pallet'],
    hue: [15, 50],
    sat: [0.05, 0.6],
    edge: [0.3, 0.85],
    weight: [0.2, 15],
    co2PerKg: 1.6,
    price: [20, 500],
    condition: 'Dry, flattened cartons keep full recycling value.',
    safety: ['Keep dry — wet cardboard cannot be recycled and grows mould.'],
    reuse: [
      { title: 'Reuse boxes for moving and storage', desc: 'Shops and families moving house always need strong boxes; flatten and bundle them.', difficulty: 'easy', time: '10 min', tools: ['tape'] },
      { title: 'Give them to a market trader', desc: 'Fruit and vegetable sellers reuse cartons daily.', difficulty: 'easy', time: '15 min', tools: [] },
      { title: 'Build seedling trays', desc: 'Waxed carton sections make biodegradable starter pots for a garden.', difficulty: 'easy', time: '30 min', tools: ['scissors'] },
      { title: 'Bundle for paper recycling', desc: 'Flattened, dry cartons are a steady income stream for waste pickers.', difficulty: 'easy', time: '15 min', tools: [] },
    ],
  },
  {
    id: 'garden',
    label: 'Garden & outdoor items',
    category: 'garden',
    keywords: ['hose', 'spade', 'shovel', 'rake', 'garden', 'plant', 'pot', 'wheelbarrow', 'ladder', 'tent', 'rope'],
    materials: ['steel', 'plastic', 'wood handle'],
    hue: [60, 180],
    sat: [0.1, 0.8],
    edge: [0.3, 0.8],
    weight: [1, 18],
    co2PerKg: 3.5,
    price: [200, 4000],
    condition: 'Handles and blades wear; most parts are replaceable.',
    safety: ['Sharpen blades carefully and oil metal parts against rust.'],
    reuse: [
      { title: 'Repair the handle and keep using it', desc: 'A new wooden handle costs very little and restores a good tool.', difficulty: 'easy', time: '45 min', tools: ['saw', 'file'] },
      { title: 'Lend it to a community garden', desc: 'Shared tools serve dozens of households that cannot each buy their own.', difficulty: 'easy', time: '15 min', tools: [] },
      { title: 'Convert pots into planters', desc: 'Cracked pots still work with a liner and drainage stones.', difficulty: 'easy', time: '20 min', tools: [] },
      { title: 'Recycle the metal head', desc: 'Steel tool heads are a clean scrap stream.', difficulty: 'easy', time: '15 min', tools: [] },
    ],
  },
];

const CONDITION_FACTOR = { new: 1, good: 0.8, fair: 0.55, poor: 0.3 };
const CONDITION_LABEL = {
  new: 'Like new',
  good: 'Good — light wear',
  fair: 'Fair — visible wear',
  poor: 'Poor — needs repair',
};

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function hexToHsl(hex) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(String(hex).trim());
  if (!m) return null;
  const r = parseInt(m[1], 16) / 255;
  const g = parseInt(m[2], 16) / 255;
  const b = parseInt(m[3], 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return { h, s, l };
}

function hueDistance(a, b) {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

function tokenise(text) {
  return String(text || '')
    .toLowerCase()
    .split(/[^a-z\u0600-\u06FF]+/)
    .filter((t) => t.length > 2);
}

function scoreArchetype(arch, tokens, colourStats, features) {
  let score = 0;
  let keywordHits = 0;

  for (const token of tokens) {
    for (const kw of arch.keywords) {
      if (token === kw) {
        score += 3;
        keywordHits++;
        break;
      }
      if (token.includes(kw) || kw.includes(token)) {
        score += 1.5;
        keywordHits++;
        break;
      }
    }
    if (arch.label.toLowerCase().includes(token)) score += 1.5;
  }

  if (arch.hue && colourStats) {
    const [lo, hi] = arch.hue;
    const mid = lo <= hi ? (lo + hi) / 2 : ((lo + (hi + 360)) / 2) % 360;
    const dist = hueDistance(colourStats.h, mid);
    if (dist < 25) score += 1.4;
    else if (dist < 55) score += 0.6;
  }
  if (arch.sat && colourStats) {
    const [lo, hi] = arch.sat;
    if (colourStats.s >= lo - 0.1 && colourStats.s <= hi + 0.1) score += 0.7;
  }
  if (arch.edge && typeof features.edgeDensity === 'number') {
    const [lo, hi] = arch.edge;
    if (features.edgeDensity >= lo && features.edgeDensity <= hi) score += 0.9;
  }

  return { score, keywordHits };
}

function pick(list, seed) {
  return list[Math.floor(seed * list.length) % list.length];
}

export function analyse(input = {}) {
  const { hint = '', filename = '', condition = 'good', features = {} } = input;
  const tokens = tokenise(`${hint} ${filename}`);
  const colours = Array.isArray(features.dominantColors) ? features.dominantColors : [];
  const colourStats = colours.length ? hexToHsl(colours[0]) : null;

  const ranked = ARCHETYPES.map((arch) => ({
    arch,
    ...scoreArchetype(arch, tokens, colourStats, features),
  })).sort((a, b) => b.score - a.score);

  const best = ranked[0];
  const runnerUp = ranked[1];
  const seed = hashString(`${hint}|${filename}|${colours.join(',')}`);

  const keywordStrength = Math.min(1, best.keywordHits / 2);
  const separation = best.score > 0 ? Math.min(1, (best.score - runnerUp.score) / 4) : 0;
  let confidence = 0.42 + 0.34 * keywordStrength + 0.16 * separation + 0.05 * seed;
  if (!tokens.length) confidence = Math.min(confidence, 0.58);
  confidence = Math.max(0.34, Math.min(0.96, confidence));

  const arch = best.arch;
  const condFactor = CONDITION_FACTOR[condition] ?? 0.75;

  const texture = (features.edgeDensity ?? 0.5) * 0.6 + (1 - Math.abs((features.brightness ?? 0.5) - 0.5)) * 0.4;
  const weightKg = +(arch.weight[0] + (arch.weight[1] - arch.weight[0]) * (0.35 + 0.5 * texture + 0.15 * seed)).toFixed(1);
  const co2Kg = +(weightKg * arch.co2PerKg).toFixed(1);

  const priceLow = Math.round((arch.price[0] * condFactor) / 50) * 50;
  const priceHigh = Math.round((arch.price[1] * condFactor) / 50) * 50;

  const ideas = arch.reuse.slice(0, 4);
  const ideaCount = Math.min(ideas.length, 3 + Math.round(seed));

  let nextAction;
  if (condition === 'poor') {
    nextAction = { type: 'repair', label: 'Repair or recycle', detail: 'In this condition the repair path is only worth it if the part cost stays below half the resale value. Otherwise route it to recycling.' };
  } else if (arch.category === 'electronics' || arch.category === 'appliances') {
    nextAction = { type: 'repair', label: 'Test it, then repair', detail: 'Run a basic safety check first. If it powers on, a repair shop can usually restore it cheaply.' };
  } else if (condition === 'new' || condition === 'good') {
    nextAction = { type: 'donate', label: 'Donate or sell locally', detail: 'Good condition items move fastest as free donations, and sell quickly at 40-60% of the new price.' };
  } else {
    nextAction = { type: 'exchange', label: 'Offer it for exchange', detail: 'Fair-condition items work well in swaps where the other person can finish the repair.' };
  }

  return {
    engine: ENGINE,
    itemLabel: arch.label,
    category: arch.category,
    categoryName: CATEGORY_NAMES[arch.category] || 'Other',
    confidence: +confidence.toFixed(2),
    materials: arch.materials,
    conditionHint: arch.condition,
    conditionLabel: CONDITION_LABEL[condition] || CONDITION_LABEL.good,
    reuseIdeas: ideas.slice(0, ideaCount),
    safety: arch.safety,
    nextAction,
    estimate: {
      weightKg,
      co2Kg,
      priceLow,
      priceHigh,
      currency: 'AFN',
      assumptions: 'Weight and CO₂e are category estimates from typical item mass and published material factors — not a verified measurement.',
    },
    featuresSeen: {
      dominantColors: colours.slice(0, 5),
      brightness: features.brightness ?? null,
      edgeDensity: features.edgeDensity ?? null,
      aspect: features.aspect ?? null,
    },
    alternatives: ranked.slice(1, 3).map((r) => ({
      itemLabel: r.arch.label,
      category: r.arch.category,
      confidence: +Math.max(0.15, confidence * (r.score / Math.max(best.score, 0.001)) * 0.85).toFixed(2),
    })),
  };
}

export function secondLife(input = {}) {
  const { prompt = '', condition = 'good' } = input;
  const tokens = tokenise(prompt);
  const ranked = ARCHETYPES.map((arch) => ({ arch, ...scoreArchetype(arch, tokens, null, {}) })).sort(
    (a, b) => b.score - a.score,
  );
  const arch = ranked[0].arch;
  const seed = hashString(prompt || arch.id);
  const ideas = [...arch.reuse].sort(() => 0).slice(0, 5);

  return {
    engine: ENGINE,
    itemLabel: arch.label,
    category: arch.category,
    categoryName: CATEGORY_NAMES[arch.category] || 'Other',
    confidence: +Math.min(0.9, 0.4 + Math.min(1, ranked[0].score / 6) * 0.45 + seed * 0.05).toFixed(2),
    materials: arch.materials,
    ideas: ideas.map((idea, index) => ({
      ...idea,
      steps: buildSteps(idea, arch, index),
      safety: arch.safety[index % arch.safety.length],
    })),
    safety: arch.safety,
    note: 'These are creative starting points, not engineering advice. Check load, electrical and child-safety factors before building anything structural.',
    estimate: {
      weightKg: +(arch.weight[0] + (arch.weight[1] - arch.weight[0]) * (0.4 + seed * 0.4)).toFixed(1),
      co2Kg: 0,
      currency: 'AFN',
    },
    conditionLabel: CONDITION_LABEL[condition] || CONDITION_LABEL.good,
  };
}

function buildSteps(idea, arch, index) {
  const base = [
    `Clean and inspect the ${arch.label.toLowerCase()} — note cracks, loose fixings and any missing parts.`,
    `Gather the tools: ${(idea.tools && idea.tools.length ? idea.tools.join(', ') : 'basic hand tools')}.`,
  ];
  const middle = {
    0: ['Measure the space it will live in and mark your cuts before cutting anything.', 'Dry-fit the pieces, then fix them with the right screws or adhesive.'],
    1: ['Disassemble carefully and keep every fixing — they are the hardest part to replace.', 'Rebuild the frame at the new size and check it is square before tightening.'],
    2: ['Sand or clean the surface so the finish will bond evenly.', 'Apply the finish in thin coats and let each one dry fully.'],
  }[index % 3];
  return [...base, ...middle, 'Test it in place for wobble, sharp edges and stability before daily use.'];
}

export const CATEGORY_LIST = Object.entries(CATEGORY_NAMES).map(([slug, name]) => ({ slug, name }));
