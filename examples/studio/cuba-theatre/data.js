// Every statement the page shows, with its evidence kind and sources.
// kind: confirmed | reported | assessment | disputed | unknown
export const ASOF = '27 December 2026';
export const SOURCES = {
  reuters: ['Reuters via Navy Times, 26 Dec', 'https://www.navytimes.com/news/your-navy/2026/12/26/us-navy-ship-spotted-off-cuba-as-fears-of-military-strike-mount/'],
  ajknow: ['Al Jazeera, what we know so far, 26 Dec', 'https://www.aljazeera.com/news/2026/12/26/us-warship-seen-near-cuba-after-trumps-latest-threat-what-we-know-so-far'],
  hill: ['The Hill, 26 Dec', 'https://thehill.com/policy/defense/6302499-us-navy-warship-spotted-cuba/'],
  aviationist: ['The Aviationist, 26 Dec', 'https://theaviationist.com/2026/12/26/u-s-military-assets-surge-closer-to-cuba-amid-rising-tensions/'],
  clash: ['Clash Report, AIS and imagery analysis', 'https://clashreport.com/defense/articles/analysts-spot-4-black-hawks-from-maduro-raid-unit-on-u-s-sea-base-off-cuba-kjg3ut7o5m'],
  army: ['Army Recognition, helicopters on deck', 'https://www.armyrecognition.com/news/navy-news/2026/u-s-navys-expeditionary-sea-base-spotted-off-cuba-with-suspected-u-s-army-special-ops-black-hawks'],
  afp: ['AFP flight data analysis via Manila Times, 27 Dec', 'https://www.manilatimes.net/2026/12/27/world/wave-of-us-military-aircraft-positioning-near-cuba/2497817'],
  drills: ['Reuters via US News, 22 Dec', 'https://www.usnews.com/news/world/articles/2026-12-22/us-military-holds-drills-near-guantanamo-bay-in-cuba-as-tension-rises'],
  abc: ['ABC News, Marines to Guantánamo', 'https://abcnews.com/Politics/marines-guantanamo-bay-training-exercises/story?id=139103652'],
  tracker: ['ATFKW on the USNI fleet tracker, 22 Dec', 'https://www.atfkw.com/p/drills-off-cuba-but-no-landing-force'],
  nbc: ['NBC interview via Korea Times, 25 Dec', 'https://www.koreatimes.co.kr/world/20261225/trump-says-weighing-whether-cuba-military-action-necessary-nbc'],
  china: ['France 24, 25 Dec', 'https://www.france24.com/en/americas/20261225-china-urges-us-to-cease-threats-of-force-against-cuba-as-trump-weighs-military-action'],
  russia: ['Russian foreign ministry remarks via NewsBreak', 'https://www.newsbreak.com/san-diego-red-356444503/5091647606618-russia-joins-china-in-urging-u-s-to-end-threats-against-cuba'],
  tanker: ['Kyiv Post, Russian tanker waiver', 'https://www.kyivpost.com/post/72826'],
  csis: ['CSIS satellite imagery analysis', 'https://www.csis.org/analysis/new-activity-possible-chinese-intelligence-facilities-cuba'],
  decree: ['Cuba, Decree-Law No. 1 of 1977 (UN)', 'https://www.un.org/depts/los/LEGISLATIONANDTREATIES/PDFFILES/CUB_1977_Decree1.pdf'],
  fuel: ['Al Jazeera, fuel seizure, 27 Dec', 'https://www.aljazeera.com/news/2026/12/27/dominican-republic-seizes-cuba-bound-fuel-shipment'],
  senate: ['Verity, Senate vote, April', 'https://www.verity.news/story/2026/senate-blocks-cuba-war-powers-resolution-'],
  diaz: ['Yahoo News, Díaz-Canel remarks', 'https://www.yahoo.com/news/us/articles/cuba-rules-surrender-us-warship-051828844.html'],
  trinidad: ['AOL, Trinidad and Tobago withdraws diplomats', 'https://aol.com/articles/us-warship-spotted-off-cuba-052021000.html'],
  scenarios: ['Al Jazeera, possible scenarios, 26 Dec', 'https://www.aljazeera.com/news/2026/12/26/as-the-us-threatens-cuba-what-are-the-possible-scenarios'],
  migflug: ['MiGFlug, Cuban air force overview', 'https://migflug.com/air-forces/cuban-revolutionary-air-and-air-defense-force/'],
  geo: ['Measured here from the GSHHG coastline', ''],
};
export const KIND = { confirmed: 'Confirmed', reported: 'Reported', assessment: 'Assessment', disputed: 'Disputed', unknown: 'Unknown' };
const c = (kind, text, ...src) => ({ kind, text, src });

// Camera: lon, lat of the point looked at; d = distance km; tilt = degrees above horizontal; head = degrees from north
export const VIEWS = {
  theatre: { name: 'Theatre', lon: -79.6, lat: 23.25, d: 1950, tilt: 40, head: -6 },
  straits: { name: 'Florida Straits', lon: -81.75, lat: 23.95, d: 520, tilt: 33, head: 8 },
  incident: { name: 'Incident', lon: -76.70, lat: 21.42, d: 78, tilt: 31, head: 204 },
  vessel: { name: 'Vessel', ship: true, d: .54, tilt: 13.5, head: 176 },
  guantanamo: { name: 'Guantánamo', lon: -75.2, lat: 20.06, d: 125, tilt: 26, head: -14 },
  global: { name: 'Global', lon: -74, lat: 70, d: 25500, tilt: 89, head: 0 },
};

export const OPENING = { title: 'A US sea base, reported 12 km from Cuba', claims: [
  c('reported', 'USS Hershel “Woody” Williams was filmed off Cuba’s north-east coast on 24 December. Reuters verified the footage.', 'reuters'),
  c('assessment', 'With the drills and tanker flights, it fits a pressure campaign that keeps limited strikes available. Reporting does not show an invasion force.', 'afp', 'tracker', 'scenarios'),
  c('unknown', 'Its mission and present position are not public.', 'hill'),
] };
export const BEATS = [
  { id: 'reported', title: 'What reportedly happened', view: 'incident', on: ['limit', 'incident', 'track', 'names'], claims: [
    c('reported', 'Cruise passengers filmed USS Hershel “Woody” Williams off eastern Cuba on 24 December. Reuters put it 12 km from Playa Covarrubias.', 'reuters', 'ajknow'),
    c('reported', 'The 239 m sea base is said to have left Mayport, Florida, on 21 December. It carried at least four helicopters.', 'army', 'afp'),
  ] },
  { id: 'confirmed', title: 'What is independently confirmed', view: 'vessel', on: ['limit', 'incident', 'names'], claims: [
    c('confirmed', 'Identity. Reuters matched the stern and deck to archive images.', 'reuters'),
    c('confirmed', 'Encounter. Ship-tracking data show it passing the cruise ship MS Volendam, where the video was shot.', 'reuters', 'ajknow'),
    c('confirmed', 'US drills. Southern Command says it is training in the Caribbean, including near Guantánamo Bay. It does not confirm ship locations.', 'drills', 'hill'),
  ] },
  { id: 'unknown', title: 'What remains unknown', view: { lon: -76.86, lat: 21.60, d: 150, tilt: 58, head: 0 }, on: ['limit', 'incident', 'track', 'names'], claims: [
    c('disputed', 'Distance. Reuters says 12 km from the beach. Analysts using AIS say about 13 nautical miles (24 km) off the coast. AFP versions say 32 or 37 km.', 'reuters', 'aviationist', 'clash', 'afp'),
    c('unknown', 'Exact coordinates were not published, so the ship’s place on the 12 km arc is illustrative.', 'reuters'),
    c('unknown', 'The mission, the helicopters’ unit and the ship’s position after 24 December.', 'hill', 'army'),
  ] },
  { id: 'position', title: 'Why the position matters', view: { lon: -76.62, lat: 21.47, d: 62, tilt: 16, head: 262 }, on: ['limit', 'incident', 'track', 'names'], claims: [
    c('confirmed', 'Cuba claims a 12 nautical mile (22.2 km) territorial sea. Any point 12 km from that beach is inside it. A ship 13 nautical miles out may not be.', 'decree', 'geo'),
    c('assessment', 'The two reported distances fall on opposite sides of a legal line. Inside it, a warship may pass only without stopping or threatening the coast.', 'ajknow', 'geo'),
    c('unknown', 'No report found says whether this was a direct transit, or that Havana protested about the ship.', 'ajknow'),
  ] },
  { id: 'washington', title: 'What Washington may be signalling', view: { lon: -80.9, lat: 25.6, d: 1150, tilt: 38, head: 4 }, on: ['us', 'incident', 'limit', 'names'], claims: [
    c('confirmed', 'On 24 December Trump told NBC he would decide on military action over the “next couple of weeks”.', 'nbc'),
    c('reported', 'At least 22 tanker aircraft moved to Florida in a day. The Pentagon calls the movements routine readiness.', 'afp'),
    c('assessment', 'Announced drills and openly trackable aircraft fit pressure on Havana. They also leave limited strikes available.', 'afp', 'scenarios'),
    c('reported', 'Counter-evidence: the 21 December fleet tracker listed no carrier or amphibious group in the Caribbean.', 'tracker'),
  ] },
  { id: 'cuba', title: 'What Cuba’s position means', view: { lon: -79.9, lat: 22.7, d: 1500, tilt: 47, head: 0 }, on: ['passages', 'distance', 'limit', 'names', 'us'], claims: [
    c('confirmed', 'Cuba lies 144 km from the Florida Keys and flanks three sea routes: the Straits of Florida, the Yucatán Channel and the Windward Passage.', 'geo'),
    c('confirmed', 'The United States already holds a base on the island. About 3,000 US personnel are stationed at Guantánamo Bay.', 'drills'),
    c('assessment', 'Proximity cuts both ways. US forces need little transit time, and any conflict would sit beside Florida and its shipping.', 'geo'),
  ] },
  { id: 'powers', title: 'Russia and China', view: 'global', on: ['powers', 'names'], claims: [
    c('confirmed', 'Beijing urged Washington to drop threats of force. Moscow called Cuba a key partner and the blockade unlawful.', 'china', 'russia'),
    c('reported', 'A Russian tanker delivered about 730,000 barrels of crude to Matanzas in late March, under a US waiver.', 'tanker'),
    c('disputed', 'CSIS links four Cuban listening sites to possible Chinese use. China denies it and CSIS says public proof is not conclusive.', 'csis'),
    c('assessment', 'Support is political so far. No report found shows either power committing forces.', 'china', 'russia'),
  ] },
  { id: 'risks', title: 'Principal escalation risks', view: { lon: -77.3, lat: 21.6, d: 820, tilt: 36, head: -10 }, on: ['risks', 'limit', 'incident', 'us', 'names'], claims: [
    c('assessment', 'At sea: a close pass inside 12 nautical miles is misread, or answered.', 'geo', 'diaz'),
    c('assessment', 'At Guantánamo: amphibious drills beside a Cuban force on raised alert.', 'drills', 'diaz'),
    c('assessment', 'On fuel: another seizure, like the 27 December one in the Dominican Republic, provokes a response.', 'fuel'),
    c('assessment', 'In politics: a self-set timetable turns pressure into a limited strike, and Díaz-Canel has rejected surrender.', 'nbc', 'diaz', 'scenarios'),
  ] },
  { id: 'watch', title: 'What to monitor', view: { lon: -78.6, lat: 22.6, d: 1350, tilt: 42, head: -4 }, on: ['watch', 'incident', 'us', 'limit', 'names'], claims: [
    c('assessment', 'The ship’s next fix. Arrival at Guantánamo supports the training account. Loitering off the north coast weakens it.', 'drills', 'aviationist'),
    c('assessment', 'A carrier or amphibious group entering the Caribbean. This would mark a step beyond the present force.', 'tracker'),
    c('assessment', 'Tankers in Florida: more arrivals, or fighters joining them.', 'afp'),
    c('assessment', 'Diplomacy: Rubio’s contacts with Havana, further embassy withdrawals after Trinidad and Tobago’s, and a new war powers vote. The last failed 51–47 in April.', 'nbc', 'trinidad', 'senate'),
  ] },
];

// layer: us | cuba | sigint | passages | place | incident | risks | watch | powers
const m = (id, layer, name, lon, lat, p, sub, kind, text, ...src) => ({ id, layer, name, lon, lat, p, sub, claim: text && c(kind, text, ...src) });
export const MARKERS = [
  m('ship', 'incident', 'USS Hershel “Woody” Williams', 0, 0, 100, '24 Dec, position illustrative', 'reported', 'Expeditionary sea base ESB-4, 239 m long. Reuters verified the video and the 12 km distance. The bearing from the beach was not published, so this model could belong anywhere on the amber arc. Its heading and wake follow reports that it was sailing south-east.', 'reuters', 'clash'),
  m('beach', 'incident', 'Playa Covarrubias', -76.700, 21.3596, 96, 'Reference point', 'confirmed', 'Resort beach in Las Tunas province, the reference point for the 12 km figure. Located here on 10 m satellite imagery, because published map pins disagree by up to 9 km.', 'reuters', 'geo'),
  m('paredon', 'track', 'Cayo Paredón Grande', -78.165, 22.483, 60, 'AIS signal appears', 'reported', 'Open-source analysts say the ship switched on its AIS signal about 6 nautical miles off this cay, then sailed south-east parallel to the coast.', 'clash', 'aviationist'),
  m('gtmo', 'us', 'Naval Station Guantánamo Bay', -75.16, 19.915, 92, 'United States', 'confirmed', 'US base on Cuban soil with about 3,000 military personnel. ABC News reports several hundred more troops, mostly Marines, arriving for exercises. Southern Command lists interdiction, personnel recovery and casualty evacuation drills.', 'drills', 'abc'),
  m('mayport', 'us', 'Naval Station Mayport', -81.42, 30.39, 70, 'United States', 'reported', 'The ship reportedly left here on 21 December with no declared destination.', 'army'),
  m('macdill', 'us', 'MacDill Air Force Base', -82.52, 27.85, 72, 'United States', 'reported', 'One of two Florida airfields where at least 22 KC-135 and KC-46 tanker aircraft landed, according to AFP flight data analysis.', 'afp'),
  m('cecil', 'us', 'Cecil Airport', -81.88, 30.22, 55, 'United States', 'reported', 'Second Florida airfield receiving refuelling aircraft, according to AFP flight data analysis.', 'afp'),
  m('southcom', 'us', 'US Southern Command', -80.35, 25.81, 68, 'Headquarters, Doral', 'confirmed', 'Runs US operations in the Caribbean. It confirms the exercises and declines to confirm the location of its assets.', 'drills', 'hill'),
  m('keywest', 'us', 'Naval Air Station Key West', -81.69, 24.57, 66, 'United States', 'reported', 'Nearest US air station to Cuba. AFP tracked three US search-and-rescue aircraft flying to the Florida Keys. The reports do not name the airfield.', 'afp'),
  m('sab', 'cuba', 'San Antonio de los Baños air base', -82.51, 22.87, 50, 'Cuba', 'reported', 'Main fighter base of the Cuban air force in open sources. How many of its aircraft can fly is disputed.', 'migflug'),
  m('matanzas', 'cuba', 'Matanzas oil terminal', -81.54, 23.07, 58, 'Cuba', 'reported', 'Received about 730,000 barrels from the Russian tanker Anatoly Kolodkin in late March, under a US waiver.', 'tanker'),
  m('santiago', 'cuba', 'Santiago de Cuba', -75.82, 20.02, 52, 'Cuba', null),
  m('bejucal', 'sigint', 'Bejucal', -82.40, 22.93, 45, 'Suspected listening site', 'disputed', 'Largest of four sites CSIS associates with possible Chinese signals intelligence. China denies involvement. CSIS says public evidence is not conclusive. Location approximate.', 'csis'),
  m('wajay', 'sigint', 'Wajay and Calabazar', -82.40, 23.01, 38, 'Suspected listening sites', 'disputed', 'Two smaller sites near Havana that CSIS reports have grown over time. Chinese use is suspected and denied. Location approximate.', 'csis'),
  m('salao', 'sigint', 'El Salao', -75.77, 19.99, 48, 'Suspected listening site', 'disputed', 'Antenna array east of Santiago, about 64 km west of Guantánamo Bay. CSIS later reported that construction appeared to have stopped. Location approximate.', 'csis'),
  m('pfl', 'passages', 'Straits of Florida', -80.85, 24.05, 82, '144 km at the narrowest', 'confirmed', 'Main route between the Gulf and the Atlantic. The narrowest gap between Cuba and the Florida Keys measures 144 km.', 'geo'),
  m('pyu', 'passages', 'Yucatán Channel', -85.95, 21.62, 80, '199 km', 'confirmed', 'Western gate between the Caribbean and the Gulf, 199 km from Cuba to Mexico.', 'geo'),
  m('pwi', 'passages', 'Windward Passage', -73.8, 20.0, 80, '85 km', 'confirmed', 'Eastern gate between Cuba and Haiti, 85 km wide. Guantánamo Bay lies just to its west.', 'geo'),
  m('pob', 'passages', 'Old Bahama Channel', -77.55, 22.45, 74, 'Route past the incident area', 'assessment', 'Deep channel between Cuba’s north coast and the Great Bahama Bank. Ships using it pass close to Cuba, which is one ordinary reason for a vessel to be near this coast.', 'geo'),
  m('r1', 'risks', 'Close encounter at sea', -76.45, 21.75, 90, 'Risk assessment', 'assessment', 'A warship inside the claimed territorial sea, a Cuban force on raised alert and no public account of the mission.', 'reuters', 'diaz'),
  m('r2', 'risks', 'Drills beside the fence line', -75.05, 20.05, 89, 'Risk assessment', 'assessment', 'Amphibious training next to Cuban positions could be mistaken for preparation.', 'drills', 'diaz'),
  m('r3', 'risks', 'Fuel interdiction', -73.4, 20.75, 86, 'Risk assessment', 'assessment', 'On 27 December the Dominican Republic, with US help, seized diesel bound for Cuba. Further seizures raise the pressure. Marker placed on the approach route, not at the port.', 'fuel'),
  m('r4', 'risks', 'Strike and response', -80.7, 23.35, 84, 'Risk assessment', 'assessment', 'Analysts see targeted operations as likelier than invasion. Cuba’s president has promised no surrender.', 'scenarios', 'diaz'),
  m('w1', 'watch', 'Ship’s next fix', -75.2, 21.15, 90, 'Watch', 'assessment', 'Movement round the eastern cape towards Guantánamo would support the training account.', 'drills', 'aviationist'),
  m('w2', 'watch', 'Carrier or amphibious group', -73.2, 22.6, 85, 'Watch', 'assessment', 'None was listed in the Caribbean on the 21 December tracker. An arrival would change the assessment.', 'tracker'),
  m('w3', 'watch', 'Tankers in Florida', -82.2, 28.35, 84, 'Watch', 'assessment', 'Refuelling aircraft extend other aircraft. Fighters joining them would matter more than tankers alone.', 'afp'),
  m('w4', 'watch', 'Talks with Havana', -82.366, 23.137, 88, 'Watch', 'assessment', 'Trump says Rubio is in contact with Havana. Neither side has described the talks.', 'nbc'),
  m('washington', 'powers', 'Washington', -77.04, 38.9, 95, '1,819 km', 'confirmed', 'Fuel blockade, sanctions, military pressure and undisclosed contacts with Havana, all at once.', 'nbc', 'fuel'),
  m('moscow', 'powers', 'Moscow', 37.62, 55.75, 95, '9,603 km', 'confirmed', 'Calls the blockade unlawful and Cuba a key partner. Sent crude in March. No military commitment found in reporting.', 'russia', 'tanker'),
  m('beijing', 'powers', 'Beijing', 116.4, 39.9, 95, '12,761 km', 'confirmed', 'Urges an end to threats of force and backs Cuban sovereignty. No military or major economic commitment found in reporting.', 'china'),
];
export const PLACES = [ // name, lon, lat, class, priority, max distance km
  ['CUBA', -78.95, 21.95, 'land', 78, 1e9, 300], ['Florida', -81.55, 28.0, 'land', 60, 4200, 300], ['The Bahamas', -76.6, 24.9, 'land', 44, 3000, 300], ['Jamaica', -77.3, 18.12, 'land', 30, 2600, 300], ['Haiti', -72.6, 19.1, 'land', 30, 2600, 300], ['Mexico', -88.2, 20.4, 'land', 28, 2600, 300],
  ['Atlantic Ocean', -74.2, 27.6, 'sea', 34, 4200, 500], ['Gulf of Mexico', -86.4, 25.6, 'sea', 34, 4200, 500], ['Caribbean Sea', -79.4, 18.9, 'sea', 34, 4200, 500], ['Great Bahama Bank', -78.35, 23.35, 'sea', 22, 1500, 120], ['Cayman Trench', -80.4, 19.2, 'sea', 18, 1500, 120],
  ['Havana', -82.366, 23.137, 'city', 76, 2600, 0], ['Miami', -80.2, 25.77, 'city', 56, 2200, 0], ['Key West', -81.79, 24.555, 'city', 50, 1200, 0], ['Camagüey', -77.92, 21.38, 'city', 30, 900, 0], ['Holguín', -76.26, 20.89, 'city', 34, 900, 0], ['Puerto Padre', -76.602, 21.195, 'city', 40, 260, 0], ['Las Tunas', -76.95, 20.96, 'city', 32, 320, 0], ['Guantánamo', -75.21, 20.14, 'city', 40, 420, 0], ['Matanzas', -81.58, 23.04, 'city', 26, 500, 0], ['Santa Clara', -79.97, 22.41, 'city', 20, 800, 0], ['Bahía de Malagueta', -76.80, 21.315, 'sea', 14, 90, 0],
];
export const LAYERS = [
  ['incident', 'Naval incident', 'amber'], ['track', 'AIS-based track', 'white'], ['limit', 'Territorial sea, 12 nm', 'cyan'], ['us', 'US facilities', 'ice'], ['cuba', 'Cuban infrastructure', 'sand'], ['sigint', 'Suspected listening sites', 'coral'],
  ['passages', 'Sea passages', 'cyan'], ['distance', 'Distances', 'white'], ['powers', 'External powers', 'coral'], ['risks', 'Escalation risks', 'red'], ['watch', 'Watch points', 'ice'], ['names', 'Place names', 'white'], ['grid', 'Graticule, 1°', 'cyan'],
];
