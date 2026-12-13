// Sunhook Lagoon: static game data. Species, spots, day phases and tackle.
// Every value here is hand tuned so that where you cast, when you cast and
// what you cast with all change what is likely to bite.

export const PHASES = [
  { id: 'dawn',   name: 'Dawn',        sky: ['#ffe3b3', '#bfe8f2'], sun: 0.12, water: ['#37c8c3', '#0e7d99'], hint: 'Eels and shy fish feed in the first light.' },
  { id: 'morning',name: 'Morning',     sky: ['#aee3ff', '#e8fbff'], sun: 0.34, water: ['#2fd4cf', '#0b84a5'], hint: 'Reef fish are bold and hungry.' },
  { id: 'midday', name: 'Midday',      sky: ['#8fd8ff', '#e6fbff'], sun: 0.52, water: ['#25c9d8', '#087f9e'], hint: 'Big hunters patrol the deep channel.' },
  { id: 'golden', name: 'Golden Hour', sky: ['#ffd9a0', '#cdeef5'], sun: 0.78, water: ['#35c2b8', '#0a7d94'], hint: 'Golden fish rise as the light turns warm.' },
  { id: 'dusk',   name: 'Dusk',        sky: ['#ffc4a3', '#a8d8e8'], sun: 0.94, water: ['#2aa8b8', '#075e82'], hint: 'Rare night feeders slip in early.' },
];

export const SPOTS = [
  { id: 'pier',    name: 'Coral Pier',    blurb: 'Shallow, friendly reef', depth: '2 to 6 m' },
  { id: 'mangrove',name: 'Mangrove Shade',blurb: 'Roots hide eels', depth: '3 to 9 m' },
  { id: 'channel', name: 'Deep Channel',  blurb: 'Cold current, big hunters', depth: '10 to 25 m' },
];

// pattern: stripes | spots | band | plain | fin
// behavior: steady | darter | diver | jumper  (how it fights on the line)
// zones: preferred cast distance 0 near, 1 mid, 2 far
export const SPECIES = [
  { id:'sprat',   name:'Sun Sprat',        rarity:'Common',    kg:[0.2,0.9],  coins:14,  fight:0.35, behavior:'darter', zones:[0,1],   spots:['pier','mangrove'], phases:['dawn','morning','midday','golden'], body:'#ffd23f', belly:'#fff3c4', fin:'#ff8c42', pattern:'band',   shape:0.9,  hint:'Everywhere in daylight, close to the pier.' },
  { id:'perch',   name:'Coral Perch',      rarity:'Common',    kg:[0.5,1.8],  coins:22,  fight:0.45, behavior:'steady', zones:[0,1],   spots:['pier'],            phases:['morning','midday','golden'],        body:'#ff7b54', belly:'#ffe0d1', fin:'#d64541', pattern:'stripes',shape:1.05, hint:'Hovers over the coral heads at Coral Pier.' },
  { id:'damsel',  name:'Lagoon Damsel',    rarity:'Common',    kg:[0.3,1.1],  coins:26,  fight:0.4,  behavior:'darter', zones:[0],     spots:['pier','mangrove'], phases:['morning','midday'],                 body:'#22b8e6', belly:'#d6f4ff', fin:'#ffcf3f', pattern:'band',   shape:0.95, hint:'A blue spark in the shallows before noon.' },
  { id:'mullet',  name:'Silver Mullet',    rarity:'Common',    kg:[0.8,2.6],  coins:20,  fight:0.55, behavior:'steady', zones:[1,2],   spots:['pier','channel'],  phases:['dawn','morning','golden','dusk'],   body:'#c7d8de', belly:'#ffffff', fin:'#7fb3c8', pattern:'plain',  shape:1.15, hint:'Schools cruise the mid water at first and last light.' },
  { id:'parrot',  name:'Parrot Wrasse',    rarity:'Uncommon',  kg:[1.0,3.4],  coins:48,  fight:0.6,  behavior:'diver',  zones:[0,1],   spots:['pier'],            phases:['morning','midday'],                 body:'#2fd67a', belly:'#e2ffd9', fin:'#ff5d8f', pattern:'spots',  shape:1.0,  hint:'Crunches coral at the pier on bright mornings.' },
  { id:'snapper', name:'Ember Snapper',    rarity:'Uncommon',  kg:[1.2,4.2],  coins:55,  fight:0.7,  behavior:'diver',  zones:[1,2],   spots:['mangrove','channel'],phases:['golden','dusk','dawn'],           body:'#e63946', belly:'#ffd9d9', fin:'#8f1d2c', pattern:'stripes',shape:1.1,  hint:'Ambushes from the mangrove roots at golden hour.' },
  { id:'eel',     name:'Ribbon Eel',       rarity:'Uncommon',  kg:[0.6,2.2],  coins:62,  fight:0.65, behavior:'darter', zones:[0,1],   spots:['mangrove'],        phases:['dawn','dusk'],                      body:'#2ec4b6', belly:'#d9fff8', fin:'#ffcf3f', pattern:'band',   shape:1.7,  hint:'Threads the roots at dawn and dusk.' },
  { id:'trevally',name:'Turquoise Trevally',rarity:'Rare',     kg:[2.5,7.5],  coins:95,  fight:0.95, behavior:'jumper', zones:[1,2],   spots:['channel','pier'],  phases:['midday','golden'],                  body:'#14b8c4', belly:'#e0fbff', fin:'#0b6e8c', pattern:'plain',  shape:1.2,  hint:'Leaps clear of the channel under a high sun.' },
  { id:'grouper', name:'Honeycomb Grouper',rarity:'Rare',      kg:[3.0,9.0],  coins:110, fight:1.05, behavior:'diver',  zones:[2],     spots:['channel','mangrove'],phases:['midday','dusk'],                  body:'#b07d4f', belly:'#f3e2c7', fin:'#6e4a2f', pattern:'spots',  shape:0.95, hint:'Sits deep and heavy. Far casts only.' },
  { id:'golden',  name:'Gilded Mahi',      rarity:'Rare',      kg:[2.0,6.0],  coins:130, fight:1.0,  behavior:'jumper', zones:[2],     spots:['channel'],         phases:['golden'],                           body:'#ffc93f', belly:'#fff7d6', fin:'#1fae7a', pattern:'spots',  shape:1.25, hint:'Only rides the channel in golden light.' },
  { id:'sail',    name:'Sailfin Marlin',   rarity:'Epic',      kg:[6.0,16.0], coins:240, fight:1.35, behavior:'jumper', zones:[2],     spots:['channel'],         phases:['midday','golden'],                  body:'#2f7fd0', belly:'#e3f2ff', fin:'#174a7c', pattern:'stripes',shape:1.45, hint:'A blue sail over deep water. Bring strong line.' },
  { id:'moon',    name:'Moon Opah',        rarity:'Legendary', kg:[4.0,11.0], coins:420, fight:1.25, behavior:'steady', zones:[1,2],   spots:['mangrove','channel'],phases:['dusk','dawn'],                     body:'#f4f1e6', belly:'#ffffff', fin:'#e8a13a', pattern:'spots',  shape:0.85, hint:'A pale disc that feeds when day hands over to night.' },
];

export const RARITY_COLORS = {
  Common: '#5b8c5a', Uncommon: '#1d8fa8', Rare: '#e07b24', Epic: '#c73e54', Legendary: '#b8860b',
};
export const RARITY_WEIGHT = { Common: 100, Uncommon: 46, Rare: 17, Epic: 5, Legendary: 1.6 };

export const TACKLE = {
  rod: [
    { name: 'Bamboo Rod',      price: 0,    desc: 'A trusty starter. Cast zones are narrow.' },
    { name: 'Glassfiber Rod',  price: 180,  desc: 'Wider sweet spots, steadier power needle.' },
    { name: 'Carbon Rod',      price: 520,  desc: 'Far casts land true. Reel speed up.' },
    { name: 'Sunhook Master',  price: 1400, desc: 'The lagoon legend. Fast reel, huge sweet spots.' },
  ],
  line: [
    { name: 'Twine Line',      price: 0,    desc: 'Snaps if you bully a big fish.' },
    { name: 'Braided Line',    price: 160,  desc: 'Tension climbs slower. Safer surges.' },
    { name: 'Titanium Line',   price: 480,  desc: 'Hold through almost any run.' },
    { name: 'Dragon Silk Line',price: 1250, desc: 'Nearly unbreakable. Fight with confidence.' },
  ],
  bait: [
    { name: 'Bread Crumb',     price: 0,    desc: 'Fish nibble slowly. Short bite window.' },
    { name: 'Shrimp Bits',     price: 150,  desc: 'Faster bites, longer reaction window.' },
    { name: 'Glow Lure',       price: 450,  desc: 'Rare fish notice you. Generous window.' },
    { name: 'Golden Fly',      price: 1150, desc: 'Legends turn their heads for this.' },
  ],
};

export const ZONE_NAMES = ['Near shallows', 'Mid reef', 'Far channel'];
