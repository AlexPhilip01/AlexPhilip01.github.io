// What is in each building, from published lists. Keys are the building ids of campus.json. Nothing here is guessed: a building without an entry says so in its panel.
// D: departments, from the university's open day map of June 2026. F: services and food, from the 2024-25 campus map and the official virtual tour. A: access, from AccessAble's surveys and the university.
// The access notes are short summaries; the full guide is linked. "Step-free" is only used where the source says it, and steepness is mentioned where the source gives it.
export const FACT_SRC = {
  D: { label: 'Royal Holloway open day map, June 2026', url: 'https://www.royalholloway.ac.uk/media/meball5n/june-open-day-2026-map.pdf' },
  F: { label: 'Royal Holloway campus map 2024-25', url: 'https://weddings.royalholloway.ac.uk/media/vuvinfk3/campus-map-pad-2024-2025.pdf' }
};
const AA = 'https://www.accessable.co.uk/';
export const FACTS = {
  B25: { D: ['Music', 'Politics and International Relations'], F: ['Picture Gallery and Chapel', "Founder's Dining Hall", 'Reading room', "Founder's Lecture Theatre", "GP surgery: Founder's East, first floor", "Wellbeing, disability, financial and international advice: Founder's East", "Multifaith Chaplaincy: Founder's East, room 158", "Academic skills centre (CeDAS): Founder's West, room 139", "Doctoral School: South Tower"], A: { text: ['The Chapel is reached by a steep ramp.', 'This model holds no access survey of the rest of the building.'], url: AA + 'royal-holloway-university-of-london/access-guides/founder-s-building-chapel' } },
  davison: { D: ['Economics'], F: ['Library', 'Student Services Centre: ground floor', 'Careers and Enterprise Hub: ground floor', 'Volunteering Hub: ground floor', "Café and Students' Union shop"], A: { text: ['The main entrance is step-free and level, with automatic doors.', "From Founder's Square there are steps or a steep ramp.", 'Lifts serve the lower ground, ground, first and second floors; one mezzanine is reached by stairs only.', 'Accessible toilets on those four floors.'], url: AA + 'royal-holloway-university-of-london/access-guides/emily-wilding-davison-building' } },
  windsor: { D: ['Classics', 'Criminology', 'Economics', 'English and Creative Writing', 'Languages, Literatures and Culture', 'Law', 'Philosophy', 'Politics and International Relations', 'Social Science'], F: ['Windsor Auditorium', 'Seminar rooms'], A: { text: ['Main entrance: two steps, with a ramp beside them.', 'The reception area is step-free.'], url: AA + 'venues/windsor-building' } },
  shilling: { D: ['Computer Science', 'Electronic Engineering', 'History', 'Mathematics', 'Media Arts', 'Psychology'], F: ['Shilling Auditorium'], A: { text: ['The main entrance is step-free, with automatic doors.', 'Lifts reach every floor; corridor doors are opened by hand.'], url: AA + 'royal-holloway-university-of-london/access-guides/shilling-building' } },
  bedford: { D: ['Computer Science'], F: ['Office of the School of Engineering, Physical and Mathematical Sciences: room 1-29'], A: { text: [], url: AA + 'royal-holloway-university-of-london/access-guides/bedford-building' } },
  bourne: { D: ['Biological Sciences'], F: ['Two lecture theatres'] },
  mccrea: { D: ['Business School'], F: ['Office of the School of Law and Social Sciences: room 1-01'], A: { text: ['The left and right wing entrances are step-free; the lower ground floor entrance is ramped.', 'Lifts reach every floor.'], url: AA + 'venues/mccrea-building' } },
  moore: { D: ['Business School, including Accounting and Finance'], F: ['School office: room 0-11'], A: { text: ['Front entrance: two steps, with a ramp beside them. The side entrance has steps.', 'Lifts reach every floor.'], url: AA + 'venues/moore-building' } },
  'moore-annexe': { D: ['Business School'], F: ['Lecture theatre'], A: { text: ['The rear entrance is step-free.', 'Rooms MX34 and MX35 are up six steps.'], url: AA + 'venues/moore-annex' } },
  theatre: { D: ['Drama and Theatre'], F: ['Office of the School of Performing and Digital Arts: Katharine Worth Building, room 0-01'] },
  queens: { D: ['Earth Sciences', 'Geography', 'Sociology'], F: ['Lecture theatre'] },
  boilerhouse: { D: ['English and Creative Writing', 'History'], F: ['Auditorium', 'Café'] }, 'boilerhouse-2': { F: ['Boilerhouse Café'] },
  international: { D: ['English and Creative Writing', 'History', 'Languages, Literatures and Culture'], F: ['Office of the School of Humanities: room 1-49'] },
  horton: { D: ['Languages, Literatures and Culture', 'Philosophy', 'Physics'], F: ['Two lecture theatres'], A: { text: ['Main entrance: steps, with a ramp that avoids them.', 'Lifts reach every floor.'], url: AA + 'royal-holloway-university-of-london/access-guides/horton-building' } },
  arts: { D: ['Media Arts', 'Music'], F: ['Three lecture theatres'] }, futures: { D: ['Media Arts'] }, williams: { D: ['Media Arts'] },
  tolansky: { D: ['Physics'], A: { text: ['The front entrance is ramped; the main rear entrance is step-free.'], url: AA + 'venues/tolansky-laboratory' } },
  wolfson: { D: ['Psychology'], F: ['Office of the School of Life Sciences and the Environment: room 1-18'], A: { text: ['The front and rear entrances are step-free.', 'A lift serves most of the building.'], url: AA + 'royal-holloway-university-of-london/access-guides/wolfson-laboratory' } },
  'computer-centre': { F: ['PC laboratory'] }, chestnuts: { F: ['Lecture room 0-08'] }, 'munro-fox': { F: ['Lecture room'] },
  union: { F: ["Tommy's Kitchen and bar", 'Advice Centre', 'Food vans on Union Plaza'], A: { text: [], url: AA + 'royal-holloway-university-of-london/access-guides/students-union' } },
  hub: { F: ['Dining hall', 'Kimiko Japanese Kitchen', 'Imagine, for bubble tea and ice cream'] }, packhorse: { F: ['Pub'] },
  sports: { F: ['Sports hall', '3G and hockey pitches'], A: { text: ['The university calls the centre step-free. It has its own entrance from Prune Hill.', 'On foot from campus there is a path without steps, but it is steep; the shorter path from Gowar has steps.'], url: 'https://intranet.royalholloway.ac.uk/students/campus-life/sport/accessibility.aspx' } }, gym: { F: ['Fitness suite'] },
  B64: { A: { text: ['Car Park 9 behind the building has four Blue Badge bays.'], url: AA + 'royal-holloway-university-of-london/access-guides/gowar' } }
};
