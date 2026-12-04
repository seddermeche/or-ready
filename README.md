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
- **Change history:** every saved edit is recorded on the card: what changed (old → new), when, and who changed it. Set your name once in **Settings → Your name on changes**. A card changed in the last two weeks is flagged in pink at the top, with an **Updated** tag in the lists. **See all changes** lists everything for a surgeon or a card, and the newest change can be undone. **Menu → Recent changes** shows every change, newest first. Temper faces and private tips are never recorded.
- **Menu:** the ☰ button on the home screen opens a side menu: all cards, recent changes, add a surgeon, hospital surgeon lists, your hospitals, your name, backup and install.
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
| `history.js` | Change history: comparing two versions of a card, the words for each change, undo |
| `instruments.svg` | The faint instrument outlines (scissors, clamps, scalpel…) behind the screens |
| `hospitals.js` | New Jersey and New York hospitals, and the search behind the Hospital field |
| `data/surgeons/` | Surgeon names: `index.json` says which hospitals have a list, and each hospital has its own file, loaded when opened and then saved for offline use. Built on the `data-build` branch by `scripts/build_surgeons.py` from Medicare's public data |
| `vendor/jspdf.umd.min.js` | jsPDF 2.5.1, used to make the PDF (MIT license, see `vendor/`) |
| `sw.js` | Offline support. Bump `VERSION` after every change. Opened surgeon lists live in their own cache so updates keep them |
| `manifest.webmanifest` | App name and icons for the home screen |

There is no build step. Edit a file, push to GitHub, and the site updates in a minute or two.

Fonts: Archivo and Atkinson Hyperlegible, under the SIL Open Font License (see `fonts/`).
