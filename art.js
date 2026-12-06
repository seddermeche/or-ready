// Mise OR instrument pictures: drawings so a new nurse knows what to pull.
// Each drawing is made pointing up (tip at the top, handle at the bottom, about 56 units long)
// and shown tilted 45°. They're drawings, not to scale, and hospital sets vary.
// The shapes are drawn as polished steel (see artSvg): a soft shadow, a dark edge, a steel body
// and a thin shine. Closed shapes (blades, jaws, box locks) are filled solid; short marks
// (serrations, ratchet teeth, the pivot screw) are drawn as fine dark lines on top.

const A = {
  scissors: {
    name: 'Scissors (Metzenbaum)',
    desc: 'Long, light scissors with curved blades, for cutting and spreading delicate tissue. Not for cutting suture.',
    d: '<circle cx="-6" cy="23" r="5"/><circle cx="6" cy="23" r="5"/><path d="M-3.2 18.6 L1.2 -2 Q2.8 -14 5.2 -27"/><path d="M3.2 18.6 L-1.2 -2 Q1.2 -14 4 -27.6"/><circle cx="0" cy="3.6" r="1.1"/>',
  },
  'scissors-mayo': {
    name: 'Mayo scissors',
    desc: 'Heavier scissors with blunt blades, for tough tissue like fascia. Straight Mayos also cut suture.',
    d: '<circle cx="-6.5" cy="22" r="5.5"/><circle cx="6.5" cy="22" r="5.5"/><path d="M-3.8 17.3 L1.6 -1"/><path d="M3.8 17.3 L-1.6 -1"/><path d="M1.6 -1 L3.6 -21 Q3.2 -25 0.8 -25 L-0.2 -1"/><path d="M-1.6 -1 L-3.6 -21 Q-3.2 -25 -0.8 -25 L0.2 -1"/><circle cx="0" cy="4.4" r="1.2"/>',
  },
  'scissors-fine': {
    name: 'Fine scissors',
    desc: 'Small, sharp, fine-tipped scissors for delicate work (iris, tenotomy, Potts).',
    d: '<circle cx="-5" cy="18" r="4.5"/><circle cx="5" cy="18" r="4.5"/><path d="M-2.6 14 L0.8 -6 L1.8 -22"/><path d="M2.6 14 L-0.8 -6 L0.8 -22.4"/><circle cx="0" cy="-1.3" r="1"/>',
  },
  clamp: {
    name: 'Hemostat (Kelly, mosquito)',
    desc: 'Ring handles, a ratchet that locks, and serrated jaws to clamp vessels and tissue. Mosquitoes are the small ones.',
    d: '<circle cx="-5.5" cy="23" r="4.8"/><circle cx="5.5" cy="23" r="4.8"/><path d="M-2.8 19 L-1.3 -1 M2.8 19 L1.3 -1"/><path d="M-2.3 14 L2.3 14 M-2.1 11 L2.1 11"/><rect x="-2" y="-5.5" width="4" height="4.5" rx="0.8"/><path d="M-1.4 -5.5 Q-1.2 -18 2 -27 Q3 -28 2.7 -26.2 Q0.6 -17 1.4 -5.5"/><path d="M-0.9 -10 h1.8 M-0.6 -15 h1.6 M0 -20 h1.4"/>',
  },
  kocher: {
    name: 'Kocher clamp',
    desc: 'Straight, heavy clamp with teeth at the tip, for grasping tough tissue like fascia.',
    d: '<circle cx="-5.5" cy="23" r="4.8"/><circle cx="5.5" cy="23" r="4.8"/><path d="M-2.8 19 L-1.5 -1 M2.8 19 L1.5 -1"/><path d="M-2.3 14 L2.3 14 M-2.1 11 L2.1 11"/><rect x="-2.2" y="-5.5" width="4.4" height="4.5" rx="0.8"/><path d="M-1.6 -5.5 L-1.3 -26 L0 -28.4 L1.3 -26 L1.6 -5.5"/><path d="M-1.3 -26 L1.3 -26 M-1.4 -10 h2.8 M-1.4 -14 h2.8 M-1.35 -18 h2.7 M-1.3 -22 h2.6"/>',
  },
  allis: {
    name: 'Allis clamp',
    desc: 'Grasping clamp with short teeth across a wide tip, for holding tissue edges.',
    d: '<circle cx="-5.5" cy="23" r="4.8"/><circle cx="5.5" cy="23" r="4.8"/><path d="M-2.8 19 L-1.3 -1 M2.8 19 L1.3 -1"/><path d="M-2.3 14 L2.3 14 M-2.1 11 L2.1 11"/><rect x="-2" y="-5.5" width="4" height="4.5" rx="0.8"/><path d="M-1.2 -5.5 L-0.7 -20 L-3.4 -25 L3.4 -25 L0.7 -20 L1.2 -5.5"/><path d="M-3.4 -25 l0.85 1.1 l0.85 -1.1 l0.85 1.1 l0.85 -1.1 l0.85 1.1 l0.85 -1.1 l0.85 1.1 l0.85 -1.1"/>',
  },
  babcock: {
    name: 'Babcock clamp',
    desc: 'Rounded, open (fenestrated) jaws with no teeth, for gently holding bowel or tubes.',
    d: '<circle cx="-5.5" cy="23" r="4.8"/><circle cx="5.5" cy="23" r="4.8"/><path d="M-2.8 19 L-1.3 -1 M2.8 19 L1.3 -1"/><path d="M-2.3 14 L2.3 14 M-2.1 11 L2.1 11"/><rect x="-2" y="-5.5" width="4" height="4.5" rx="0.8"/><path d="M-1.2 -5.5 L-1 -19 Q-4.6 -21.5 -3.8 -25.6 Q0 -29.4 3.8 -25.6 Q4.6 -21.5 1 -19 L1.2 -5.5"/><path d="M-1.6 -22 Q0 -25.6 1.6 -22"/>',
  },
  'right-angle': {
    name: 'Right angle clamp',
    desc: 'Jaws bent 90°, for passing ties around vessels and dissecting behind structures.',
    d: '<circle cx="-5.5" cy="23" r="4.8"/><circle cx="5.5" cy="23" r="4.8"/><path d="M-2.8 19 L-1.3 -1 M2.8 19 L1.3 -1"/><path d="M-2.3 14 L2.3 14 M-2.1 11 L2.1 11"/><rect x="-2" y="-5.5" width="4" height="4.5" rx="0.8"/><path d="M-1.3 -5.5 L-1.3 -21 Q-1.3 -25.4 3 -25.4 L8.4 -25.4 L8.4 -22.8 L3.4 -22.8 Q1.3 -22.8 1.3 -20 L1.3 -5.5"/>',
  },
  forceps: {
    name: 'Tissue forceps (DeBakey)',
    desc: 'Long pick-ups with fine grooved tips that hold tissue gently without crushing it.',
    d: '<path d="M-1.2 28 Q-4 8 -3.4 -4 L-0.8 -28 M1.2 28 Q4 8 3.4 -4 L0.8 -28"/><path d="M-1.2 28 Q0 29.6 1.2 28 M-0.8 -28 L0.8 -28"/><path d="M-3.3 2 h2 M-3.5 6 h2 M-3.6 10 h2 M3.3 2 h-2 M3.5 6 h-2 M3.6 10 h-2"/><path d="M0 -26 L0 -18"/>',
  },
  adson: {
    name: 'Adson forceps',
    desc: 'Wide grip with narrow tips, often with teeth (1×2), for skin and small tissue.',
    d: '<path d="M-1.4 22 L-5 4 L-4.4 -4 L-0.7 -22 M1.4 22 L5 4 L4.4 -4 L0.7 -22"/><path d="M-1.4 22 Q0 24 1.4 22 M-0.7 -22 L0.7 -22 M0 -22 L0 -23.6"/><path d="M-4.6 0 h2.2 M-4.8 4 h2.4 M-4.6 8 h2.2 M4.6 0 h-2.2 M4.8 4 h-2.4 M4.6 8 h-2.2"/>',
  },
  'needle-driver': {
    name: 'Needle driver',
    desc: 'Ring handles with short, strong jaws that lock to hold a suture needle.',
    d: '<circle cx="-5.5" cy="22" r="4.8"/><circle cx="5.5" cy="22" r="4.8"/><path d="M-2.8 18 L-1.7 -3 M2.8 18 L1.7 -3"/><path d="M-2.4 13 L2.4 13 M-2.2 10 L2.2 10"/><rect x="-2.3" y="-7.5" width="4.6" height="4.6" rx="0.8"/><path d="M-2 -7.5 L-1.7 -17 Q0 -19.8 1.7 -17 L2 -7.5"/><path d="M-1.6 -10 L1.6 -14 M-1.6 -14 L1.6 -10"/>',
  },
  'towel-clip': {
    name: 'Towel clip (Backhaus)',
    desc: 'Small clamp with curved, sharp points that meet, for holding drapes in place. Count them: they’re easy to lose in the drapes.',
    d: '<circle cx="-5.5" cy="22" r="4.8"/><circle cx="5.5" cy="22" r="4.8"/><path d="M-2.8 18 L-1.3 2 M2.8 18 L1.3 2"/><path d="M-2.3 13 L2.3 13 M-2.1 10 L2.1 10"/><rect x="-2" y="-2.5" width="4" height="4.5" rx="0.8"/><path d="M-1.8 -2.2 Q-11 -8.6 -8.8 -16.6 Q-6.8 -23.6 0.2 -22.4 Q1.6 -22 1.2 -20.4 Q-1.8 -21.2 -4.6 -19.6 Q-8.2 -15.6 -5.6 -9.4 Q-4 -5.4 -0.2 -2.6 Z"/><path d="M 1.8 -2.2 Q 11 -8.6 8.8 -16.6 Q 6.8 -23.6 -0.2 -22.4 Q -1.6 -22 -1.2 -20.4 Q 1.8 -21.2 4.6 -19.6 Q 8.2 -15.6 5.6 -9.4 Q 4 -5.4 0.2 -2.6 Z"/>',
  },
  'sponge-forceps': {
    name: 'Sponge forceps (ring forceps)',
    desc: 'Long ring-handled forceps with oval, open jaws. Holds a folded sponge for the skin prep (a sponge stick) or for blotting deep in a wound. Sponges on a stick are counted.',
    d: '<circle cx="-5.5" cy="24.5" r="4.6"/><circle cx="5.5" cy="24.5" r="4.6"/><path d="M-2.8 20.6 L-1.3 -1 M2.8 20.6 L1.3 -1"/><path d="M-2.3 15 L2.3 15 M-2.1 12 L2.1 12"/><rect x="-2" y="-5.5" width="4" height="4.5" rx="0.8"/><path d="M-1.2 -5.5 L-1.4 -16.5 M1.2 -5.5 L1.4 -16.5"/><path d="M0 -29 Q-4.6 -29 -5.2 -23.4 Q-5.4 -18.4 -1.4 -16.5 M0 -29 Q4.6 -29 5.2 -23.4 Q5.4 -18.4 1.4 -16.5"/><path d="M0 -26.6 Q-2.6 -26.4 -2.8 -23 Q-2.8 -20 0 -19.4 Q2.8 -20 2.8 -23 Q2.6 -26.4 0 -26.6 M0 -26.6 L0 -19.4"/>',
  },
  'vascular-clamp': {
    name: 'Vascular clamp (Satinsky, DeBakey)',
    desc: 'Angled clamp with gentle, non-crushing teeth, to stop blood flow in a vessel without damaging it. A Satinsky can clamp just the side of a vessel.',
    d: '<circle cx="-5.5" cy="23" r="4.8"/><circle cx="5.5" cy="23" r="4.8"/><path d="M-2.8 19 L-1.3 -1 M2.8 19 L1.3 -1"/><path d="M-2.3 14 L2.3 14 M-2.1 11 L2.1 11"/><rect x="-2" y="-5.5" width="4" height="4.5" rx="0.8"/><path d="M-0.8 -5.5 L-0.8 -11 Q-0.8 -14 -3.6 -16.4 Q-8.6 -20.4 -6 -25.6 Q-3.4 -29.4 1.6 -26.4"/><path d="M0.8 -5.5 L0.8 -11.4 Q0.8 -15.2 -2.2 -17.8 Q-6.4 -21.2 -4.4 -24.8 Q-2.6 -27.6 1.2 -25.2"/>',
  },
  tenaculum: {
    name: 'Tenaculum (single-tooth)',
    desc: 'Long clamp with sharp, hooked tips, for grasping and steadying the cervix.',
    d: '<circle cx="-5.5" cy="24" r="4.6"/><circle cx="5.5" cy="24" r="4.6"/><path d="M-2.8 20 L-1.2 -1 M2.8 20 L1.2 -1"/><path d="M-2.3 15 L2.3 15 M-2.1 12 L2.1 12"/><rect x="-2" y="-5.5" width="4" height="4.5" rx="0.8"/><path d="M-1 -5.5 L-1.4 -25 Q-1.4 -28.6 1.8 -27.6"/><path d="M1 -5.5 L1.4 -25 Q1.4 -28.6 -1.8 -27.6"/>',
  },
  'bone-clamp': {
    name: 'Bone reduction clamp (Weber)',
    desc: 'Big clamp with pointed jaws that squeeze broken bone pieces back together and hold them while plates or screws go in.',
    d: '<path d="M-2 4 L-5.6 26 M2 4 L5.6 26"/><path d="M-4.6 19 L4.6 19"/><rect x="-2.6" y="-1" width="5.2" height="5.4" rx="1"/><path d="M-2.4 -0.6 Q-14.6 -8.8 -11 -19.6 Q-8.4 -27.4 0.2 -26.6 Q2 -26.2 1.6 -24.2 Q-2.6 -25 -6.6 -22.4 Q-10.6 -18 -7.6 -10.6 Q-5.6 -5 -0.4 -1.2 Z"/><path d="M 2.4 -0.6 Q 14.6 -8.8 11 -19.6 Q 8.4 -27.4 -0.2 -26.6 Q -2 -26.2 -1.6 -24.2 Q 2.6 -25 6.6 -22.4 Q 10.6 -18 7.6 -10.6 Q 5.6 -5 0.4 -1.2 Z"/>',
  },
  speculum: {
    name: 'Vaginal speculum (Graves)',
    desc: 'Opens the vagina so the cervix can be seen, for D&Cs, hysteroscopy and the prep. A weighted speculum holds the back wall down with a weight instead.',
    d: '<path d="M-0.8 5 L-5.4 -21.4 Q-5.8 -26.4 -1.6 -25.8 L1.2 5 Z"/><path d="M1.8 5 L4.8 -22.4 Q6.8 -26.4 8.6 -22.6 L3.8 5 Z"/><path d="M-1.6 3.2 L11.6 21.8 Q13.4 24 15.4 22.2 Q17 20.4 15.2 18.4 L2.8 1.6 Z"/><path d="M3.8 4 L4.6 12.6"/><circle cx="2.4" cy="6.4" r="1.3"/>',
  },
  dilators: {
    name: 'Dilators (Hegar, Pratt)',
    desc: 'Smooth metal rods in rising sizes, to open the cervix a little at a time. Urology uses sounds and dilators the same way. Keep them in size order.',
    d: '<rect x="-7.4" y="-26" width="2.4" height="50" rx="1.2"/><rect x="-2.4" y="-25" width="3.4" height="49" rx="1.7"/><rect x="3.2" y="-24" width="4.6" height="48" rx="2.3"/><path d="M-7.4 0 h2.4 M-2.4 0 h3.4 M3.2 0 h4.6"/>',
  },
  blade10: {
    name: '#10 blade',
    desc: 'Large curved belly for long skin incisions. Fits a #3 handle (the bigger #20-series blades fit a #4).',
    d: '<path d="M-3 -4 L-3 24 Q-3 27 0 27 Q3 27 3 24 L3 -4 Z"/><path d="M-3 12 h6 M-3 15 h6 M-3 18 h6 M-3 21 h6"/><path d="M-2.4 -4 L-2.4 -20 Q-2.4 -26 -0.6 -28.5 Q6 -20 5.4 -12 Q5 -6 2.4 -4"/>',
  },
  blade15: {
    name: '#15 blade',
    desc: 'Small curved belly for short, precise incisions. Fits a #3 handle.',
    d: '<path d="M-3 -4 L-3 24 Q-3 27 0 27 Q3 27 3 24 L3 -4 Z"/><path d="M-3 12 h6 M-3 15 h6 M-3 18 h6 M-3 21 h6"/><path d="M-2.2 -4 L-2.2 -14 Q-2.2 -18.5 -0.6 -20 Q4 -15 3.6 -9.5 Q3.2 -5.5 2.2 -4"/>',
  },
  blade11: {
    name: '#11 blade',
    desc: 'Pointed triangle for stab incisions: port sites, drains, arteriotomy. Fits a #3 handle.',
    d: '<path d="M-3 -4 L-3 24 Q-3 27 0 27 Q3 27 3 24 L3 -4 Z"/><path d="M-3 12 h6 M-3 15 h6 M-3 18 h6 M-3 21 h6"/><path d="M-2.2 -4 L-2.2 -26 L3.6 -10 Q3.4 -5.5 2.2 -4"/>',
  },
  retractor: {
    name: 'Army-Navy retractor',
    desc: 'Double-ended handheld retractor with two different blades, for shallow incisions.',
    d: '<path d="M-1.6 -20 L-1.6 20 M1.6 -21 L1.6 19"/><path d="M-1.6 -20 Q-1.6 -24.6 2.4 -24.6 L8.6 -24.6 L8.6 -21.4 L2.6 -21.4 Q1.6 -21.4 1.6 -21"/><path d="M1.6 19 Q1.6 23.6 -2 23.6 L-6.6 23.6 L-6.6 20.6 L-2.2 20.6 Q-1.6 20.6 -1.6 20"/>',
  },
  'retractor-wide': {
    name: 'Handheld retractor (Richardson, Deaver)',
    desc: 'A handle with a wide curved blade, for holding back the wall or organs in deep or large incisions.',
    d: '<path d="M-2 28 L-2 -8 M2 28 L2 -8 M-2 28 Q0 30 2 28"/><path d="M-2 20 h4 M-2 23 h4"/><path d="M-2 -8 Q-7 -10 -7 -16 L-7 -24 Q-7 -28 -3 -28 L3 -28 Q7 -28 7 -24 L7 -16 Q7 -10 2 -8"/><path d="M-4 -24 Q0 -26 4 -24"/>',
  },
  'self-retainer': {
    name: 'Self-retaining retractor',
    desc: 'Opens and locks by itself to hold the wound open (Weitlaner, Gelpi, Balfour, Bookwalter).',
    d: '<circle cx="-5.5" cy="23.5" r="4.2"/><circle cx="5.5" cy="23.5" r="4.2"/><path d="M-3.4 19.8 L2.8 -2 L5 -14 M3.4 19.8 L-2.8 -2 L-5 -14"/><path d="M-6.2 12 Q0 8.6 6.2 12"/><path d="M-3 10.4 l0.6 1.4 M0 9.7 l0 1.5 M3 10.4 l-0.6 1.4"/><path d="M5 -14 L8.6 -18.4 M5 -14 L6.2 -20 M5 -14 L3.4 -19.4 M-5 -14 L-8.6 -18.4 M-5 -14 L-6.2 -20 M-5 -14 L-3.4 -19.4"/><circle cx="0" cy="3.2" r="1"/>',
  },
  suction: {
    name: 'Suction tip (Yankauer, Frazier)',
    desc: 'Yankauer: wide bulb tip for clearing the field. Frazier: thin tip with a thumb hole for fine work.',
    d: '<path d="M-2.2 28 L-2.2 4 Q-2.2 -2 1 -8 L3.6 -21 M2.2 28 L2.2 4 Q2.2 -0.5 4.4 -5 L7 -20.4"/><circle cx="6" cy="-23.6" r="3.2"/><path d="M-2.2 16 h4.4 M-2.2 19.5 h4.4 M-2.2 23 h4.4"/>',
  },
  'bulb-syringe': {
    name: 'Bulb syringe',
    desc: 'Squeeze bulb with a long tip, for irrigating the wound, and for suctioning a newborn’s mouth and nose at a C-section.',
    d: '<path d="M-7 14 Q-9.5 26 0 27 Q9.5 26 7 14 Q6 6.4 2.2 4.6 L-2.2 4.6 Q-6 6.4 -7 14 Z"/><path d="M-2.2 4.6 L-1.1 -26 Q0 -27.6 1.1 -26 L2.2 4.6 Z"/><path d="M-2.6 2.4 h5.2"/>',
  },
  bovie: {
    name: 'Bovie pencil',
    desc: 'Monopolar cautery pencil. On most pencils the yellow button cuts and the blue button coagulates.',
    d: '<path d="M-3 -10 L-3 24 Q-3 27 0 27 Q3 27 3 24 L3 -10 Q2 -15 0 -15 Q-2 -15 -3 -10 Z"/><rect x="-1.5" y="-7" width="3" height="4" rx="1"/><rect x="-1.5" y="-1" width="3" height="4" rx="1"/><path d="M-0.6 -15 L-0.6 -27 Q0 -28.4 0.6 -27 L0.6 -15"/><path d="M0 27 Q1.6 30.4 6 30.6"/>',
  },
  lap: {
    name: 'Laparoscopic instrument',
    desc: 'A long thin shaft through a port, with a handle that opens and closes the jaws (graspers, dissectors, clip appliers, energy devices).',
    d: '<path d="M-0.9 -22 L-0.9 10 M0.9 -22 L0.9 10"/><path d="M-0.9 -22 L-2.6 -28.2 M0.9 -22 L2.6 -28.2"/><circle cx="0" cy="12.4" r="2.6"/><path d="M-1.8 14.6 L-3.8 26 Q-4 28.4 -1.6 28.4 L-0.4 28.4"/><path d="M1.8 14.6 L4.6 24.2"/><circle cx="5.6" cy="26.6" r="2.3"/>',
  },
  trocar: {
    name: 'Trocar and port',
    desc: 'The doorway for scopes and instruments in laparoscopy. Sized in millimeters (5, 8, 12).',
    d: '<path d="M-2.6 -18 L-2.6 12 M2.6 -18 L2.6 12 M-2.6 -18 L0 -25 L2.6 -18"/><rect x="-6" y="12" width="12" height="9" rx="2"/><path d="M6 15.5 L10 15.5 M10 14 L10 17"/><rect x="-3.4" y="21" width="6.8" height="4.4" rx="1.6"/>',
  },
  scope: {
    name: 'Scope',
    desc: 'Rigid camera telescope with a light post. Check the angle (0° or 30°) and the size.',
    d: '<path d="M-1.4 -28 L-1.4 12 M1.4 -26.6 L1.4 12 M-1.4 -28 L1.4 -26.6"/><path d="M-3.2 12 L-3.2 19 L-5.4 24 L5.4 24 L3.2 19 L3.2 12 Z"/><path d="M3.2 15 L8.4 15 M8.4 13.4 L8.4 16.6"/>',
  },
  stapler: {
    name: 'Stapler',
    desc: 'Fires rows of staples and cuts between them in one squeeze. Check the load color and length before passing it.',
    d: '<path d="M-1.8 -28 L-1.8 8 M1.8 -28 L1.8 8 M-1.8 -28 L1.8 -28 M-1.8 -20 L1.8 -20"/><path d="M-4.4 8 L4.4 8 L5.4 16 L1.4 28 L-4.2 28 Z"/><path d="M5.4 16 Q9.4 20 7.4 26"/>',
  },
  rongeur: {
    name: 'Rongeur',
    desc: 'Biting instrument for taking small pieces of bone (Kerrison, Leksell, pituitary).',
    d: '<path d="M-1.2 -25 L-1.2 6 M1.2 -27 L1.2 6"/><path d="M-1.2 -25 Q-1.2 -28.6 1.2 -28.6 L3 -28.6 L3 -27 L1.2 -27"/><path d="M-1.2 6 L-5 26 Q-5.4 28.6 -3 28.6"/><path d="M1.2 6 L5 22 Q5.6 25 7.6 24"/><path d="M-2.6 14 Q0.4 15.6 3.2 14"/>',
  },
  elevator: {
    name: 'Elevator',
    desc: 'A flat, blunt blade to lift tissue off bone or peel layers apart (Freer, Cobb, Penfield).',
    d: '<path d="M-2 28 L-2 0 M2 28 L2 0 M-2 28 Q0 30 2 28"/><path d="M-2 14 h4 M-2 17 h4 M-2 20 h4"/><path d="M-2 0 L-0.8 -12 M2 0 L0.8 -12"/><path d="M-0.8 -12 Q-3 -16 -3 -22 Q-3 -27 0 -27 Q3 -27 3 -22 Q3 -16 0.8 -12"/>',
  },
  curette: {
    name: 'Curette',
    desc: 'A handle with a small sharp cup on the end, to scrape out tissue or bone.',
    d: '<path d="M-2 28 L-2 0 M2 28 L2 0 M-2 28 Q0 30 2 28"/><path d="M-2 14 h4 M-2 17 h4 M-2 20 h4"/><path d="M-2 0 L-0.6 -4 L-0.6 -22 M2 0 L0.6 -4 L0.6 -22"/><path d="M-0.6 -22 Q-3.2 -23 -3.2 -25.6 Q-3.2 -28.4 0 -28.4 Q3.2 -28.4 3.2 -25.6 Q3.2 -23 0.6 -22"/><path d="M-1.6 -25.6 Q0 -27 1.6 -25.6"/>',
  },
  mallet: {
    name: 'Mallet',
    desc: 'For tapping osteotomes, impactors and implants into place.',
    d: '<path d="M-1.4 28 L-1.4 -14 M1.4 28 L1.4 -14 M-1.4 28 L1.4 28"/><rect x="-9" y="-24" width="18" height="10" rx="2"/><path d="M-1.4 18 h2.8 M-1.4 21 h2.8 M-1.4 24 h2.8"/>',
  },
  power: {
    name: 'Power drill or saw',
    desc: 'Battery-powered drill or saw. Check the battery, the attachment and the bit or blade size.',
    d: '<path d="M-6 -6 L6 -6 L6 6 L2.4 6 L3.2 22 Q3.4 25 1 25 L-2 25 Q-4 25 -3.6 22 L-3 6 L-6 6 Z"/><path d="M-2 -6 L-2 -10.4 L2 -10.4 L2 -6 M0 -10.4 L0 -27"/><path d="M2.6 8 Q5 10 3 12.6"/><rect x="-4.4" y="22" width="8" height="6" rx="1.4"/>',
  },
  hook: {
    name: 'Skin hook',
    desc: 'A fine hook to lift skin edges without crushing them.',
    d: '<path d="M-1.6 28 L-1.6 2 M1.6 28 L1.6 2 M-1.6 28 Q0 29.6 1.6 28 M-1.6 2 L1.6 2"/><path d="M0 2 L0 -22 Q0 -27 4 -27 Q6.2 -27 6.2 -24.6"/><path d="M-1.6 14 h3.2 M-1.6 17 h3.2 M-1.6 20 h3.2"/>',
  },
  marker: {
    name: 'Marking pen and ruler',
    desc: 'Sterile skin marker and paper ruler, for drawing the incision before the cut. Mark first, then the time out confirms the site.',
    d: '<path d="M-6.6 -12 L-6.6 22 Q-6.6 25 -4.1 25 Q-1.6 25 -1.6 22 L-1.6 -12 Z"/><path d="M-6.6 -12 L-5.1 -20 L-3.1 -20 L-1.6 -12 Z"/><path d="M-4.7 -20 L-4.1 -24.8 L-3.5 -20"/><path d="M-1.6 15 L0 15 L0 3"/><rect x="2.4" y="-25" width="6.6" height="50" rx="0.8"/><path d="M2.4 -21 h3 M2.4 -17 h1.8 M2.4 -13 h3 M2.4 -9 h1.8 M2.4 -5 h3 M2.4 -1 h1.8 M2.4 3 h3 M2.4 7 h1.8 M2.4 11 h3 M2.4 15 h1.8 M2.4 19 h3"/>',
  },
};

// Name on the card → which drawing. First match wins; anything else gets no picture rather than a wrong one.
const RULES = [
  [/satinsky|vascular clamp|aortic clamp|bulldog|debakey clamp|cooley|glover|herrick|fogarty clamp|potts clamp/, 'vascular-clamp'],
  [/tenaculum|single[\s-]?tooth/, 'tenaculum'],
  [/reduction clamp|bone clamp|bone[\s-]holding|\bweber\b|verbrugge|lowman|\blane (clamp|bone)|\bkern\b/, 'bone-clamp'],
  [/^(?!.*\b(lid|eye|ear|nasal|killian|vienna|eyelid)\b).*(speculum|specula\b|graves|pederson|auvard)/, 'speculum'],
  [/\bdilators?\b|\bhegar|\bpratt\b|\bhank\b|uterine sound|van buren|\bsounds\b/, 'dilators'],
  [/towel (clip|clamp)|backhaus|\bjones clamp/, 'towel-clip'],
  [/sponge (stick|forceps|holder)|ring forceps|foerster|forester/, 'sponge-forceps'],
  [/bulb syringe|asepto|irrigation syringe|toomey/, 'bulb-syringe'],
  [/marking pen|skin marker|surgical marker|\bmarker\b/, 'marker'],
  [/\bmayo\b.*scissor|scissor.*\bmayo\b/, 'scissors-mayo'],
  [/\b(iris|tenotomy|potts|stevens|westcott|castroviejo scissor)/, 'scissors-fine'],
  [/scissor|\bmetz/, 'scissors'],
  [/needle (driver|holder)|mayo-hegar|castroviejo/, 'needle-driver'],
  [/\bkocher|\bochsner/, 'kocher'],
  [/\ballis\b/, 'allis'],
  [/\bbabcock/, 'babcock'],
  [/right[\s-]?angle|\bmixter/, 'right-angle'],
  [/weitlaner|gelpi|balfour|bookwalter|sternal retractor|rib spreader|finochietto|self[\s-]?retain|o'?sullivan|beckman|adson cerebellar/, 'self-retainer'],
  [/army[\s-]?navy|\bsenn\b|ragnell|vein retractor/, 'retractor'],
  [/richardson|deaver|bladder blade|hohmann|malleable|harrington|nathanson|liver retractor|sweetheart|\bretractor/, 'retractor-wide'],
  [/suction|yankauer|frazier|\bpoole/, 'suction'],
  [/bovie|cautery pencil|electrocautery pencil|\bpencil\b/, 'bovie'],
  [/\badson\b/, 'adson'],
  [/kelly|mosquito|hemostat|\bcrile|\bpean|\bclamps?\b/, 'clamp'],
  [/arthroscopic probe|nerve hook/, 'hook'],
  [/maryland|grasper|clip applier|ligasure|harmonic|enseal|thunderbeat|l[\s-]?hook|hook cautery|endoscopic scissor|lap scissor|endo ?catch|suture passer/, 'lap'],
  [/trocar|veress|hasson|\bports?\b/, 'trocar'],
  [/laparoscope|arthroscope|cystoscope|ureteroscope|thoracoscope|hysteroscope|resectoscope|endoscopes?\b|\bscopes?\b/, 'scope'],
  [/stapler|\bgia\b|staple/, 'stapler'],
  [/rongeur|kerrison|pituitary|leksell|biters?\b|punch/, 'rongeur'],
  [/curette/, 'curette'],
  [/elevator|penfield|\bfreer|\bcobb|osteotome|chisel|spatula/, 'elevator'],
  [/mallet|hammer|impactor/, 'mallet'],
  [/\bdrill|\bsaw\b|sagittal|reamer|craniotome|shaver|microdebrider|\bdriver\b|\bburs?\b/, 'power'],
  [/forceps|debakey|pick[\s-]?ups?|\bbipolar|russian|bonney|cushing/, 'forceps'],
  [/skin hooks?|\bhooks?\b/, 'hook'],
];
export function artKey(name) {
  const n = String(name || '').toLowerCase();
  // Blades: the first size named decides ("#10 and #15 blades" shows a #10).
  if (/\bblades?\b|scalpel|knife|keratome/.test(n) && !/bladder/.test(n)) {
    const size = (n.match(/#?\b(10|11|15|20|21|22)\b/) || [])[1];
    return size === '11' || /keratome/.test(n) ? 'blade11' : size === '15' ? 'blade15' : 'blade10';
  }
  for (const [re, key] of RULES) if (re.test(n)) return key;
  return null;
}
export function artInfo(key) { return A[key] || null; }
// A mark is a path made only of short single strokes: serrations, ratchet teeth, grooves.
function isMark(d) {
  return d.trim().split(/(?=M)/).every(sp => {
    const m = sp.match(/^M\s*(-?[\d.]+)[ ,]+(-?[\d.]+)\s*([hvlL])\s*(-?[\d.]+)(?:[ ,]+(-?[\d.]+))?\s*$/);
    if (!m) return false;
    const [, x, y, c, a, b] = m;
    let dx = 0, dy = 0;
    if (c === 'h') dx = +a; else if (c === 'v') dy = +a; else if (c === 'l') { dx = +a; dy = +b; } else { dx = +a - +x; dy = +b - +y; }
    return Math.hypot(dx, dy) <= 5.2;
  });
}
// A solid part: a path that closes (or comes back near its start), like a blade or a jaw.
function isSolid(d) {
  if (/[zZ]/.test(d)) return true;
  if ((d.match(/M/g) || []).length > 1) return false;
  const nums = (d.match(/-?[\d.]+/g) || []).map(Number);
  if (nums.length < 4) return false;
  return /[LQC][^A-Za-z]*$/.test(d) && Math.hypot(nums[nums.length - 2] - nums[0], nums[nums.length - 1] - nums[1]) <= 6;
}
const LAYERS = {};
function layers(key) {
  if (LAYERS[key]) return LAYERS[key];
  const body = [], marks = [];
  for (let e of A[key].d.match(/<(path|circle|rect)\b[^>]*\/>/g) || []) {
    const d = (e.match(/\bd="([^"]*)"/) || [])[1];
    const r = Number((e.match(/\br="([^"]*)"/) || [])[1] || 99);
    if ((d && isMark(d)) || r < 2) { marks.push(e); continue; }
    if (e.startsWith('<rect') || (d && isSolid(d))) e = e.replace(/^<(\w+)/, '<$1 class="solid"');
    body.push(e);
  }
  return (LAYERS[key] = { body: body.join(''), marks: marks.join('') });
}
let gradN = 0;
// The drawing as SVG markup (our own shapes, nothing from the card goes in it).
export function artSvg(key, label) {
  const a = A[key];
  if (!a) return '';
  const { body, marks } = layers(key);
  const id = 'ia-steel-' + (++gradN);   // its own gradient, so a hidden copy never blanks a visible one
  return '<svg viewBox="-32 -32 64 64" class="ia-svg" fill="none" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="' +
    String(label || a.name).replace(/[<>&"]/g, '') + '">' +
    '<defs><linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="-22" y1="-22" x2="22" y2="22">' +
    '<stop offset="0" stop-color="#F7F9FC"/><stop offset=".35" stop-color="#C3CBD6"/><stop offset=".55" stop-color="#EEF2F7"/><stop offset="1" stop-color="#8E99A8"/>' +
    '</linearGradient></defs><g transform="rotate(45)">' +
    '<g class="ia-shadow" transform="translate(1.1 1.1)">' + body + '</g>' +
    '<g class="ia-edge">' + body + '</g>' +
    '<g class="ia-metal" stroke="url(#' + id + ')" fill="url(#' + id + ')">' + body + '</g>' +
    '<g class="ia-shine" transform="translate(-0.35 -0.35)">' + body + '</g>' +
    '<g class="ia-marks">' + marks + '</g></g></svg>';
}
export const ART_KEYS = Object.keys(A);
// The guide, the way the OR works: the basics every case uses, then each specialty's extras.
const GROUP_LIST = [
  ['Every case', 'The basic set. Almost every open case starts with these.', ['blade10', 'blade15', 'bovie', 'adson', 'forceps', 'scissors', 'scissors-mayo', 'clamp', 'needle-driver', 'retractor', 'suction', 'towel-clip', 'sponge-forceps', 'marker']],
  ['General surgery', 'Extras for open belly cases.', ['kocher', 'allis', 'babcock', 'right-angle', 'retractor-wide', 'self-retainer', 'stapler']],
  ['Laparoscopy', 'Extras for lap and robotic cases.', ['scope', 'trocar', 'lap', 'stapler', 'blade11']],
  ['Ortho', 'Extras for bones and joints.', ['power', 'mallet', 'bone-clamp', 'rongeur', 'elevator', 'curette', 'retractor-wide']],
  ['Spine and neuro', 'Extras for the spine and brain.', ['rongeur', 'elevator', 'curette', 'power', 'self-retainer', 'scissors-fine']],
  ['OB and GYN', 'Extras for C-sections, D&Cs and the uterus.', ['speculum', 'tenaculum', 'dilators', 'curette', 'bulb-syringe', 'retractor-wide']],
  ['Vascular and heart', 'Extras for vessels and the chest.', ['vascular-clamp', 'scissors-fine', 'right-angle', 'self-retainer', 'power']],
  ['Plastics, hand and ENT', 'Extras for small, fine work.', ['blade15', 'scissors-fine', 'hook', 'adson', 'marker', 'elevator']],
];
export const ART_GROUPS = (() => {
  const used = new Set(GROUP_LIST.flatMap(g => g[2]));
  const rest = ART_KEYS.filter(k => !used.has(k));
  return GROUP_LIST.concat(rest.length ? [['More', '', rest]] : []).map(([title, note, keys]) => ({ title, note, keys: keys.filter(k => A[k]) }));
})();
