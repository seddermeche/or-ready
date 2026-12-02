// OR Ready catalog: built-in lists so nurses can tap instead of type.
// Everything here is a suggestion. Any field still accepts free text.

export const SPECIALTIES = [
  'General Surgery', 'Orthopedics', 'OB/GYN', 'Urology', 'ENT', 'Neurosurgery', 'Spine',
  'Cardiothoracic', 'Vascular', 'Plastics', 'Colorectal', 'Bariatric', 'Breast',
  'Surgical Oncology', 'Ophthalmology', 'Podiatry', 'Pediatric Surgery', 'Trauma',
  'Oral & Maxillofacial', 'Transplant',
];

export const APPROACHES = [
  ['open', 'Open'],
  ['lap', 'Laparoscopic'],
  ['robotic', 'Robotic-assisted'],
  ['arthroscopic', 'Arthroscopic'],
  ['endoscopic', 'Endoscopic'],
  ['percutaneous', 'Percutaneous'],
];

export const ROBOTS = [
  'da Vinci Xi', 'da Vinci 5', 'da Vinci SP', 'Hugo (Medtronic)',
  'Mako (Stryker)', 'ROSA (Zimmer Biomet)', 'VELYS (DePuy Synthes)', 'CORI (Smith+Nephew)',
  'Mazor (Medtronic)', 'ExcelsiusGPS (Globus)', 'StealthStation navigation',
];

// Implant and device companies, with a few well-known systems for each.
export const VENDORS = [
  { name: 'Stryker', systems: ['Triathlon knee', 'Mako', 'Accolade II hip stem', 'Insignia hip stem', 'Exeter hip stem', 'Trident II cup', 'Tornier Perform shoulder', 'Gamma3 nail', 'T2 nails'] },
  { name: 'Zimmer Biomet', systems: ['Persona knee', 'NexGen knee', 'Vanguard knee', 'Oxford partial knee', 'Taperloc hip stem', 'Avenir hip stem', 'G7 cup', 'Comprehensive shoulder', 'Identity shoulder', 'ROSA'] },
  { name: 'DePuy Synthes', systems: ['Attune knee', 'Sigma knee', 'Corail hip stem', 'Actis hip stem', 'Pinnacle cup', 'Global Unite shoulder', 'TFNA nail', 'LCP plates', 'VELYS'] },
  { name: 'Smith+Nephew', systems: ['Journey II knee', 'Legion knee', 'Anthology hip stem', 'POLAR3 hip', 'R3 cup', 'Trigen nails', 'Evos plates', 'CORI'] },
  { name: 'Arthrex', systems: ['Univers shoulder', 'SwiveLock anchors', 'FiberWire', 'TightRope'] },
  { name: 'Exactech', systems: ['Equinoxe shoulder', 'Truliant knee'] },
  { name: 'Enovis', systems: ['AltiVate shoulder', 'EMPOWR knee'] },
  { name: 'Medtronic', systems: ['CD Horizon spine', 'Mazor', 'StealthStation', 'Hugo'] },
  { name: 'Globus Medical', systems: ['CREO pedicle screws', 'ExcelsiusGPS'] },
  { name: 'Intuitive', systems: ['da Vinci Xi', 'da Vinci 5', 'da Vinci SP'] },
];

export const CEMENTS = ['Simplex P', 'Simplex P with Tobramycin', 'Palacos R', 'Palacos R+G', 'SmartSet GHV'];

export const POWER = ['Stryker System 8', 'DePuy Synthes Colibri', 'ConMed Hall', 'Stryker CORE', 'Medtronic Midas Rex'];

export const TRAYS = [
  'Major laparotomy tray', 'Minor tray', 'Laparoscopy tray', 'Hernia tray', 'Robotic instrument tray',
  'Basic ortho tray', 'Total joint basic tray', 'Small fragment set', 'Large fragment set',
  'Arthroscopy tray', 'Hand tray', 'Foot & ankle tray', 'C-section tray', 'Hysterectomy tray',
  'D&C tray', 'Hysteroscopy set', 'Cysto tray', 'Tonsil tray', 'Thyroid tray', 'Vascular tray',
  'Laminectomy tray', 'Kerrison set', 'Anterior cervical tray', 'Craniotomy tray', 'Plastics tray', 'Breast tray',
];

export const POSITIONS = [
  'Supine', 'Prone', 'Lateral, left side down', 'Lateral, right side down', 'Lithotomy', 'Beach chair',
  'Trendelenburg', 'Reverse Trendelenburg', 'Arms out', 'Arms tucked', 'Shoulder roll', 'Jackknife', 'Fracture table',
];

export const PREPS = ['ChloraPrep', 'DuraPrep', 'Betadine', 'Hibiclens'];

export const DRESSINGS = [
  'Dermabond', 'Steri-Strips', 'Tegaderm', 'Telfa', '4x4s', 'ABD pad', 'Xeroform', 'Aquacel',
  'Prineo', 'Mepilex', 'Kerlix', 'Ace wrap', 'Sling', 'Splint',
];

export const INSTRUMENTS = [
  '#10 blade', '#15 blade', '#11 blade', 'Metzenbaum scissors', 'Mayo scissors', 'Kelly clamps',
  'Kocher clamps', 'Allis clamps', 'Babcock', 'Right angle', 'DeBakey forceps', 'Adson forceps',
  'Army-Navy retractors', 'Richardson retractors', 'Deaver retractor', 'Weitlaner', 'Gelpi',
  'Balfour', 'Bookwalter', 'Yankauer suction', 'Poole suction', 'Frazier suction', 'Bovie pencil',
  'LigaSure', 'Harmonic', 'Needle driver', 'Clip applier', 'Endoscopic stapler',
];

export const HOLD = [
  'Open conversion tray', 'Vascular tray', 'Extra stapler loads', 'Hemostatic agents (Surgicel, Floseal)',
  'Vessel loops', 'Cell saver', 'Extra laps', 'Revision instruments',
];

export const SUTURES = [
  '0 Vicryl', '2-0 Vicryl', '3-0 Vicryl', '4-0 Monocryl', '0 PDS', '1 PDS loop', '2-0 Prolene',
  '3-0 Prolene', '2-0 Silk ties', '3-0 Silk ties', '0 Ethibond', '3-0 Nylon', '4-0 Nylon', 'Stratafix', 'Staples',
];

export const MEDS = [
  'Bupivacaine 0.25% with epi', 'Bupivacaine 0.5% plain', 'Lidocaine 1% plain', 'Lidocaine 1% with epi',
  'Exparel', 'Heparinized saline', 'Thrombin', 'Tranexamic acid (TXA)', 'Antibiotic irrigation',
];

export const MACHINES = [
  'Laparoscopic tower and insufflator', 'Bair Hugger', 'Smoke evacuator', 'Cell saver', 'Holmium laser',
  'Nerve monitor (NIM)', 'Microscope', 'Headlight', 'Loupes', 'Fluid warmer', 'SCDs',
  'Arthroscopy pump and shaver', 'Doppler', 'Tourniquet machine',
];

export const SPECIMEN_HANDLING = [
  ['dry', 'Dry'], ['formalin', 'Formalin'], ['fresh', 'Fresh to pathology'], ['frozen', 'Frozen section'], ['culture', 'Culture'],
];

export const CARM = [['no', 'Not needed'], ['yes', 'Needed'], ['hold', 'On call']];
export const CARM_SIDE = [['left', 'Patient’s left'], ['right', 'Patient’s right']];
export const TOURNIQUET = [['thigh', 'Thigh'], ['upper-arm', 'Upper arm'], ['forearm', 'Forearm'], ['calf', 'Calf']];
export const REP_IN_ROOM = [['required', 'Must be in the room'], ['optional', 'Nice to have'], ['no', 'Not needed']];

// Standard starting points for common procedures. A nurse picks one, then changes
// only what this surgeon does differently. Hospitals differ, so the app always
// labels these as starting points to check against the hospital's own card.
export const STANDARD_CARDS = [
  {
    id: 'lap-chole', specialty: 'General Surgery', name: 'Laparoscopic cholecystectomy', approach: 'lap',
    positioning: 'Supine, arms out, reverse Trendelenburg, right side up',
    prep: 'ChloraPrep', dressings: 'Dermabond',
    trays: ['Laparoscopy tray'],
    instruments: ['30° 10 mm laparoscope', 'Veress needle or Hasson trocar', '5 mm and 12 mm trocars', 'Maryland dissector', 'Atraumatic graspers', 'L-hook cautery', 'Clip applier', 'Suction irrigator', 'Specimen retrieval bag'],
    hold: ['Open conversion tray', 'Cholangiogram catheter and contrast'],
    sutures: ['0 Vicryl UR-6 (fascia)', '4-0 Monocryl (skin)'],
    meds: ['Bupivacaine 0.25% with epi (port sites)'],
    machines: ['Laparoscopic tower and insufflator'],
    cArm: 'hold',
    specimen: 'Gallbladder', specimenHandling: ['formalin'],
  },
  {
    id: 'lap-appy', specialty: 'General Surgery', name: 'Laparoscopic appendectomy', approach: 'lap',
    positioning: 'Supine, left arm tucked, Trendelenburg, left side down',
    prep: 'ChloraPrep', dressings: 'Dermabond',
    trays: ['Laparoscopy tray'],
    instruments: ['30° laparoscope', '5 mm and 12 mm trocars', 'Atraumatic graspers', 'Maryland dissector', 'Endoscopic stapler', 'Endoloops', 'Suction irrigator', 'Specimen retrieval bag'],
    hold: ['Open conversion tray'],
    sutures: ['0 Vicryl (fascia)', '4-0 Monocryl (skin)'],
    meds: ['Bupivacaine 0.25% with epi (port sites)'],
    machines: ['Laparoscopic tower and insufflator'],
    cArm: 'no',
    specimen: 'Appendix', specimenHandling: ['formalin'],
  },
  {
    id: 'open-inguinal-hernia', specialty: 'General Surgery', name: 'Open inguinal hernia repair with mesh', approach: 'open',
    positioning: 'Supine, arms out',
    prep: 'ChloraPrep', dressings: 'Dermabond',
    trays: ['Hernia tray'],
    instruments: ['#10 and #15 blades', 'Metzenbaum scissors', 'Army-Navy retractors', 'Weitlaner', 'Penrose drain (cord retraction)', 'Polypropylene mesh'],
    sutures: ['2-0 Prolene (mesh)', '3-0 Vicryl (Scarpa’s fascia)', '4-0 Monocryl (skin)'],
    meds: ['Bupivacaine 0.25% plain (field block)'],
    cArm: 'no',
    specimen: 'Hernia sac, only if excised', specimenHandling: ['formalin'],
  },
  {
    id: 'ex-lap', specialty: 'General Surgery', name: 'Exploratory laparotomy', approach: 'open',
    positioning: 'Supine, arms out',
    prep: 'ChloraPrep, chest to thighs', dressings: '4x4s, ABD pad, tape',
    trays: ['Major laparotomy tray', 'Self-retaining retractor (Bookwalter or Balfour)'],
    instruments: ['#10 blade', 'Metzenbaum scissors', 'Kelly and right-angle clamps', 'Bovie pencil', 'Yankauer and Poole suction', 'Laparotomy sponges', 'GIA and TA staplers'],
    hold: ['Extra stapler loads', 'Warm irrigation', 'Vascular tray'],
    sutures: ['1 PDS loop (fascia)', '2-0 and 3-0 Silk ties', '3-0 Vicryl', 'Skin stapler'],
    machines: ['Bair Hugger'],
    cArm: 'no',
    specimen: 'Depends on findings', specimenHandling: ['formalin'],
  },
  {
    id: 'tka', specialty: 'Orthopedics', name: 'Total knee arthroplasty', approach: 'open',
    positioning: 'Supine, bump or leg holder, tourniquet on the thigh',
    prep: 'ChloraPrep or DuraPrep, toes to tourniquet', dressings: 'Aquacel, Ace wrap',
    trays: ['Total joint basic tray', 'Knee implant instrument sets (vendor)'],
    instruments: ['Sagittal saw and blades', 'Drill', 'Pulse lavage', 'Cement mixing system', 'Bovie pencil'],
    hold: ['Revision instruments', 'Extra trial sizes'],
    sutures: ['1 Vicryl or barbed suture (arthrotomy)', '2-0 Vicryl (subcutaneous)', 'Staples or 3-0 Monocryl (skin)'],
    meds: ['Periarticular injection (per surgeon)', 'Tranexamic acid (TXA)'],
    machines: ['Tourniquet machine'],
    power: 'Power system and batteries (sagittal saw, drill)',
    cement: 'Bone cement, with or without antibiotic',
    tourniquet: 'thigh', cArm: 'no',
    specimen: 'Usually none',
  },
  {
    id: 'tha', specialty: 'Orthopedics', name: 'Total hip arthroplasty', approach: 'open',
    positioning: 'Lateral decubitus with hip positioner (posterior approach), or supine on a traction table (anterior approach)',
    prep: 'ChloraPrep or DuraPrep', dressings: 'Aquacel',
    trays: ['Total joint basic tray', 'Hip implant instrument sets (vendor)'],
    instruments: ['Acetabular reamers', 'Femoral broaches', 'Hohmann retractors', 'Charnley retractor (posterior)', 'Pulse lavage'],
    hold: ['Bone cement and mixing system', 'Revision instruments'],
    sutures: ['#2 FiberWire or Ethibond (capsule)', '1 Vicryl (fascia)', '2-0 Vicryl', 'Staples or 3-0 Monocryl (skin)'],
    meds: ['Tranexamic acid (TXA)', 'Periarticular injection (per surgeon)'],
    power: 'Power reamer and saw, batteries',
    cArm: 'hold',
    specimen: 'Femoral head, per hospital policy',
  },
  {
    id: 'shoulder-scope', specialty: 'Orthopedics', name: 'Shoulder arthroscopy with rotator cuff repair', approach: 'arthroscopic',
    positioning: 'Beach chair, or lateral decubitus with arm holder',
    prep: 'ChloraPrep', dressings: 'Xeroform, 4x4s, ABD pad, sling',
    trays: ['Arthroscopy tray'],
    instruments: ['30° arthroscope', 'Arthroscopy pump and tubing', 'Shaver', 'Radiofrequency wand', 'Cannulas', 'Suture anchors (vendor)', 'Suture passer and knot pusher'],
    hold: ['70° arthroscope', 'Open shoulder instruments'],
    sutures: ['3-0 Nylon (portals)'],
    meds: ['Bupivacaine 0.5% (portals)'],
    machines: ['Arthroscopy pump and shaver'],
    cArm: 'no',
    specimen: 'None',
  },
  {
    id: 'knee-scope', specialty: 'Orthopedics', name: 'Knee arthroscopy with meniscectomy', approach: 'arthroscopic',
    positioning: 'Supine, leg holder or lateral post, tourniquet on the thigh',
    prep: 'ChloraPrep or DuraPrep', dressings: 'Xeroform, 4x4s, Webril, Ace wrap',
    trays: ['Arthroscopy tray'],
    instruments: ['30° arthroscope', 'Arthroscopy pump', 'Shaver', 'Probe', 'Arthroscopic biters (basket punches)', 'Radiofrequency wand'],
    sutures: ['3-0 Nylon (portals)'],
    meds: ['Bupivacaine 0.5% (per surgeon)'],
    machines: ['Arthroscopy pump and shaver', 'Tourniquet machine'],
    tourniquet: 'thigh', cArm: 'no',
    specimen: 'None',
  },
  {
    id: 'orif-ankle', specialty: 'Orthopedics', name: 'ORIF ankle fracture', approach: 'open',
    positioning: 'Supine, bump under the hip, tourniquet on the thigh',
    prep: 'ChloraPrep or DuraPrep, foot to tourniquet', dressings: 'Xeroform, 4x4s, Webril, posterior splint, Ace wrap',
    trays: ['Small fragment set', 'Basic ortho tray'],
    instruments: ['K-wires', 'Pointed reduction clamps', 'Small fragment plates and screws', 'Freer elevator'],
    hold: ['Large fragment set', 'Syndesmosis fixation (for example TightRope)'],
    sutures: ['2-0 Vicryl', '3-0 Nylon (skin)'],
    machines: ['Tourniquet machine'],
    power: 'Drill and batteries',
    tourniquet: 'thigh', cArm: 'yes',
    specimen: 'None',
  },
  {
    id: 'carpal-tunnel', specialty: 'Orthopedics', name: 'Carpal tunnel release', approach: 'open',
    positioning: 'Supine, arm on a hand table, tourniquet on the upper arm',
    prep: 'ChloraPrep or Betadine', dressings: 'Xeroform, 4x4s, Kerlix, Ace wrap',
    trays: ['Hand tray'],
    instruments: ['#15 blade', 'Senn retractors', 'Ragnell retractors', 'Tenotomy scissors', 'Freer elevator'],
    sutures: ['4-0 Nylon (skin)'],
    meds: ['Lidocaine 1% plain or with epi (local)'],
    machines: ['Tourniquet machine'],
    tourniquet: 'upper-arm', cArm: 'no',
    specimen: 'None',
  },
  {
    id: 'c-section', specialty: 'OB/GYN', name: 'Cesarean section', approach: 'open',
    positioning: 'Supine with left uterine displacement (wedge under the right hip)',
    prep: 'ChloraPrep', dressings: 'Per surgeon',
    trays: ['C-section tray'],
    instruments: ['#10 blade', 'Bandage scissors', 'Bladder blade', 'Kocher clamps', 'Bulb syringe', 'Cord clamps', 'Cord blood tubes'],
    hold: ['Hysterectomy tray', 'Extra laps'],
    sutures: ['0 or 1 Chromic or Vicryl (uterus)', '0 Vicryl or PDS (fascia)', 'Staples or 4-0 Monocryl (skin)'],
    cArm: 'no',
    specimen: 'Placenta, per hospital policy',
  },
  {
    id: 'tlh', specialty: 'OB/GYN', name: 'Total laparoscopic hysterectomy', approach: 'lap',
    positioning: 'Lithotomy in Allen stirrups, arms tucked, steep Trendelenburg',
    prep: 'ChloraPrep (abdomen), Betadine (vaginal)', dressings: 'Dermabond',
    trays: ['Laparoscopy tray', 'D&C tray'],
    instruments: ['Uterine manipulator with colpotomy cup', 'Vessel sealer (LigaSure)', 'Atraumatic graspers', 'Suction irrigator', 'Foley catheter'],
    hold: ['Open hysterectomy tray', 'Specimen containment bag'],
    sutures: ['0 Barbed suture (vaginal cuff)', '0 Vicryl (fascia)', '4-0 Monocryl (skin)'],
    machines: ['Laparoscopic tower and insufflator'],
    cArm: 'no',
    specimen: 'Uterus and cervix, with tubes or ovaries if removed', specimenHandling: ['formalin'],
  },
  {
    id: 'hysteroscopy-dc', specialty: 'OB/GYN', name: 'Hysteroscopy, D&C', approach: 'endoscopic',
    positioning: 'Lithotomy in candy cane or Allen stirrups',
    prep: 'Betadine (vaginal)', dressings: 'Pad',
    trays: ['D&C tray', 'Hysteroscopy set'],
    instruments: ['Weighted speculum', 'Single-tooth tenaculum', 'Uterine sound', 'Dilators', 'Curettes', 'Hysteroscope'],
    meds: ['Paracervical block (per surgeon)'],
    machines: ['Fluid management system'],
    cArm: 'no',
    specimen: 'Endometrial curettings', specimenHandling: ['formalin'],
  },
  {
    id: 'ureteroscopy', specialty: 'Urology', name: 'Ureteroscopy, laser lithotripsy, stent', approach: 'endoscopic',
    positioning: 'Lithotomy',
    prep: 'Betadine', dressings: 'None',
    trays: ['Cysto tray'],
    instruments: ['Cystoscope', 'Guidewires', 'Ureteral access sheath', 'Ureteroscope (flexible or semi-rigid)', 'Stone basket', 'Laser fiber', 'Ureteral stent'],
    hold: ['Dilating balloon'],
    machines: ['Holmium laser', 'Irrigation set'],
    cArm: 'yes',
    specimen: 'Stone fragments for analysis', specimenHandling: ['dry'],
  },
  {
    id: 'tonsillectomy', specialty: 'ENT', name: 'Tonsillectomy', approach: 'open',
    positioning: 'Supine, shoulder roll, bed turned',
    prep: 'None', dressings: 'None',
    trays: ['Tonsil tray'],
    instruments: ['Mouth gag (Crowe-Davis or McIvor)', 'Tonsil forceps', 'Coblation wand or Bovie with suction', 'Tonsil sponges', 'Adenoid curette (if adenoidectomy)'],
    machines: ['Headlight'],
    cArm: 'no',
    specimen: 'Tonsils, per hospital policy', specimenHandling: ['formalin'],
  },
  {
    id: 'thyroidectomy', specialty: 'ENT', name: 'Thyroidectomy', approach: 'open',
    positioning: 'Supine, shoulder roll, neck extended, arms tucked',
    prep: 'ChloraPrep', dressings: 'Dermabond',
    trays: ['Thyroid tray'],
    instruments: ['#15 blade', 'Harmonic or LigaSure', 'Mosquito clamps', 'Army-Navy retractors', 'Nerve stimulator probe'],
    hold: ['Tracheostomy tray'],
    sutures: ['3-0 Vicryl', '4-0 Monocryl (skin)'],
    machines: ['Nerve monitor (NIM)'],
    cArm: 'no',
    specimen: 'Thyroid lobe(s); frozen section if ordered', specimenHandling: ['formalin'],
  },
  {
    id: 'lumbar-laminectomy', specialty: 'Spine', name: 'Lumbar laminectomy and discectomy', approach: 'open',
    positioning: 'Prone on a Jackson table or Wilson frame, pressure points padded',
    prep: 'ChloraPrep or DuraPrep', dressings: 'Per surgeon',
    trays: ['Laminectomy tray', 'Kerrison set'],
    instruments: ['Kerrison rongeurs', 'Pituitary rongeurs', 'Leksell rongeur', 'Penfield dissectors', 'Woodson elevator', 'Bipolar', 'Cottonoids'],
    hold: ['Dural repair supplies', 'Hemostatic agents (Surgicel, Floseal)'],
    sutures: ['0 Vicryl (fascia)', '2-0 Vicryl', 'Staples or 3-0 Monocryl (skin)'],
    machines: ['Microscope'],
    cArm: 'yes',
    specimen: 'Disc material, if removed', specimenHandling: ['formalin'],
  },
  {
    id: 'acdf', specialty: 'Spine', name: 'Anterior cervical discectomy and fusion (ACDF)', approach: 'open',
    positioning: 'Supine, shoulder roll, head on a donut, arms tucked',
    prep: 'ChloraPrep', dressings: 'Dermabond',
    trays: ['Anterior cervical tray', 'Cage and plate sets (vendor)'],
    instruments: ['Caspar retractor and pins', 'Kerrison rongeurs', 'Curettes', 'Bipolar'],
    sutures: ['3-0 Vicryl', '4-0 Monocryl (skin)'],
    machines: ['Microscope'],
    power: 'High-speed drill',
    cArm: 'yes',
    specimen: 'Usually none',
  },
  {
    id: 'av-fistula', specialty: 'Vascular', name: 'AV fistula creation', approach: 'open',
    positioning: 'Supine, arm out on a hand table',
    prep: 'ChloraPrep', dressings: 'Dermabond or Steri-Strips',
    trays: ['Vascular tray'],
    instruments: ['Fine vascular forceps', 'Bulldog clamps', 'Potts scissors', 'Vessel loops', 'Coronary dilators'],
    sutures: ['6-0 or 7-0 Prolene (anastomosis)', '3-0 Vicryl', '4-0 Monocryl (skin)'],
    meds: ['Heparinized saline', 'Lidocaine 1% plain (local)'],
    machines: ['Loupes', 'Doppler'],
    cArm: 'no',
    specimen: 'None',
  },
];
