// OR Ready hospital list: New Jersey and New York hospitals where surgery is done.
// Sources: Medicare's hospital list (CMS Care Compare) for New Jersey and the NY State
// Department of Health facility list (health.data.ny.gov), checked December 2026,
// plus VA medical centers. Rehab, psychiatric and long-term-care hospitals are left out.
// Each row: [id, name, area, health system, other names people use]

const ROWS = [
  // ---------- New Jersey: Hudson County ----------
  ['nj-hoboken-university-hospital', 'Hoboken University Hospital', 'Hoboken, NJ', 'Hudson Regional Health', 'HUMC, Hoboken University Medical Center, CarePoint Hoboken'],
  ['nj-bayonne-university-hospital', 'Bayonne University Hospital', 'Bayonne, NJ', 'Hudson Regional Health', 'Bayonne Medical Center, BMC, CarePoint Bayonne'],
  ['nj-secaucus-university-hospital', 'Secaucus University Hospital', 'Secaucus, NJ', 'Hudson Regional Health', 'Hudson Regional Hospital, Meadowlands Hospital'],
  ['nj-jersey-city-medical-center', 'Jersey City Medical Center', 'Jersey City, NJ', 'RWJBarnabas Health', 'JCMC'],
  ['nj-palisades-medical-center', 'Palisades Medical Center', 'North Bergen, NJ', 'Hackensack Meridian Health', 'Hackensack Meridian Palisades'],
  // ---------- Bergen ----------
  ['nj-hackensack-umc', 'Hackensack University Medical Center', 'Hackensack, NJ', 'Hackensack Meridian Health', 'HUMC, Joseph M. Sanzari Children’s Hospital'],
  ['nj-holy-name', 'Holy Name Medical Center', 'Teaneck, NJ', 'Holy Name', ''],
  ['nj-englewood', 'Englewood Hospital', 'Englewood, NJ', 'Englewood Health', 'Englewood Hospital and Medical Center'],
  ['nj-valley', 'The Valley Hospital', 'Paramus, NJ', 'Valley Health System', 'Valley Hospital, Ridgewood'],
  ['nj-pascack-valley', 'Pascack Valley Medical Center', 'Westwood, NJ', 'Hackensack Meridian Health', ''],
  ['nj-bergen-new-bridge', 'Bergen New Bridge Medical Center', 'Paramus, NJ', '', 'Bergen Regional'],
  // ---------- Essex ----------
  ['nj-university-hospital-newark', 'University Hospital', 'Newark, NJ', '', 'University Hospital Newark, UH, Rutgers'],
  ['nj-newark-beth-israel', 'Newark Beth Israel Medical Center', 'Newark, NJ', 'RWJBarnabas Health', 'NBI, Beth Israel Newark, Children’s Hospital of New Jersey'],
  ['nj-saint-michaels', 'Saint Michael’s Medical Center', 'Newark, NJ', 'Prime Healthcare', 'St. Michael’s'],
  ['nj-cooperman-barnabas', 'Cooperman Barnabas Medical Center', 'Livingston, NJ', 'RWJBarnabas Health', 'Saint Barnabas Medical Center, CBMC, SBMC'],
  ['nj-clara-maass', 'Clara Maass Medical Center', 'Belleville, NJ', 'RWJBarnabas Health', ''],
  ['nj-mountainside', 'Mountainside Medical Center', 'Montclair, NJ', 'Hackensack Meridian Health', 'HMH Mountainside'],
  ['nj-carewell', 'CareWell Health Medical Center', 'East Orange, NJ', '', 'East Orange General Hospital'],
  ['nj-va-east-orange', 'VA New Jersey Health Care System – East Orange', 'East Orange, NJ', 'Veterans Affairs', 'VA, East Orange VA'],
  // ---------- Union ----------
  ['nj-overlook', 'Overlook Medical Center', 'Summit, NJ', 'Atlantic Health', ''],
  ['nj-trinitas', 'Trinitas Regional Medical Center', 'Elizabeth, NJ', 'RWJBarnabas Health', ''],
  ['nj-rwj-rahway', 'RWJ University Hospital Rahway', 'Rahway, NJ', 'RWJBarnabas Health', 'Robert Wood Johnson Rahway'],
  // ---------- Middlesex, Somerset, Hunterdon, Mercer ----------
  ['nj-rwj-new-brunswick', 'Robert Wood Johnson University Hospital', 'New Brunswick, NJ', 'RWJBarnabas Health', 'RWJ, RWJUH, Bristol-Myers Squibb Children’s Hospital'],
  ['nj-saint-peters', 'Saint Peter’s University Hospital', 'New Brunswick, NJ', 'Saint Peter’s Healthcare System', 'St. Peter’s'],
  ['nj-jfk', 'JFK University Medical Center', 'Edison, NJ', 'Hackensack Meridian Health', 'JFK Edison'],
  ['nj-raritan-bay', 'Raritan Bay Medical Center', 'Perth Amboy, NJ', 'Hackensack Meridian Health', ''],
  ['nj-old-bridge', 'Old Bridge Medical Center', 'Old Bridge, NJ', 'Hackensack Meridian Health', 'Raritan Bay Old Bridge'],
  ['nj-penn-princeton', 'Penn Medicine Princeton Medical Center', 'Plainsboro, NJ', 'Penn Medicine', 'Princeton Medical Center, University Medical Center of Princeton'],
  ['nj-rwj-somerset', 'RWJ University Hospital Somerset', 'Somerville, NJ', 'RWJBarnabas Health', 'Somerset Medical Center'],
  ['nj-hunterdon', 'Hunterdon Medical Center', 'Flemington, NJ', 'Hunterdon Health', ''],
  ['nj-capital-regional', 'Capital Health Regional Medical Center', 'Trenton, NJ', 'Capital Health', ''],
  ['nj-capital-hopewell', 'Capital Health Medical Center – Hopewell', 'Pennington, NJ', 'Capital Health', ''],
  ['nj-rwj-hamilton', 'RWJ University Hospital Hamilton', 'Hamilton, NJ', 'RWJBarnabas Health', ''],
  // ---------- Morris, Passaic, Sussex, Warren ----------
  ['nj-morristown', 'Morristown Medical Center', 'Morristown, NJ', 'Atlantic Health', 'Goryeb Children’s Hospital'],
  ['nj-chilton', 'Chilton Medical Center', 'Pompton Plains, NJ', 'Atlantic Health', ''],
  ['nj-saint-clares-denville', 'Saint Clare’s Denville Hospital', 'Denville, NJ', 'Prime Healthcare', 'St. Clare’s'],
  ['nj-saint-clares-dover', 'Saint Clare’s Dover Hospital', 'Dover, NJ', 'Prime Healthcare', 'St. Clare’s'],
  ['nj-st-josephs-paterson', 'St. Joseph’s University Medical Center', 'Paterson, NJ', 'St. Joseph’s Health', 'St. Joe’s, St. Joseph’s Children’s Hospital'],
  ['nj-st-josephs-wayne', 'St. Joseph’s Wayne Medical Center', 'Wayne, NJ', 'St. Joseph’s Health', ''],
  ['nj-st-marys-passaic', 'St. Mary’s General Hospital', 'Passaic, NJ', 'Prime Healthcare', ''],
  ['nj-newton', 'Newton Medical Center', 'Newton, NJ', 'Atlantic Health', ''],
  ['nj-hackettstown', 'Hackettstown Medical Center', 'Hackettstown, NJ', 'Atlantic Health', ''],
  ['nj-st-lukes-warren', 'St. Luke’s Warren Campus', 'Phillipsburg, NJ', 'St. Luke’s University Health Network', 'St. Luke’s Warren Hospital'],
  // ---------- Monmouth, Ocean ----------
  ['nj-jersey-shore', 'Jersey Shore University Medical Center', 'Neptune, NJ', 'Hackensack Meridian Health', 'JSUMC, K. Hovnanian Children’s Hospital'],
  ['nj-riverview', 'Riverview Medical Center', 'Red Bank, NJ', 'Hackensack Meridian Health', ''],
  ['nj-bayshore', 'Bayshore Medical Center', 'Holmdel, NJ', 'Hackensack Meridian Health', ''],
  ['nj-monmouth', 'Monmouth Medical Center', 'Long Branch, NJ', 'RWJBarnabas Health', ''],
  ['nj-monmouth-southern', 'Monmouth Medical Center Southern Campus', 'Lakewood, NJ', 'RWJBarnabas Health', ''],
  ['nj-centrastate', 'CentraState Medical Center', 'Freehold, NJ', 'Atlantic Health', ''],
  ['nj-community-toms-river', 'Community Medical Center', 'Toms River, NJ', 'RWJBarnabas Health', ''],
  ['nj-ocean-university', 'Ocean University Medical Center', 'Brick, NJ', 'Hackensack Meridian Health', 'Ocean Medical Center'],
  ['nj-southern-ocean', 'Southern Ocean Medical Center', 'Manahawkin, NJ', 'Hackensack Meridian Health', ''],
  // ---------- South Jersey ----------
  ['nj-cooper', 'Cooper University Hospital', 'Camden, NJ', 'Cooper University Health Care', 'Cooper'],
  ['nj-virtua-lourdes', 'Virtua Our Lady of Lourdes Hospital', 'Camden, NJ', 'Virtua Health', 'Lourdes'],
  ['nj-virtua-voorhees', 'Virtua Voorhees Hospital', 'Voorhees, NJ', 'Virtua Health', 'West Jersey Hospital'],
  ['nj-virtua-marlton', 'Virtua Marlton Hospital', 'Marlton, NJ', 'Virtua Health', ''],
  ['nj-virtua-mount-holly', 'Virtua Mount Holly Hospital', 'Mount Holly, NJ', 'Virtua Health', 'Virtua Memorial'],
  ['nj-virtua-willingboro', 'Virtua Willingboro Hospital', 'Willingboro, NJ', 'Virtua Health', ''],
  ['nj-deborah', 'Deborah Heart and Lung Center', 'Browns Mills, NJ', '', 'Deborah'],
  ['nj-jefferson-cherry-hill', 'Jefferson Cherry Hill Hospital', 'Cherry Hill, NJ', 'Jefferson Health', 'Kennedy'],
  ['nj-jefferson-stratford', 'Jefferson Stratford Hospital', 'Stratford, NJ', 'Jefferson Health', 'Kennedy'],
  ['nj-jefferson-washington-township', 'Jefferson Washington Township Hospital', 'Turnersville, NJ', 'Jefferson Health', 'Kennedy'],
  ['nj-inspira-mullica-hill', 'Inspira Medical Center Mullica Hill', 'Mullica Hill, NJ', 'Inspira Health', ''],
  ['nj-inspira-vineland', 'Inspira Medical Center Vineland', 'Vineland, NJ', 'Inspira Health', ''],
  ['nj-inspira-elmer', 'Inspira Medical Center Elmer', 'Elmer, NJ', 'Inspira Health', ''],
  ['nj-inspira-mannington', 'Inspira Medical Center Mannington', 'Mannington, NJ', 'Inspira Health', 'Salem Medical Center, Memorial Hospital of Salem County'],
  ['nj-atlanticare-city', 'AtlantiCare Regional Medical Center, City Campus', 'Atlantic City, NJ', 'AtlantiCare', 'ARMC'],
  ['nj-atlanticare-mainland', 'AtlantiCare Regional Medical Center, Mainland Campus', 'Pomona, NJ', 'AtlantiCare', 'ARMC, Galloway'],
  ['nj-shore', 'Shore Medical Center', 'Somers Point, NJ', '', ''],
  ['nj-cooper-cape', 'Cooper University Hospital Cape Regional', 'Cape May Court House, NJ', 'Cooper University Health Care', 'Cape Regional Medical Center'],

  // ---------- New York City: Manhattan ----------
  ['ny-mount-sinai', 'Mount Sinai Hospital', 'Upper East Side, Manhattan', 'Mount Sinai Health System', 'The Mount, Mount Sinai Main, Kravis Children’s Hospital'],
  ['ny-mount-sinai-morningside', 'Mount Sinai Morningside', 'Morningside Heights, Manhattan', 'Mount Sinai Health System', 'St. Luke’s'],
  ['ny-mount-sinai-west', 'Mount Sinai West', 'Midtown West, Manhattan', 'Mount Sinai Health System', 'Roosevelt Hospital'],
  ['ny-nyee', 'New York Eye and Ear Infirmary of Mount Sinai', 'East Village, Manhattan', 'Mount Sinai Health System', 'NYEE'],
  ['ny-nyp-columbia', 'NewYork-Presbyterian/Columbia University Irving Medical Center', 'Washington Heights, Manhattan', 'NewYork-Presbyterian', 'NYP Columbia, Columbia, Columbia Presbyterian, Milstein, CUIMC, Morgan Stanley Children’s Hospital, New York Presbyterian'],
  ['ny-nyp-weill-cornell', 'NewYork-Presbyterian/Weill Cornell Medical Center', 'Upper East Side, Manhattan', 'NewYork-Presbyterian', 'NYP Cornell, Komansky Children’s Hospital, New York Presbyterian'],
  ['ny-nyp-allen', 'NewYork-Presbyterian Allen Hospital', 'Inwood, Manhattan', 'NewYork-Presbyterian', 'NYP Allen, New York Presbyterian'],
  ['ny-nyp-lower-manhattan', 'NewYork-Presbyterian Lower Manhattan Hospital', 'Financial District, Manhattan', 'NewYork-Presbyterian', 'NYP Lower Manhattan, NYP Downtown, New York Presbyterian'],
  ['ny-nyp-koch', 'NewYork-Presbyterian David H. Koch Center', 'Upper East Side, Manhattan', 'NewYork-Presbyterian', 'NYP Koch, New York Presbyterian'],
  ['ny-nyu-tisch', 'NYU Langone Tisch Hospital', 'Kips Bay, Manhattan', 'NYU Langone Health', 'Kimmel Pavilion, NYU Langone Hospitals, Hassenfeld Children’s Hospital, NYU'],
  ['ny-nyu-orthopedic', 'NYU Langone Orthopedic Hospital', 'Gramercy, Manhattan', 'NYU Langone Health', 'Hospital for Joint Diseases, HJD, NYU'],
  ['ny-lenox-hill', 'Lenox Hill Hospital', 'Upper East Side, Manhattan', 'Northwell Health', 'Manhattan Eye, Ear and Throat Hospital, MEETH'],
  ['ny-northwell-greenwich-village', 'Northwell Greenwich Village Hospital', 'Greenwich Village, Manhattan', 'Northwell Health', 'Lenox Health Greenwich Village'],
  ['ny-hss', 'Hospital for Special Surgery', 'Upper East Side, Manhattan', 'HSS', 'HSS'],
  ['ny-msk', 'Memorial Sloan Kettering Cancer Center', 'Upper East Side, Manhattan', 'Memorial Sloan Kettering', 'MSK, Sloan, Memorial Hospital'],
  ['ny-msk-koch', 'MSK David H. Koch Center for Cancer Care', 'Upper East Side, Manhattan', 'Memorial Sloan Kettering', 'MSK, Sloan'],
  ['ny-bellevue', 'NYC Health + Hospitals/Bellevue', 'Kips Bay, Manhattan', 'NYC Health + Hospitals', 'Bellevue Hospital, H+H'],
  ['ny-harlem', 'NYC Health + Hospitals/Harlem', 'Harlem, Manhattan', 'NYC Health + Hospitals', 'Harlem Hospital, H+H'],
  ['ny-metropolitan', 'NYC Health + Hospitals/Metropolitan', 'East Harlem, Manhattan', 'NYC Health + Hospitals', 'Metropolitan Hospital, H+H'],
  ['ny-va-manhattan', 'VA NY Harbor – Manhattan Campus', 'Kips Bay, Manhattan', 'Veterans Affairs', 'Manhattan VA'],
  // ---------- Bronx ----------
  ['ny-montefiore-moses', 'Montefiore Medical Center – Moses Campus', 'Norwood, Bronx', 'Montefiore Einstein', 'Montefiore, Children’s Hospital at Montefiore, CHAM'],
  ['ny-montefiore-einstein', 'Montefiore Medical Center – Einstein Campus', 'Morris Park, Bronx', 'Montefiore Einstein', 'Montefiore, Weiler Hospital'],
  ['ny-montefiore-wakefield', 'Montefiore Medical Center – Wakefield Campus', 'Wakefield, Bronx', 'Montefiore Einstein', 'Montefiore'],
  ['ny-montefiore-westchester-square', 'Montefiore Westchester Square', 'Westchester Square, Bronx', 'Montefiore Einstein', 'Montefiore'],
  ['ny-jacobi', 'NYC Health + Hospitals/Jacobi', 'Morris Park, Bronx', 'NYC Health + Hospitals', 'Jacobi Medical Center, H+H'],
  ['ny-north-central-bronx', 'NYC Health + Hospitals/North Central Bronx', 'Norwood, Bronx', 'NYC Health + Hospitals', 'NCB, H+H'],
  ['ny-lincoln', 'NYC Health + Hospitals/Lincoln', 'Mott Haven, Bronx', 'NYC Health + Hospitals', 'Lincoln Hospital, H+H'],
  ['ny-bronxcare', 'BronxCare Hospital Center', 'Concourse, Bronx', 'BronxCare Health System', 'Bronx-Lebanon Hospital'],
  ['ny-sbh', 'SBH Health System (St. Barnabas Hospital)', 'Belmont, Bronx', 'SBH Health System', 'St. Barnabas, SBH'],
  ['ny-va-bronx', 'James J. Peters VA Medical Center', 'Kingsbridge Heights, Bronx', 'Veterans Affairs', 'Bronx VA'],
  // ---------- Brooklyn ----------
  ['ny-maimonides', 'Maimonides Medical Center', 'Borough Park, Brooklyn', 'Maimonides Health', 'Maimo'],
  ['ny-maimonides-midwood', 'Maimonides Midwood Community Hospital', 'Midwood, Brooklyn', 'Maimonides Health', 'New York Community Hospital'],
  ['ny-nyp-brooklyn-methodist', 'NewYork-Presbyterian Brooklyn Methodist Hospital', 'Park Slope, Brooklyn', 'NewYork-Presbyterian', 'Methodist, New York Presbyterian'],
  ['ny-nyu-brooklyn', 'NYU Langone Hospital–Brooklyn', 'Sunset Park, Brooklyn', 'NYU Langone Health', 'Lutheran, NYU'],
  ['ny-nyu-steinberg', 'NYU Langone Steinberg Ambulatory Care Center', 'Brooklyn', 'NYU Langone Health', 'NYU'],
  ['ny-kings-county', 'NYC Health + Hospitals/Kings County', 'East Flatbush, Brooklyn', 'NYC Health + Hospitals', 'Kings County Hospital, H+H'],
  ['ny-suny-downstate', 'SUNY Downstate University Hospital of Brooklyn', 'East Flatbush, Brooklyn', 'SUNY Downstate', 'Downstate'],
  ['ny-brooklyn-hospital', 'The Brooklyn Hospital Center', 'Fort Greene, Brooklyn', '', 'TBHC, Brooklyn Hospital'],
  ['ny-mount-sinai-brooklyn', 'Mount Sinai Brooklyn', 'Midwood, Brooklyn', 'Mount Sinai Health System', ''],
  ['ny-woodhull', 'NYC Health + Hospitals/Woodhull', 'Bushwick, Brooklyn', 'NYC Health + Hospitals', 'Woodhull, H+H'],
  ['ny-wyckoff', 'Wyckoff Heights Medical Center', 'Bushwick, Brooklyn', '', ''],
  ['ny-south-brooklyn', 'NYC Health + Hospitals/South Brooklyn Health', 'Coney Island, Brooklyn', 'NYC Health + Hospitals', 'Coney Island Hospital, H+H'],
  ['ny-brookdale', 'Brookdale Hospital Medical Center', 'Brownsville, Brooklyn', 'One Brooklyn Health', ''],
  ['ny-interfaith', 'Interfaith Medical Center', 'Bedford-Stuyvesant, Brooklyn', 'One Brooklyn Health', ''],
  ['ny-va-brooklyn', 'VA NY Harbor – Brooklyn Campus', 'Bay Ridge, Brooklyn', 'Veterans Affairs', 'Brooklyn VA'],
  // ---------- Queens ----------
  ['ny-elmhurst', 'NYC Health + Hospitals/Elmhurst', 'Elmhurst, Queens', 'NYC Health + Hospitals', 'Elmhurst Hospital, H+H'],
  ['ny-queens-hospital', 'NYC Health + Hospitals/Queens', 'Jamaica, Queens', 'NYC Health + Hospitals', 'Queens Hospital Center, H+H'],
  ['ny-jamaica', 'Jamaica Hospital Medical Center', 'Jamaica, Queens', 'MediSys Health Network', ''],
  ['ny-flushing', 'Flushing Hospital Medical Center', 'Flushing, Queens', 'MediSys Health Network', ''],
  ['ny-nyp-queens', 'NewYork-Presbyterian Queens', 'Flushing, Queens', 'NewYork-Presbyterian', 'New York Hospital Queens, New York Presbyterian'],
  ['ny-lij-forest-hills', 'Long Island Jewish Forest Hills', 'Forest Hills, Queens', 'Northwell Health', 'LIJ Forest Hills'],
  ['ny-lij', 'Long Island Jewish Medical Center', 'New Hyde Park, Queens', 'Northwell Health', 'LIJ, Cohen Children’s Medical Center, Katz Women’s Hospital'],
  ['ny-mount-sinai-queens', 'Mount Sinai Queens', 'Astoria, Queens', 'Mount Sinai Health System', ''],
  ['ny-st-johns-episcopal', 'St. John’s Episcopal Hospital', 'Far Rockaway, Queens', 'Episcopal Health Services', ''],
  // ---------- Staten Island ----------
  ['ny-siuh-north', 'Staten Island University Hospital – North', 'Ocean Breeze, Staten Island', 'Northwell Health', 'SIUH'],
  ['ny-siuh-south', 'Staten Island University Hospital – South', 'Prince’s Bay, Staten Island', 'Northwell Health', 'SIUH'],
  ['ny-rumc', 'Richmond University Medical Center', 'West Brighton, Staten Island', '', 'RUMC'],

  // ---------- Long Island ----------
  ['ny-north-shore', 'North Shore University Hospital', 'Manhasset, Long Island', 'Northwell Health', 'NSUH'],
  ['ny-glen-cove', 'Glen Cove Hospital', 'Glen Cove, Long Island', 'Northwell Health', ''],
  ['ny-plainview', 'Plainview Hospital', 'Plainview, Long Island', 'Northwell Health', ''],
  ['ny-syosset', 'Syosset Hospital', 'Syosset, Long Island', 'Northwell Health', ''],
  ['ny-lij-valley-stream', 'Long Island Jewish Valley Stream', 'Valley Stream, Long Island', 'Northwell Health', 'LIJ Valley Stream, Franklin Hospital'],
  ['ny-nyu-long-island', 'NYU Langone Hospital–Long Island', 'Mineola, Long Island', 'NYU Langone Health', 'Winthrop, NYU'],
  ['ny-numc', 'Nassau University Medical Center', 'East Meadow, Long Island', '', 'NUMC'],
  ['ny-mercy-rockville-centre', 'Mercy Hospital', 'Rockville Centre, Long Island', 'Catholic Health', 'Mercy Medical Center'],
  ['ny-mount-sinai-south-nassau', 'Mount Sinai South Nassau', 'Oceanside, Long Island', 'Mount Sinai Health System', 'South Nassau'],
  ['ny-st-francis-roslyn', 'St. Francis Hospital & Heart Center', 'Roslyn, Long Island', 'Catholic Health', 'St. Francis Heart'],
  ['ny-st-joseph-bethpage', 'St. Joseph Hospital', 'Bethpage, Long Island', 'Catholic Health', ''],
  ['ny-huntington', 'Huntington Hospital', 'Huntington, Long Island', 'Northwell Health', ''],
  ['ny-south-shore', 'South Shore University Hospital', 'Bay Shore, Long Island', 'Northwell Health', 'Southside Hospital'],
  ['ny-mather', 'Mather Hospital', 'Port Jefferson, Long Island', 'Northwell Health', 'John T. Mather Memorial Hospital'],
  ['ny-peconic-bay', 'Peconic Bay Medical Center', 'Riverhead, Long Island', 'Northwell Health', ''],
  ['ny-good-samaritan-west-islip', 'Good Samaritan University Hospital', 'West Islip, Long Island', 'Catholic Health', 'Good Sam'],
  ['ny-st-charles', 'Good Samaritan University Hospital – St. Charles Campus', 'Port Jefferson, Long Island', 'Catholic Health', 'St. Charles Hospital'],
  ['ny-st-catherine', 'St. Catherine of Siena Hospital', 'Smithtown, Long Island', 'Catholic Health', ''],
  ['ny-stony-brook', 'Stony Brook University Hospital', 'Stony Brook, Long Island', 'Stony Brook Medicine', 'Stony Brook Children’s'],
  ['ny-stony-brook-southampton', 'Stony Brook Southampton Hospital', 'Southampton, Long Island', 'Stony Brook Medicine', ''],
  ['ny-stony-brook-eastern-li', 'Stony Brook Eastern Long Island Hospital', 'Greenport, Long Island', 'Stony Brook Medicine', 'ELIH'],
  ['ny-nyu-suffolk', 'NYU Langone Hospital–Suffolk', 'Patchogue, Long Island', 'NYU Langone Health', 'Long Island Community Hospital, NYU'],
  ['ny-va-northport', 'Northport VA Medical Center', 'Northport, Long Island', 'Veterans Affairs', 'Northport VA'],

  // ---------- Westchester and the Hudson Valley ----------
  ['ny-westchester-medical-center', 'Westchester Medical Center', 'Valhalla, NY', 'WMCHealth', 'WMC, Maria Fareri Children’s Hospital'],
  ['ny-white-plains', 'White Plains Hospital', 'White Plains, NY', 'Montefiore Einstein', ''],
  ['ny-montefiore-mount-vernon', 'Montefiore Mount Vernon Hospital', 'Mount Vernon, NY', 'Montefiore Einstein', 'Montefiore'],
  ['ny-montefiore-new-rochelle', 'Montefiore New Rochelle Hospital', 'New Rochelle, NY', 'Montefiore Einstein', 'Montefiore'],
  ['ny-nyp-westchester', 'NewYork-Presbyterian Westchester', 'Bronxville, NY', 'NewYork-Presbyterian', 'Lawrence Hospital, New York Presbyterian'],
  ['ny-nyp-hudson-valley', 'NewYork-Presbyterian Hudson Valley Hospital', 'Cortlandt Manor, NY', 'NewYork-Presbyterian', 'New York Presbyterian'],
  ['ny-northern-westchester', 'Northern Westchester Hospital', 'Mount Kisco, NY', 'Northwell Health', ''],
  ['ny-phelps', 'Phelps Hospital', 'Sleepy Hollow, NY', 'Northwell Health', ''],
  ['ny-st-johns-riverside', 'St. John’s Riverside Hospital', 'Yonkers, NY', 'Riverside Health Care System', 'SJRH'],
  ['ny-st-johns-riverside-dobbs-ferry', 'St. John’s Riverside Hospital – Dobbs Ferry Pavilion', 'Dobbs Ferry, NY', 'Riverside Health Care System', 'SJRH'],
  ['ny-st-josephs-yonkers', 'St. Joseph’s Medical Center', 'Yonkers, NY', '', ''],
  ['ny-montefiore-nyack', 'Montefiore Nyack Hospital', 'Nyack, NY', 'Montefiore Einstein', 'Nyack Hospital'],
  ['ny-good-samaritan-suffern', 'Good Samaritan Hospital', 'Suffern, NY', 'WMCHealth', 'Good Sam Suffern'],
  ['ny-garnet-middletown', 'Garnet Health Medical Center', 'Middletown, NY', 'Garnet Health', 'Orange Regional Medical Center'],
  ['ny-garnet-catskills', 'Garnet Health Medical Center – Catskills', 'Harris, NY', 'Garnet Health', 'Catskill Regional Medical Center'],
  ['ny-garnet-callicoon', 'Garnet Health Medical Center – Catskills, Callicoon', 'Callicoon, NY', 'Garnet Health', 'Grover M. Hermann Hospital'],
  ['ny-montefiore-st-lukes-cornwall', 'Montefiore St. Luke’s Cornwall', 'Newburgh, NY', 'Montefiore Einstein', 'St. Luke’s Cornwall Hospital'],
  ['ny-st-anthony-warwick', 'St. Anthony Community Hospital', 'Warwick, NY', 'WMCHealth', ''],
  ['ny-port-jervis', 'Port Jervis Community Hospital', 'Port Jervis, NY', 'WMCHealth', 'Bon Secours Community Hospital'],
  ['ny-putnam', 'Putnam Hospital', 'Carmel, NY', 'Northwell Health', 'Nuvance'],
  ['ny-vassar', 'Vassar Brothers Medical Center', 'Poughkeepsie, NY', 'Northwell Health', 'Nuvance, Vassar'],
  ['ny-northern-dutchess', 'Northern Dutchess Hospital', 'Rhinebeck, NY', 'Northwell Health', 'Nuvance'],
  ['ny-midhudson', 'MidHudson Regional Hospital', 'Poughkeepsie, NY', 'WMCHealth', 'Mid-Hudson Valley Division, St. Francis'],
  ['ny-healthalliance', 'HealthAlliance Hospital', 'Kingston, NY', 'WMCHealth', 'Kingston Hospital'],
  ['ny-margaretville', 'Margaretville Hospital', 'Margaretville, NY', 'WMCHealth', ''],
  ['ny-ellenville', 'Ellenville Regional Hospital', 'Ellenville, NY', '', ''],

  // ---------- Capital Region and the North Country ----------
  ['ny-albany-med', 'Albany Medical Center', 'Albany, NY', 'Albany Med Health System', 'AMC, Albany Med, Bernard & Millie Duker Children’s Hospital'],
  ['ny-albany-med-south', 'Albany Medical Center – South Clinical Campus', 'Albany, NY', 'Albany Med Health System', 'Albany Med'],
  ['ny-st-peters-albany', 'St. Peter’s Hospital', 'Albany, NY', 'St. Peter’s Health Partners', ''],
  ['ny-samaritan-troy', 'Samaritan Hospital', 'Troy, NY', 'St. Peter’s Health Partners', ''],
  ['ny-albany-memorial', 'Samaritan Hospital – Albany Memorial Campus', 'Albany, NY', 'St. Peter’s Health Partners', 'Albany Memorial'],
  ['ny-ellis', 'Ellis Hospital', 'Schenectady, NY', 'Ellis Medicine', ''],
  ['ny-ellis-bellevue', 'Ellis Hospital – Bellevue Woman’s Care Center', 'Niskayuna, NY', 'Ellis Medicine', ''],
  ['ny-saratoga', 'Saratoga Hospital', 'Saratoga Springs, NY', 'Albany Med Health System', ''],
  ['ny-glens-falls', 'Glens Falls Hospital', 'Glens Falls, NY', 'Albany Med Health System', ''],
  ['ny-columbia-memorial', 'Columbia Memorial Hospital', 'Hudson, NY', 'Albany Med Health System', 'Columbia Memorial Health'],
  ['ny-st-marys-amsterdam', 'St. Mary’s Healthcare', 'Amsterdam, NY', '', 'St. Mary’s Hospital Amsterdam'],
  ['ny-nathan-littauer', 'Nathan Littauer Hospital', 'Gloversville, NY', '', ''],
  ['ny-va-albany', 'Stratton VA Medical Center', 'Albany, NY', 'Veterans Affairs', 'Albany VA'],
  ['ny-cvph', 'Champlain Valley Physicians Hospital', 'Plattsburgh, NY', 'UVM Health Network', 'CVPH'],
  ['ny-alice-hyde', 'Alice Hyde Medical Center', 'Malone, NY', 'UVM Health Network', ''],
  ['ny-elizabethtown', 'Elizabethtown Community Hospital', 'Elizabethtown, NY', 'UVM Health Network', ''],
  ['ny-moses-ludington', 'Elizabethtown Community Hospital – Moses Ludington', 'Ticonderoga, NY', 'UVM Health Network', 'Moses Ludington'],
  ['ny-adirondack-saranac-lake', 'Adirondack Medical Center', 'Saranac Lake, NY', 'Adirondack Health', ''],
  ['ny-adirondack-lake-placid', 'Adirondack Medical Center – Lake Placid', 'Lake Placid, NY', 'Adirondack Health', ''],
  ['ny-samaritan-watertown', 'Samaritan Medical Center', 'Watertown, NY', 'Samaritan Health', ''],
  ['ny-carthage', 'Carthage Area Hospital', 'Carthage, NY', '', ''],
  ['ny-river-hospital', 'River Hospital', 'Alexandria Bay, NY', '', ''],
  ['ny-lewis-county', 'Lewis County General Hospital', 'Lowville, NY', '', ''],
  ['ny-claxton-hepburn', 'Claxton-Hepburn Medical Center', 'Ogdensburg, NY', '', ''],
  ['ny-canton-potsdam', 'Canton-Potsdam Hospital', 'Potsdam, NY', 'St. Lawrence Health', ''],
  ['ny-massena', 'Massena Hospital', 'Massena, NY', 'St. Lawrence Health', ''],
  ['ny-gouverneur', 'Gouverneur Hospital', 'Gouverneur, NY', 'St. Lawrence Health', ''],

  // ---------- Central New York and the Southern Tier ----------
  ['ny-upstate', 'Upstate University Hospital', 'Syracuse, NY', 'Upstate Medical University', 'SUNY Upstate, Upstate Golisano Children’s Hospital'],
  ['ny-upstate-community', 'Upstate University Hospital – Community Campus', 'Syracuse, NY', 'Upstate Medical University', 'Community General, SUNY Upstate'],
  ['ny-crouse', 'Crouse Hospital', 'Syracuse, NY', 'Crouse Health', ''],
  ['ny-st-josephs-syracuse', 'St. Joseph’s Hospital Health Center', 'Syracuse, NY', 'Trinity Health', 'St. Joe’s'],
  ['ny-oswego', 'Oswego Hospital', 'Oswego, NY', 'Oswego Health', ''],
  ['ny-auburn', 'Auburn Community Hospital', 'Auburn, NY', '', ''],
  ['ny-oneida', 'Oneida Health Hospital', 'Oneida, NY', 'Oneida Health', ''],
  ['ny-community-memorial-hamilton', 'Community Memorial Hospital', 'Hamilton, NY', '', ''],
  ['ny-guthrie-cortland', 'Guthrie Cortland Medical Center', 'Cortland, NY', 'Guthrie', ''],
  ['ny-wynn', 'Wynn Hospital', 'Utica, NY', 'Mohawk Valley Health System', 'MVHS'],
  ['ny-faxton', 'Faxton St. Luke’s Healthcare', 'Utica, NY', 'Mohawk Valley Health System', 'MVHS, Faxton Campus'],
  ['ny-rome', 'Rome Health', 'Rome, NY', '', 'Rome Memorial Hospital'],
  ['ny-little-falls', 'Little Falls Hospital', 'Little Falls, NY', 'Bassett Healthcare Network', ''],
  ['ny-bassett', 'Bassett Medical Center', 'Cooperstown, NY', 'Bassett Healthcare Network', 'Mary Imogene Bassett Hospital'],
  ['ny-fox', 'A.O. Fox Hospital', 'Oneonta, NY', 'Bassett Healthcare Network', 'Fox Hospital'],
  ['ny-fox-tri-town', 'A.O. Fox Hospital – Tri-Town Campus', 'Sidney, NY', 'Bassett Healthcare Network', 'Tri-Town'],
  ['ny-cobleskill', 'Cobleskill Regional Hospital', 'Cobleskill, NY', 'Bassett Healthcare Network', ''],
  ['ny-oconnor', 'O’Connor Hospital', 'Delhi, NY', 'Bassett Healthcare Network', ''],
  ['ny-delaware-valley', 'UHS Delaware Valley Hospital', 'Walton, NY', 'UHS', 'Delaware Valley Hospital'],
  ['ny-chenango', 'UHS Chenango Memorial Hospital', 'Norwich, NY', 'UHS', 'Chenango Memorial'],
  ['ny-uhs-binghamton', 'UHS Binghamton General Hospital', 'Binghamton, NY', 'UHS', 'United Health Services'],
  ['ny-uhs-wilson', 'UHS Wilson Medical Center', 'Johnson City, NY', 'UHS', 'United Health Services'],
  ['ny-guthrie-lourdes', 'Guthrie Lourdes Hospital', 'Binghamton, NY', 'Guthrie', 'Lourdes'],
  ['ny-va-syracuse', 'Syracuse VA Medical Center', 'Syracuse, NY', 'Veterans Affairs', 'Syracuse VA'],
  ['ny-cayuga', 'Cayuga Medical Center', 'Ithaca, NY', 'Centralus Health', 'Cayuga Health'],
  ['ny-schuyler', 'Schuyler Hospital', 'Montour Falls, NY', 'Centralus Health', ''],
  ['ny-arnot-ogden', 'Arnot Ogden Medical Center', 'Elmira, NY', 'Centralus Health', 'Arnot Health'],
  ['ny-st-josephs-elmira', 'St. Joseph’s Hospital', 'Elmira, NY', 'Centralus Health', 'Arnot Health'],
  ['ny-guthrie-corning', 'Guthrie Corning Hospital', 'Corning, NY', 'Guthrie', ''],

  // ---------- Finger Lakes and Rochester ----------
  ['ny-geneva', 'Geneva General Hospital', 'Geneva, NY', 'Finger Lakes Health', ''],
  ['ny-soldiers-sailors', 'Soldiers and Sailors Memorial Hospital', 'Penn Yan, NY', 'Finger Lakes Health', ''],
  ['ny-ff-thompson', 'F.F. Thompson Hospital', 'Canandaigua, NY', 'UR Medicine', 'Thompson Health'],
  ['ny-clifton-springs', 'Clifton Springs Hospital', 'Clifton Springs, NY', 'Rochester Regional Health', ''],
  ['ny-newark-wayne', 'Newark-Wayne Community Hospital', 'Newark, NY', 'Rochester Regional Health', ''],
  ['ny-noyes', 'Noyes Memorial Hospital', 'Dansville, NY', 'UR Medicine', ''],
  ['ny-st-james', 'St. James Hospital', 'Hornell, NY', 'UR Medicine', ''],
  ['ny-jones', 'Jones Memorial Hospital', 'Wellsville, NY', 'UR Medicine', ''],
  ['ny-cuba', 'Cuba Memorial Hospital', 'Cuba, NY', '', ''],
  ['ny-strong', 'Strong Memorial Hospital', 'Rochester, NY', 'UR Medicine', 'URMC, Golisano Children’s Hospital'],
  ['ny-highland', 'Highland Hospital', 'Rochester, NY', 'UR Medicine', ''],
  ['ny-strong-west', 'Strong West', 'Brockport, NY', 'UR Medicine', ''],
  ['ny-rochester-general', 'Rochester General Hospital', 'Rochester, NY', 'Rochester Regional Health', 'RGH'],
  ['ny-unity', 'Unity Hospital', 'Rochester, NY', 'Rochester Regional Health', ''],
  ['ny-united-memorial', 'United Memorial Medical Center', 'Batavia, NY', 'Rochester Regional Health', 'UMMC'],
  ['ny-wyoming-county', 'Wyoming County Community Hospital', 'Warsaw, NY', '', ''],
  ['ny-medina', 'Medina Memorial Hospital', 'Medina, NY', '', ''],

  // ---------- Western New York ----------
  ['ny-buffalo-general', 'Buffalo General Medical Center', 'Buffalo, NY', 'Kaleida Health', 'Gates Vascular Institute'],
  ['ny-golisano-buffalo', 'Golisano Children’s Hospital of Buffalo', 'Buffalo, NY', 'Kaleida Health', 'Oishei Children’s Hospital, Women and Children’s Hospital of Buffalo'],
  ['ny-millard-fillmore', 'Millard Fillmore Suburban Hospital', 'Amherst, NY', 'Kaleida Health', ''],
  ['ny-ecmc', 'Erie County Medical Center', 'Buffalo, NY', 'ECMC', 'ECMC'],
  ['ny-roswell-park', 'Roswell Park Comprehensive Cancer Center', 'Buffalo, NY', '', 'Roswell Park Cancer Institute'],
  ['ny-mercy-buffalo', 'Mercy Hospital of Buffalo', 'Buffalo, NY', 'Catholic Health', ''],
  ['ny-mercy-orchard-park', 'Mercy Hospital – Orchard Park', 'Orchard Park, NY', 'Catholic Health', ''],
  ['ny-sisters', 'Sisters of Charity Hospital', 'Buffalo, NY', 'Catholic Health', ''],
  ['ny-sisters-st-joseph', 'Sisters of Charity Hospital – St. Joseph Campus', 'Cheektowaga, NY', 'Catholic Health', ''],
  ['ny-kenmore-mercy', 'Kenmore Mercy Hospital', 'Kenmore, NY', 'Catholic Health', ''],
  ['ny-mount-st-marys', 'Mount St. Mary’s Hospital', 'Lewiston, NY', 'Catholic Health', ''],
  ['ny-lockport', 'Lockport Memorial Hospital', 'Lockport, NY', 'Catholic Health', ''],
  ['ny-niagara-falls', 'Niagara Falls Memorial Medical Center', 'Niagara Falls, NY', '', ''],
  ['ny-bertrand-chaffee', 'Bertrand Chaffee Hospital', 'Springville, NY', '', ''],
  ['ny-olean', 'Olean General Hospital', 'Olean, NY', 'Kaleida Health', 'Upper Allegheny Health System'],
  ['ny-brooks-tlc', 'Brooks-TLC Hospital System', 'Dunkirk, NY', '', 'Brooks Memorial'],
  ['ny-upmc-chautauqua', 'UPMC Chautauqua', 'Jamestown, NY', 'UPMC', 'WCA Hospital'],
  ['ny-va-buffalo', 'VA Western New York – Buffalo', 'Buffalo, NY', 'Veterans Affairs', 'Buffalo VA'],
];

// Lowercase, no accents or punctuation; "saint" and "mount" match "st" and "mt".
export function fold(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[’']/g, '').replace(/[&+]/g, ' and ').replace(/[^a-z0-9]+/g, ' ')
    .replace(/\bsaint\b/g, 'st').replace(/\bmount\b/g, 'mt').trim();
}

// Short names people use for whole systems.
const SYSTEM_AKA = {
  'NewYork-Presbyterian': 'NYP New York Presbyterian',
  'NYU Langone Health': 'NYU',
  'NYC Health + Hospitals': 'H+H HHC',
  'Hackensack Meridian Health': 'HMH',
  'RWJBarnabas Health': 'RWJ RWJBH',
  'Montefiore Einstein': 'Montefiore',
  'Mount Sinai Health System': 'Mount Sinai',
  'Northwell Health': 'Northwell',
  'Veterans Affairs': 'VA',
  'Albany Med Health System': 'Albany Med',
  'WMCHealth': 'Westchester Medical Center',
  'UR Medicine': 'URMC',
  'Stony Brook Medicine': 'Stony Brook',
};
// Big teaching hospitals come first when several names match.
const FLAGSHIP = new Set([
  'nj-hackensack-umc', 'nj-rwj-new-brunswick', 'nj-cooperman-barnabas', 'nj-morristown', 'nj-jersey-shore', 'nj-cooper', 'nj-university-hospital-newark',
  'ny-mount-sinai', 'ny-nyp-columbia', 'ny-nyp-weill-cornell', 'ny-nyu-tisch', 'ny-montefiore-moses', 'ny-bellevue', 'ny-north-shore', 'ny-lij',
  'ny-westchester-medical-center', 'ny-stony-brook', 'ny-albany-med', 'ny-strong', 'ny-upstate', 'ny-buffalo-general',
]);
// Most people using OR Ready work in New Jersey, New York City, Long Island or near the city.
const NEAR_CITY = /(Manhattan|Bronx|Brooklyn|Queens|Staten Island|Long Island)$|^(Valhalla|White Plains|Mount Vernon|New Rochelle|Bronxville|Cortlandt Manor|Mount Kisco|Sleepy Hollow|Yonkers|Dobbs Ferry|Nyack|Suffern), NY$/;

export const HOSPITALS = ROWS.map(([id, name, area, system, aka]) => {
  const akas = aka ? aka.split(/\s*,\s*/) : [];
  const nameF = fold(name);
  return {
    id, name, area, system, state: id.slice(0, 2).toUpperCase(), aka: akas,
    _name: nameF,
    _nameWords: nameF.split(' '),
    _core: nameF.replace(/\b(the|hospital|medical center|university|campus)\b/g, ' ').replace(/\s+/g, ' ').trim(),
    _aka: akas.map(fold),
    _words: fold([name, area, system, SYSTEM_AKA[system] || '', ...akas].join(' ')).split(' '),
    _rank: (FLAGSHIP.has(id) ? 12 : 0) + (id.startsWith('nj-') || NEAR_CITY.test(area) ? 20 : 0),
  };
});

const BY_ID = new Map(HOSPITALS.map(x => [x.id, x]));
const BY_NAME = new Map(HOSPITALS.map(x => [x._name, x]));

export function hospitalById(id) { return BY_ID.get(id) || null; }
// The list entry with exactly this name (or one of its other names), if any.
export function findHospital(text) {
  const f = fold(text);
  if (!f) return null;
  return BY_NAME.get(f) || HOSPITALS.find(x => x._aka.includes(f) && HOSPITALS.filter(y => y._aka.includes(f)).length === 1) || null;
}

// Hospitals matching what was typed. Every word typed must start a word in the hospital's
// name, other names, system or area. Best matches first; `boost` ids (your hospitals) go to the top.
export function searchHospitals(text, limit, boost) {
  const q = fold(text);
  if (!q) return [];
  const tokens = q.split(' ');
  const out = [];
  for (const x of HOSPITALS) {
    let inName = 0;
    let ok = true;
    for (const t of tokens) {
      if (!x._words.some(w => w.startsWith(t))) { ok = false; break; }
      if (x._nameWords.some(w => w.startsWith(t))) inName++;
    }
    if (!ok) continue;
    let s = 40 + inName * 10 + x._rank;
    if (x._core === q) s += 70;
    else if (x._aka.includes(q)) s += 65;
    else if (x._name.startsWith(q)) s += 60;
    else if (x._aka.some(a => a.startsWith(q))) s += 45;
    if (boost && boost.has(x.id)) s += 100;
    out.push([s, x]);
  }
  out.sort((a, b) => b[0] - a[0] || a[1].name.length - b[1].name.length || a[1].name.localeCompare(b[1].name));
  return out.slice(0, limit || 8).map(([, x]) => x);
}
