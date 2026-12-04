# OR Ready

Surgeon preference cards for OR nurses and surgical techs.

Open it on your phone: **https://seddermeche.github.io/or-ready/**

## Put it on your home screen

- **iPhone:** open the link in Safari, tap Share (it may be under •••), then **Add to Home Screen**.
- **Android:** open the link in Chrome and tap **Install**, or use the menu and choose **Add to Home screen**.

It gets its own icon, opens full screen, and works without signal. If OR Ready was already on your home screen, remove it and add it again to get the new navy icon.

## What's in a card

- **Surgeon:** name, specialty, hospital, dominant hand, side of the table, pace, how they communicate, glove size and brand, gown, room temperature, lighting, music, work style, time-out habits.
- **Private to you:** temper face, personal tips, small talk (hobbies, favorite food and coffee, pets and the pet's name) and case check-ins. These never leave your phone and never print.
- **Case check-ins:** after a case, tap **Case done? Log how … was** at the bottom of the procedure card (or **Log a case** on the surgeon's page) and answer a few taps: mood (the five faces), patience, how they handle something late or missing, and how much they talk. Every answer is optional. Their pattern shows on the surgeon's page only after 3 logged cases, so one good or bad day doesn't decide it, and it uses the last 20 cases: **Usually** when one answer came up at least 60% of the time, **Often** when it's the clear leader at 40% or more, otherwise **Varies**, always with the count (for example "Usually calm · 6 of 8 cases"). If you haven't picked a face for the surgeon, the pattern's mood becomes their face; if your face disagrees with the pattern, the page offers to update it. **See all** lists the cases and lets you delete one logged by mistake. Check-ins are not part of the change history.
- **Procedure cards:** approach (open, laparoscopic, robotic…), robot or navigation, positioning, skin prep, dressings, trays, must-have instruments, items to hold, implants and vendor (company, system, sizes, rep, loaners, cement), equipment and settings (power, C-arm, tourniquet, Bovie, machines), sutures, medications, specimen handling, a count note, setup photos and notes. Each setup photo can be labeled (Back table, Mayo stand, Room setup, Positioning, Equipment, Other); the label shows on the photo and prints under it.
- **Standard cards:** 39 common procedures across every specialty (general, colorectal, bariatric, breast, joints, sports, fracture, hand, foot & ankle, spine, neuro, OB, GYN, urology, ENT, oral surgery, vascular, cardiac, thoracic, plastics, eye) come pre-filled as a starting point. Change only what the surgeon does differently, and always check against your hospital's own card.
- **Smart suggestions:** each card works out its kind of surgery from the procedure name, the standard card it started from, the approach and the surgeon's specialty. Tap-to-add lists show only items that fit (tap **Show all** for everything), and the app warns when something from another kind of surgery is on the card, like knee implants on a lap chole.
- **Hospital list:** the Hospital field knows 267 New Jersey and New York hospitals. Type a few letters, like "Mount Sinai" or "Hackensack", and pick the exact campus; each one shows its area and health system. Nicknames work too (HUMC, NYP, HSS, LIJ). Anything not on the list can still be typed in.
- **Surgeon list:** built-in surgeon names (name and specialty only) for every New Jersey hospital that reports its doctors to Medicare (68 hospitals) and the major New York City hospitals (NewYork-Presbyterian, Mount Sinai, NYU Langone, HSS, Lenox Hill, Memorial Sloan Kettering, Bellevue, Montefiore, Maimonides, LIJ, Staten Island University and Richmond University), 102 hospitals in all, with more of New York to come. Tap **Add from the hospital surgeon list**, find the hospital and tap **Add** for the surgeons you work with, then fill in their preferences. Typing a name in **Add surgeon** suggests surgeons from your hospitals' lists. Each hospital's list downloads the first time it's opened and then works offline. The names come from Medicare's public data: the hospitals each clinician lists (Facility Affiliation Data, data.cms.gov) and each one's specialty (NPI Registry). Surgeons who don't list a hospital with Medicare won't show up, so anyone missing can still be added by hand. Some health systems report several campuses to Medicare as one hospital (St. Joseph's Paterson and Wayne, for example); those campuses share one list, and the app says so.
- **Say what changed:** on a surgeon's page or a procedure card, tap **Say what changed** and talk (or tap the 🎤 on the keyboard, or type): "Gloves seven and a half, 3-0 Vicryl on an SH, room cold, LigaSure instead of Harmonic, no more clip applier." The app lists each change it found (glove size and brand, double gloving, gown, hand, side, pace, hand signals, room temperature, music, lighting, sutures with needles, anything on the built-in lists to add or take off, cement, robot, power, Bovie settings, tourniquet pressure, implant company and system, rep phone and "rep must be in the room", approach). Untick anything it got wrong, then Save; the changes go into the change history like any edit. Nothing leaves the phone except the speech itself, which the phone's own speech recognition handles.
- **Share a card:** **Share card** at the bottom of a procedure card shows a QR code and **Send link** / **Copy link**. The whole card travels inside the link, so no account or server is needed. Another nurse scans the code with her camera or taps the link, and OR Ready offers to add the card (with the surgeon, if she doesn't have them yet; if she does, only the blanks are filled in). On iPhone, links open in Safari, so someone using OR Ready from the home screen taps **Copy** there, then in the app goes to **Menu → Add from a link** and pastes it. Only the clinical card is shared: the temper face, private tips, small talk, case check-ins, time-out rating, photos and change history stay on the phone. The QR code is made on the phone with qrcode-generator (MIT, `vendor/`).
- **My cases:** **Menu → My cases** (or **My cases** on the home screen) lines up a day's cases the night before: pick each card, the time and the room. Cases sort by time and can be reordered or removed. Today's cases (or tomorrow's) show at the top of the home screen. Opening a case shows a bar with "Today · Case 2 of 5 · 8:30 AM · OR 4" and arrows to the case before and after. Never put patient names or details here: just the card, the time and the room. Cases more than two weeks old are cleared automatically, and they aren't part of backups.
- **Pull list for the day:** on **My cases**, **Pull list for the day** puts every case's trays, loaner trays, implants and reps, instruments, sutures, meds, machines and equipment (C-arm, tourniquet, power) in one list. Anything that comes up in more than one case shows once with **×2** and the case numbers. Pick a room to see only its cases. Ticks are kept on the phone for that day, so a pull that gets interrupted picks up where it stopped; **Start over** clears them. Items to have in the room come last, marked "don't open", and anything that usually goes unused on that card is tagged **Often not used: keep it closed**.
- **Send to my team:** whoever makes the assignments (the charge nurse or a circulator) lines up the day in **My cases**, taps **Send to my team**, picks a room or all rooms, and taps **Send link** to text it. The message lists each case (time, room, procedure, surgeon), and the link carries the cases with each card. The nurse taps the link, sees who sent it and which cards she already has, and taps **Put … cases in My cases** (replacing her list for that day, or adding to it). Cards she doesn't have are added to her surgeons; cards she has stay as they are. Short days also show a QR code to scan in the huddle. Only each case's time, room and clinical card go in the link: no patient names or details, and no temper faces, private tips, small talk, check-ins or photos. No server or account is involved.
- **Opened, not used:** after a case, tap **Anything opened and not used?** at the bottom of the procedure card and tick what was opened but went unused (trays, instruments, sutures, meds). Nothing ticked means everything was used. When an item goes unused in 3 of the last 4 logged cases, the card shows a tip at the top: **Move to hold** moves it to "Have in the room" (recorded in the change history), and **Keep it** leaves the card as it is until it goes unused 3 more times. The log stays on the phone: it isn't shared, printed or listed in changes.
- **Scrub or circulator:** every procedure card has a **Show for: Everyone · Scrub · Circulator** switch, remembered on the phone. Scrub leaves out the equipment settings, positioning and skin prep, and shows the back table and Mayo stand photos. Circulator adds the surgeon's room (temperature, lighting, music) and shows the room setup and positioning photos. Photos without a label show for both.
- **Instrument pictures:** instruments on a card (and items to hold in the room) show a small line drawing when OR Ready knows the instrument: scissors (Metzenbaum, Mayo, fine), hemostats, Kocher, Allis, Babcock, right angle, DeBakey and Adson forceps, needle driver, #10/#15/#11 blades, Army-Navy, wide and self-retaining retractors, suction tips, Bovie pencil, laparoscopic instruments, trocars, scopes, staplers, rongeurs, elevators, curettes, mallet, power tools and skin hooks. Tap a drawing for a bigger one and a line on what it's for. **Menu → Instrument pictures** shows them all. They're simple drawings, not to scale.
- **Change history:** every saved edit is recorded on the card: what changed (old → new), when, and who changed it. Set your name once in **Settings → Your name on changes**. A card changed in the last two weeks is flagged in pink at the top, with an **Updated** tag in the lists. **See all changes** lists everything for a surgeon or a card, and the newest change can be undone. **Menu → Recent changes** shows every change, newest first. Temper faces and private tips are never recorded.
- **Menu:** the ☰ button on the home screen opens a side menu: all cards, My cases, recent changes, add a surgeon, hospital surgeon lists, add from a link (a card or cases another nurse sent), instrument pictures, your hospitals, your name, backup and install.
- **Works without signal:** cards, photos, the app itself and every hospital surgeon list you've opened are saved on the phone. Opened surgeon lists are kept through app updates and refresh in the background when there's signal. Home shows **Offline** when there's no signal.
- **Print a card:** tap the printer on any procedure card for a clean copy on regular letter paper, with checkboxes for pulling trays and supplies. **Save as PDF** makes a file to email or print later. On the iPhone home-screen app, Print opens the share menu with the PDF; tap Print there. The temper face, private tips and time-out rating are never printed.

## Where the cards are saved

Cards, photos and each card's change history are saved on the phone only, in the browser's storage. Nothing is sent to a server. Use **Settings → Back up now** to save a backup file, and **Restore** to bring cards to a new phone.

Never put patient information in OR Ready.

## How the code is organized

| File | What it does |
| --- | --- |
| `index.html` | The page the phone opens |
| `styles.css` | Colors (navy with a pink accent), fonts and layout, light and dark |
| `app.js` | Screens, forms, search, backup |
| `db.js` | Saving to the phone (IndexedDB) |
| `catalog.js` | Built-in lists: vendors, trays, instruments, standard cards, each tagged by kind of surgery |
| `smart.js` | Smart suggestions: what kind of surgery a card is, what fits, what looks out of place |
| `print.js` | Printing: the paper version of a procedure card, and the PDF |
| `art.js` | Instrument pictures: the line drawings, what each is for, and which instrument names get which drawing |
| `voice.js` | Say what changed: reading a spoken or typed update and turning it into card changes |
| `share.js` | Sharing: packing a card, or a day's cases for Send to my team, into a link (compressed), and reading one back safely |
| `history.js` | Change history: comparing two versions of a card, the words for each change, undo |
| `instruments.svg` | The faint instrument outlines (scissors, clamps, scalpel…) behind the screens |
| `hospitals.js` | New Jersey and New York hospitals, and the search behind the Hospital field |
| `data/surgeons/` | Surgeon names: `index.json` says which hospitals have a list, and each hospital has its own file, loaded when opened and then saved for offline use. Built on the `data-build` branch by `scripts/build_surgeons.py` from Medicare's public data |
| `vendor/jspdf.umd.min.js` | jsPDF 2.5.1, used to make the PDF (MIT license, see `vendor/`) |
| `vendor/qrcode-generator.js` | qrcode-generator 1.4.4 by Kazuhiko Arase, draws the share QR code (MIT license, see `vendor/`) |
| `sw.js` | Offline support. Bump `VERSION` after every change. Opened surgeon lists live in their own cache so updates keep them |
| `manifest.webmanifest` | App name and icons for the home screen |

There is no build step. Edit a file, push to GitHub, and the site updates in a minute or two.

Fonts: Archivo and Atkinson Hyperlegible, under the SIL Open Font License (see `fonts/`).
