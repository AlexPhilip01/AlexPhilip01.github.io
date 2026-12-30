// Building and place information shown in the info panel and used by search, the map and the tour.
// Every entry lists its sources and how confident the identification and position are:
//   verified   - identity and position established from authoritative sources (Historic England grid references, official pages)
//   probable   - identity inferred from official descriptions of where it is (e.g. "opposite Founder's central entrance")
//   project    - identified on the ground by the original project (campus drive video); not independently verified here
//   candidate  - plausible match, unconfirmed; shown with a question mark
//   map        - named on the official campus map (June 2026); outline read off that map
//   area       - an approximate area rather than one building
export const SRC = {
  he_founders: { label: 'Historic England list entry 1028946', url: 'https://historicengland.org.uk/listing/the-list/list-entry/1028946' },
  he_statue_n: { label: 'Listed building 1189442 (statue, North Quad)', url: 'https://britishlistedbuildings.co.uk/101189442-royal-holloway-college-statue-in-north-quadrangle-runnymede-englefield-green-east-ward' },
  he_statue_s: { label: 'Listed building 1028947 (statue, South Quad)', url: 'https://britishlistedbuildings.co.uk/101028947' },
  he_pool: { label: 'Listed building 1378057 (swimming pool)', url: 'https://britishlistedbuildings.co.uk/101378057-royal-holloway-college-swimming-pool-south-west-of-main-building-runnymede-englefield-green-east-ward' },
  he_gates: { label: 'Listed building 1294234 (entrance gates and lodge)', url: 'https://britishlistedbuildings.co.uk/101294234-royal-holloway-college-entrance-gates-and-lodge-runnymede-englefield-green-east-ward' },
  rh_history: { label: 'Royal Holloway: history of the college', url: 'https://www.royalholloway.ac.uk/about-us/art-collections-and-archives/picture-gallery/history-of-the-college/' },
  rh_campus: { label: 'Royal Holloway: our campus', url: 'https://www.royalholloway.ac.uk/student-life/our-campus/' },
  rh_find: { label: 'Royal Holloway: how to find us', url: 'https://royalholloway.ac.uk/about-us/more/how-to-find-us' },
  rh_map: { label: 'Royal Holloway campus map (August 2025)', url: 'https://www.royalholloway.ac.uk/media/o3kd5zcu/campus-map-august-2025.pdf' },
  rh_map26: { label: 'Royal Holloway campus map (open day, June 2026)', url: 'https://www.royalholloway.ac.uk/media/meball5n/june-open-day-2026-map.pdf' },
  vt_life: { label: 'Official virtual tour (Life)', url: 'https://virtualexperience.royalholloway.ac.uk/file_hosting/virtual-tour-2025/life.html' },
  vt_study: { label: 'Official virtual tour (Study)', url: 'https://virtualexperience.royalholloway.ac.uk/file_hosting/virtual-tour-2025/study.html' },
  rh_ewd: { label: 'Royal Holloway news: opening of the Emily Wilding Davison Building', url: 'https://www.royalholloway.ac.uk/about-us/news/hrh-the-princess-royal-opens-the-new-emily-wilding-davison-building-at-royal-holloway' },
  rh_shilling: { label: 'Royal Holloway: the Beatrice Shilling Building', url: 'https://venue.royalholloway.ac.uk/student-life/our-campus/explore-the-campus/campus-investment/the-beatrice-shilling-building' },
  rh_isg: { label: 'Royal Holloway: history of the Information Security Group (PDF)', url: 'https://www.royalholloway.ac.uk/media/2019/historyofisg.pdf' },
  acc_square: { label: "AccessAble: Sports Centre to Founder's Square", url: 'https://www.accessable.co.uk/royal-holloway-university-of-london/access-guides/route-from-sports-centre-via-accommodation-blocks-and-the-hub-to-the-founders-square' },
  acc_ewd: { label: 'AccessAble: Emily Wilding Davison Building', url: 'https://www.accessable.co.uk/royal-holloway-university-of-london/access-guides/emily-wilding-davison-building' },
  rh_animals: { label: 'Royal Holloway: Animals on Campus Policy (2025)', url: 'https://venue.royalholloway.ac.uk/media/jkhnve3r/animals-on-campus-policy-with-cover-sheet-2025.pdf' },
  rh_ponds: { label: 'Royal Holloway: Ponds and streams board', url: 'https://royalholloway.ac.uk/media/1n5n0xlk/ponds-and-streams.pdf' },
  rh_trail: { label: 'Royal Holloway: Canada Copse trail', url: 'https://www.royalholloway.ac.uk/media/ipgehehh/woodland-trail.pdf' },
  acc_sports: { label: "AccessAble: Founder's Square to the Sports Centre", url: 'https://www.accessable.co.uk/royal-holloway-university-of-london/access-guides/route-from-founders-square-to-sports-centre-via-accommodation-blocks-and-the-hub' },
  rh_parking: { label: 'Royal Holloway car park map', url: 'https://www.royalholloway.ac.uk/media/bqnesw1s/9591-estates-car-park-map.pdf' },
  acc_gowar: { label: 'AccessAble: Gowar', url: 'https://www.accessable.co.uk/royal-holloway-university-of-london/access-guides/gowar' },
  osm: { label: 'OpenStreetMap', url: 'https://www.openstreetmap.org/relation/20173407' },
  osm_col: { label: 'OpenStreetMap: Colossus', url: 'https://www.openstreetmap.org/node/6785718775' },
  rh_colossus: { label: 'Royal Holloway: our mascot, Colossus', url: 'https://www.royalholloway.ac.uk/about-us/our-history/our-story/our-mascot-colossus/' },
  green: { label: 'Greenspace Designs: timber sculptures', url: 'https://www.greenspace.co.uk/timber-sculptures-2/' },
  first8: { label: 'First Bus: route 8 timetable', url: 'https://www.firstbus.co.uk/berkshire-thames-valley/plan-journey/timetables/?operator=1&service=8' },
  bt8: { label: 'bustimes.org: route 8', url: 'https://bustimes.org/services/8-slough-queensmere-heathrow-terminal-5' },
  acc_su: { label: "AccessAble: Students' Union", url: 'https://www.accessable.co.uk/royal-holloway-university-of-london/access-guides/students-union' },
  acc_bedford: { label: 'AccessAble: Bedford Building', url: 'https://www.accessable.co.uk/royal-holloway-university-of-london/access-guides/bedford-building' },
  wiki_founders: { label: "Wikipedia: Founder's Building", url: 'https://en.wikipedia.org/wiki/Founder%27s_Building' },
  vweb: { label: 'Victorian Web: Royal Holloway College', url: 'https://victorianweb.org/art/architecture/holloway/1.html' },
  project: { label: 'Original RHUL Campus Drive project (campus drive video)', url: 'https://alexphilip01.github.io/rhul.html' }
};

// ref: { building: 'Bxx' } | { feature: 'northQuad' } (Founder's Building features) | { place: id } | { xz: [x, z] }
export const ENTRIES = [
  {
    id: 'founders', name: "Founder's Building", ref: { building: 'B25' }, conf: 'verified', category: 'historic',
    func: 'Picture Gallery, Chapel, dining hall, reading room, lecture theatre, offices and accommodation for around 500 students.',
    text: ["Designed by William Henry Crossland for Thomas Holloway and modelled on French Renaissance châteaux, chiefly Chambord. The first brick was laid in 1879; Queen Victoria opened the college in 1886.",
      'Four storeys and an attic of red brick with stone bands and dressings, built round two courtyards. The entrance front faces north-west towards Egham Hill.'],
    sig: 'Grade I listed (1986). Pevsner called it "the most ebullient Victorian building in the Home Counties."',
    sources: ['he_founders', 'rh_history', 'rh_campus', 'vweb'], tour: true
  },
  {
    id: 'clock-tower', name: 'Clock Tower (entrance front)', ref: { feature: 'clockTower' }, conf: 'verified', category: 'feature',
    func: "Main entrance arch on the north-west front of Founder's Building.",
    text: ['A central arch leads through to the North Quad. The three-storey centre section carries an entablature, a balustrade and a clock face; the north tower above is known as the Clock Tower.'],
    sig: 'Tower height from the 2023 national laser survey.', sources: ['he_founders', 'wiki_founders']
  },
  {
    id: 'north-quad', name: 'North Quad', ref: { feature: 'northQuad' }, conf: 'verified', category: 'feature',
    func: "The north courtyard of Founder's Building, with lawns, paths and seating.",
    text: ['At its centre stands a statue of Queen Victoria beside a throne, on a plinth carried by four bulbous columns, by Count Gleichen (1887). Queen Victoria granted the "Royal" title to Holloway College.'],
    sig: 'The statue is listed Grade II; its grid reference was used to position this model.', sources: ['he_statue_n', 'vt_life', 'rh_history']
  },
  {
    id: 'south-quad', name: 'South Quad', ref: { feature: 'southQuad' }, conf: 'verified', category: 'feature',
    func: "The south courtyard of Founder's Building; home to the Crosslands bar and eatery.",
    text: ['At its centre is the statue of Thomas Holloway standing and Jane Holloway seated, by Count Gleichen (c. 1887), on a Baroque plinth with four muses at the corners.'],
    sig: 'The statue is listed Grade II; its grid reference was used to position this model.', sources: ['he_statue_s', 'vt_life']
  },
  {
    id: 'chapel', name: 'Chapel', ref: { feature: 'chapel' }, conf: 'verified', category: 'feature',
    func: 'Non-denominational chapel: Choral Evensong, Compline and Catholic Masses; known for daily sung morning services.',
    text: ['The Chapel lies east of the main entrance inside Founder\'s Building, with a depressed barrel-vaulted ceiling, painted relief panels and an apse. The Chapel Choir gives around 50 concerts a year.'],
    sig: 'Interior position from the Historic England description; the interior is not modelled.', sources: ['he_founders', 'vt_life', 'vweb']
  },
  {
    id: 'gallery', name: 'Picture Gallery', ref: { feature: 'gallery' }, conf: 'verified', category: 'feature',
    func: "Thomas Holloway's collection of Victorian paintings, open to students, staff and visitors.",
    text: ['West of the main entrance, under a barrel-vaulted ceiling. Holloway bought 77 paintings for the college; artists include William Powell Frith, John Everett Millais and Edward Burne-Jones.'],
    sig: 'Interior position from the Historic England description; the interior is not modelled.', sources: ['he_founders', 'vt_life', 'vweb']
  },
  {
    id: 'lantern-tower', name: 'Lantern Tower and dining hall', ref: { feature: 'lanternTower' }, conf: 'verified', category: 'feature',
    func: "Founder's Dining Hall, serving students since 1886, lies in the range between the two courtyards.",
    text: ['The range between the courtyards is crowned by an octagonal turret with radiating arches and buttresses rising to a lantern, known as the Lantern Tower.'],
    sig: 'Turret height from the 2023 national laser survey.', sources: ['he_founders', 'wiki_founders', 'vt_life']
  },
  {
    id: 'dragon-tower', name: 'South-east front (Dragon Tower)', ref: { feature: 'dragonTower' }, conf: 'verified', category: 'feature',
    func: "Central pavilion of the south-east front of Founder's Building.",
    text: ['Four circular turrets rise to radial buttresses, urns and a louvred bell turret over a central vaulted entrance. The south tower is known as the Dragon Tower, after its dragon-like gargoyles.'],
    sig: 'Detail is simplified; heights come from the 2023 national laser survey.', sources: ['he_founders', 'wiki_founders']
  },
  {
    id: 'ewd', name: 'Emily Wilding Davison Building', ref: { building: 'davison' }, conf: 'map', category: 'academic',
    func: 'Library (24/7 for most of the year), Student Services Centre, careers and employability, event and exhibition spaces, café and Students\' Union shop.',
    text: ['Opened in 2017 and formally opened by The Princess Royal, it is named after the suffragette and alumna Emily Wilding Davison. Its roof terrace overlooks Founder\'s Square and Founder\'s Building.',
      "Main entrance: level from the terrace, with two revolving doors and an automatic door beside them. From Founder's Square take the twelve steps, or the ramp folded through them. Rear entrance, opposite the Arts Building: four steps, or a ramp.",
      "Royal Holloway's directions place the Visitors' Centre in Founder's central entrance, opposite this building."],
    sources: ['rh_map26', 'rh_ewd', 'rh_find', 'vt_life', 'acc_ewd'], tour: true
  },
  {
    id: 'founders-square', name: "Founder's Square", ref: { feature: 'foundersSquare' }, conf: 'map', category: 'space',
    func: 'Open courtyard at the heart of the campus with paved areas and benches; used for events.',
    text: ["Bordered by Founder's Building and the Emily Wilding Davison Building. The Windsor Building, with the largest auditorium on campus (400 seats), sits just off the square.", 'Long benches on three sides, tiered stone seats on the fourth. Step-free from the library by the ramp through the wide steps.'],
    sig: 'Seats, tables and steps are placed from the map, an access survey and an aerial photograph. Who sits there is invented.', sources: ['rh_map26', 'vt_life', 'rh_ewd', 'acc_square', 'osm']
  },
  {
    id: 'windsor', name: 'Windsor Building', ref: { building: 'windsor' }, conf: 'map', category: 'academic',
    func: 'Conference centre with a 400-seat auditorium (the largest on campus), foyer, breakout spaces and seminar rooms.',
    text: ["It stands on the north side of Founder's Square."],
    sources: ['rh_map26', 'vt_study']
  },
  {
    id: 'shilling', name: 'Shilling Building', ref: { building: 'shilling' }, conf: 'map', category: 'academic',
    func: 'Home of the Department of Electronic Engineering: 268-seat auditorium, teaching and research labs, fabrication lab, open 24/7.',
    text: ['Opened in 2018 and named after the aeronautical engineer Beatrice Shilling. A rooftop field laboratory has photovoltaic panels and a wind turbine. Three storeys, about 3,950 m².'],
    sig: 'Earlier versions of this model labelled the John Bowyer Building next door as Shilling. The rooftop wind turbine is not modelled.', sources: ['rh_shilling', 'vt_study', 'rh_map26']
  },
  {
    id: 'union', name: "Students' Union", ref: { building: 'union' }, conf: 'map', category: 'social',
    func: "Students' Union: two floors with Tommy's Kitchen/bar and the Advice Centre; Union Plaza outside has food vans, benches and a permanent canopy.",
    text: ['A weekly street-food market runs at the Union. The student-run Insanity Radio broadcasts from the campus on 103.2 FM.'],
    sig: 'Earlier versions of this model placed the Union further north, beside car park 3. ', sources: ['vt_life', 'acc_su', 'rh_map26'], tour: true
  },
  {
    id: 'pool', name: 'Jane Holloway Hall', ref: { building: 'B28' }, conf: 'verified', category: 'historic',
    func: 'Built in 1893 as the college\'s indoor swimming pool. The campus maps now call it Jane Holloway Hall.',
    text: ['A single-storey building with a red-brick base, pebble-dash bands and a hipped tiled roof with a glazed section over the pool. The listing records its original filtration plant.'],
    sig: 'Grade II listed. Its grid reference matched this traced footprint to within 2 m and was used to fix the scale of the whole model.', sources: ['he_pool']
  },
  {
    id: 'gates', name: 'Main entrance gates and Gate Lodge', ref: { place: 'gate' }, conf: 'verified', category: 'historic',
    func: 'The main entrance from Egham Hill (A30), with a bus stop in front of it.',
    text: ['Five stone piers topped with urns, joined by short quadrant walls of balusters, with plain iron gates finished in spear-head tips. The lodge is red brick with stone dressings, a splayed bay window, a tiled roof and two chimney stacks (c. 1880).'],
    sig: 'Grade II listed. The arrangement of piers and the lodge layout are simplified.', sources: ['he_gates', 'acc_bedford']
  },
  {
    id: 'gowar', name: 'Wedderburn Hall', ref: { building: 'B66' }, conf: 'map', category: 'residential',
    func: 'Self-catered hall with en-suite bedrooms and shared kitchen/diners: 353 rooms. Gowar Hall, across the courtyard, has 217.',
    text: ['At the southern end of campus: Gowar is the northern building and Wedderburn the southern. Car Park 9 runs along the back of Gowar, partly at ground level under the building.'],
    sources: ['vt_life', 'rh_map26', 'project'], tour: true
  },
  {
    id: 'academic', name: 'Academic quarter', ref: { place: 'academic' }, conf: 'area', category: 'area',
    func: 'Teaching and research buildings including Bedford (Computer Science, Electronic Engineering, Information Security, Mathematics, Physics), Bourne, McCrea and Moore.',
    text: ['The Moore Building, a botanical laboratory in the 1890s, now houses the School of Business and Management behind a yellow and green façade. Computer Science, in the Bedford Building, was founded in 1968.',
      "The Information Security Group launched its MSc in Information Security in October 1992, the first of its kind in the world."],
    sig: 'Area marker; the individual buildings are named on the map.', sources: ['rh_map26', 'vt_study', 'acc_bedford', 'rh_isg'], tour: true
  },
  {
    id: 'north', name: 'Boilerhouse & George Eliot', ref: { place: 'north' }, conf: 'area', category: 'area',
    func: 'Boilerhouse: lecture theatre, seminar room and café in the former boiler house; George Eliot: self-catered townhouses on the northern side of campus.',
    text: ['The Boilerhouse once generated heat and power for the whole university. Its café has a cobbled courtyard; the old Tank Room is now a seminar room for up to 80 students.'],
    sig: 'Area marker; the individual buildings are named on the map.', sources: ['vt_study', 'vt_life', 'project'], tour: true
  },
  {
    id: 'science', name: 'Wolfson & Shilling area', ref: { place: 'science' }, conf: 'area', category: 'area',
    func: 'Science buildings on the east side of the academic area.', text: ['See the Shilling Building for Electronic Engineering.'],
    sig: 'Area marker.', sources: ['project']
  },
  {
    id: 'hub', name: 'The Hub', ref: { building: 'hub' }, conf: 'map', category: 'social',
    func: 'Dining venue: hot dishes, burgers, vegetarian and vegan meals, Kimiko Japanese Kitchen, and Imagine downstairs for bubble tea and ice cream.',
    text: ['Car park 6A lies behind Tuke hall, next to Tuke and The Hub (AccessAble).'],
    sources: ['vt_life', 'acc_su', 'rh_map26'], tour: true
  },
  {
    id: 'sports', name: 'Sports Centre', ref: { building: 'sports' }, conf: 'map', category: 'social',
    func: 'The Sports Centre has a gym, sports hall, 3G pitch (FA-accredited for 11-a-side) and hockey pitch; the Hockey Club is the largest sports club on campus.',
    text: ['Its car park opens on to Prune Hill, south of the campus. On foot there are two ways down from campus: a step-free but steep path from Runnymede 1, and a shorter path with steps from Gowar. No vehicle road joins them, so "Drive there" goes round by Egham Hill, Bakeham Lane and Prune Hill, and the tour shows it from the air.'],
    sources: ['vt_life', 'rh_map26', 'acc_sports'], tour: true
  },
  {
    id: 'woodland', name: 'Woodland & Meadow', ref: { place: 'woodland' }, conf: 'area', category: 'area',
    func: 'Managed woodland and grassland; the Woodland Walk and the Bee Walk.',
    text: ['The Meadow, just beyond Jane Holloway Hall, is semi-natural grassland on the Bee Walk past a beehive. The campus woodlands are managed for wildlife under the Living Campus initiative.', 'Foxes, deer and badgers live on and near the campus; the nature boards name goldcrest, tawny owl, kingfisher, heron, minnow and stickleback. Dogs may be walked on a lead.'],
    sig: 'Area placed by the original project. The animals and walkers you see are simulated.', sources: ['vt_life', 'project', 'rh_animals', 'rh_ponds', 'rh_trail'], tour: true
  },
  {
    id: 'tennis', name: 'Tennis courts', ref: { place: 'tennis' }, conf: 'map', category: 'sport',
    func: 'Four hard tennis courts in a fenced enclosure, two of them also marked for netball.', text: ['Number, places and markings follow the map and an aerial photograph. The 2018 campus plan lists car park P12 as "Tennis Courts".'],
    sig: 'The players and their games are invented.', sources: ['osm']
  },
  {
    id: 'colossus', name: 'Colossus, the bear', ref: { xz: [-8.3, -1.1] }, conf: 'verified', category: 'feature',
    func: 'The university mascot as a polar bear, about 2.4 m (eight feet) high, carved from the trunk of a lime tree. It stands beside the woodland path from Founder\'s towards The Hub.',
    text: ['The first Colossus was a stuffed grizzly bear that students bought in 1956. The carving has stood here since January 2018; the university says the wood came from trees on the site of the Davison Building.'],
    sig: 'Modelled from two photographs, not a scan. The direction it faces is read off them.', sources: ['rh_colossus', 'green', 'osm_col']
  },
  {
    id: 'underpass', name: 'Footpath under the campus road', ref: { xz: [149.2, 79.6] }, conf: 'map', category: 'feature',
    func: 'The path from the Medicine building passes below the campus road here and joins the woodland paths on the other side. It is for people on foot.',
    text: ['The road above is mapped as a bridge, and the ground survey shows the path about 4 m below it.'],
    sig: 'The headroom follows from those heights. The width, walls, lights and drain are assumed: no photograph was found.', sources: ['osm']
  },
  {
    id: 'bus8', name: 'Bus 8 stops, Egham Hill', ref: { xz: [-214.9, -138.1] }, conf: 'verified', category: 'area',
    func: 'First Bus route 8 runs along Egham Hill between Slough, Windsor, Egham, Staines and Heathrow Terminal 5. It does not enter the campus.',
    text: ['Stops "Royal Holloway College" on both sides of the A30. Routes 441, 442 and 500 also call here. This is a First Berkshire service, not a London bus.'],
    sig: 'The buses in this scene run more often than the real ones, and their times are invented. Check First Bus before you travel.', sources: ['first8', 'bt8']
  },
  {
    id: 'eastfield', name: 'Eastfield, American football field', ref: { xz: [73.1, 166.8] }, conf: 'map', category: 'sport',
    func: 'The university lists one American football field. This is the grass pitch west of Gowar, where an aerial photograph shows American football goals at both ends.',
    text: ['The goals stand 120 yards apart, the standard length. The lines, numbers and hash marks are the standard ones; none could be read on the photograph.'],
    sig: 'The teams, their colours and the game are invented.', sources: ['osm']
  },
  {
    id: 'cp9', name: 'Car Park 9 (Gowar)', ref: { xz: [211, 136.9] }, conf: 'map', category: 'area',
    func: 'Open-air surface car park for permit holders, along the back of Gowar Hall. Four Blue Badge bays at the western end.',
    text: ['The bays are at ground level, most of them under the overhang of the building and open to the road. It is not an underground car park, and not Car Park 17, which is at the Sports Centre.'],
    sig: 'No published source gives the number of ordinary bays, so the white bay lines are illustrative.', sources: ['rh_parking', 'acc_gowar', 'osm']
  },
  {
    id: 'cp17', name: 'Car Park 17 (Sports Centre)', ref: { xz: [349, 215] }, conf: 'map', category: 'area',
    func: 'Surface car park of the Sports Centre, reached from Prune Hill.', text: ['By road it is about 2 km from Car Park 9, although the two are only 190 m apart.'],
    sources: ['rh_parking', 'acc_sports']
  },
  {
    id: 'nobles', name: 'Nobles Field football pitches', ref: { xz: [436.5, 108.2] }, conf: 'map', category: 'sport',
    func: 'Grass pitches beside the Sports Centre.', text: ['The western pitch is traced from the markings that show on an aerial photograph: about 101 by 67 m. The width of the eastern pitch is assumed to be the same.'],
    sig: 'The match, the players and their colours are invented for this scene.', sources: ['rh_parking', 'rh_map26']
  }
];
export const CONF_LABEL = { verified: 'Verified', probable: 'Probable', project: 'From the original project', candidate: 'Unconfirmed', area: 'Approximate area', map: 'Named on the campus map' };
