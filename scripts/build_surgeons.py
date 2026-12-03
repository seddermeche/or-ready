#!/usr/bin/env python3
"""Build OR Ready's surgeon name list from Medicare's public data (CMS Care Compare).

Reads two public CMS files:
  - Facility Affiliation Data: which clinicians list which hospital
  - Doctors and Clinicians National Downloadable File: each clinician's specialty
Keeps only surgeons affiliated with the hospitals below and writes data/surgeons.json
with name, credential, specialty and hospital. No addresses or phone numbers.

Runs on GitHub (see .github/workflows/surgeons.yml). Re-run it to refresh the list.
"""
import csv
import datetime
import io
import json
import re
import sys
import time
import urllib.request

META = 'https://data.cms.gov/provider-data/api/1/metastore/schemas/dataset/items'
AFFILIATION = '27ea-46a8'
CLINICIANS = 'mj5m-pzi6'

# Medicare hospital ID (CCN) -> OR Ready hospital id (see hospitals.js)
HOSPITALS = {
    '310040': 'nj-hoboken-university-hospital',
    '310025': 'nj-bayonne-university-hospital',
    '310118': 'nj-secaucus-university-hospital',
    '310074': 'nj-jersey-city-medical-center',
    '310003': 'nj-palisades-medical-center',
}

# Medicare specialty -> OR Ready specialty. Only surgeons are kept.
SURGICAL = {
    'GENERAL SURGERY': 'General Surgery',
    'COLORECTAL SURGERY (PROCTOLOGY)': 'Colorectal',
    'SURGICAL ONCOLOGY': 'Surgical Oncology',
    'PEDIATRIC SURGERY': 'Pediatric Surgery',
    'ORTHOPEDIC SURGERY': 'Orthopedics',
    'HAND SURGERY': 'Hand',
    'PODIATRY': 'Podiatry',
    'NEUROSURGERY': 'Neurosurgery',
    'OBSTETRICS/GYNECOLOGY': 'OB/GYN',
    'GYNECOLOGICAL ONCOLOGY': 'Gynecologic Oncology',
    'UROLOGY': 'Urology',
    'OTOLARYNGOLOGY': 'ENT',
    'ORAL SURGERY (DENTIST ONLY)': 'Oral & Maxillofacial',
    'MAXILLOFACIAL SURGERY': 'Oral & Maxillofacial',
    'VASCULAR SURGERY': 'Vascular',
    'CARDIAC SURGERY': 'Cardiac',
    'THORACIC SURGERY': 'Thoracic',
    'PLASTIC AND RECONSTRUCTIVE SURGERY': 'Plastics',
    'OPHTHALMOLOGY': 'Ophthalmology',
}


def get_json(url):
    for attempt in range(5):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'or-ready-data-build'})
            with urllib.request.urlopen(req, timeout=120) as r:
                return json.load(r)
        except Exception as e:  # retry slow or busy responses
            print('retry', attempt + 1, url, e, file=sys.stderr)
            time.sleep(5 * (attempt + 1))
    raise SystemExit('Could not read ' + url)


def csv_url(dataset_id, title_hint):
    """The CSV download link for a CMS dataset, found by id or, failing that, by title."""
    try:
        item = get_json(META + '/' + dataset_id)
    except SystemExit:
        item = None
    if not item or not item.get('distribution'):
        for it in get_json(META):
            if title_hint.lower() in str(it.get('title', '')).lower():
                item = it
                break
    if not item:
        raise SystemExit('Dataset not found: ' + dataset_id)
    for dist in item.get('distribution', []):
        url = dist.get('downloadURL') or (dist.get('data') or {}).get('downloadURL')
        if url and url.lower().split('?')[0].endswith('.csv'):
            print('Using', item.get('title'), '->', url)
            return url
    raise SystemExit('No CSV for ' + dataset_id)


def rows(url):
    """Stream a big CSV row by row, with simplified column names."""
    req = urllib.request.Request(url, headers={'User-Agent': 'or-ready-data-build'})
    resp = urllib.request.urlopen(req, timeout=300)
    text = io.TextIOWrapper(resp, encoding='utf-8-sig', errors='replace', newline='')
    reader = csv.reader(text)
    head = [re.sub(r'[^a-z0-9]', '', h.lower()) for h in next(reader)]
    for r in reader:
        yield dict(zip(head, r))


def pick(row, *names):
    for n in names:
        if row.get(n):
            return row[n].strip()
    return ''


def proper(s):
    s = re.sub(r'\s+', ' ', s.strip().lower())
    out = []
    for part in re.split(r"([ \-'])", s):
        if part and part not in " -'":
            part = part[0].upper() + part[1:]
            if part.startswith('Mc') and len(part) > 2:
                part = 'Mc' + part[2].upper() + part[3:]
        out.append(part)
    return ''.join(out)


def main():
    # 1. Who lists one of our hospitals.
    affil = {}
    names = {}
    for r in rows(csv_url(AFFILIATION, 'Facility Affiliation')):
        ccn = pick(r, 'facilityaffiliationscertificationnumber')
        if ccn not in HOSPITALS:
            continue
        if 'hospital' not in pick(r, 'facilitytype').lower():
            continue
        npi = pick(r, 'npi')
        if not npi:
            continue
        affil.setdefault(npi, set()).add(HOSPITALS[ccn])
        names[npi] = (pick(r, 'providerfirstname', 'frstnm'), pick(r, 'providerlastname', 'lstnm'))
    print('Clinicians affiliated with these hospitals:', len(affil))

    # 2. Their specialty, from the national clinician file.
    spec = {}
    for r in rows(csv_url(CLINICIANS, 'National Downloadable File')):
        npi = pick(r, 'npi')
        if npi not in affil or npi in spec:
            continue
        spec[npi] = (pick(r, 'prispec'), pick(r, 'cred'), pick(r, 'providerfirstname', 'frstnm'), pick(r, 'providerlastname', 'lstnm'))
    print('Found specialties for:', len(spec))

    # 3. Keep the surgeons.
    surgeons = []
    counts = {}
    for npi, hospitals in affil.items():
        pri, cred, first, last = spec.get(npi, ('', '', '', ''))
        specialty = SURGICAL.get(pri.upper())
        if not specialty:
            continue
        first = first or names[npi][0]
        last = last or names[npi][1]
        if not last:
            continue
        name = 'Dr. ' + ' '.join(x for x in (proper(first), proper(last)) if x)
        surgeons.append({
            'npi': npi,
            'name': name,
            'cred': cred.upper().replace('.', ''),
            'specialty': specialty,
            'hospitals': sorted(hospitals),
        })
        for hid in hospitals:
            counts.setdefault(hid, {}).setdefault(specialty, 0)
            counts[hid][specialty] += 1
    surgeons.sort(key=lambda s: (s['name'].split(' ')[-1], s['name']))
    out = {
        'source': 'Medicare (CMS) public data: Doctors and Clinicians National Downloadable File and Facility Affiliation Data',
        'built': datetime.date.today().isoformat(),
        'hospitals': {v: k for k, v in HOSPITALS.items()},
        'counts': counts,
        'surgeons': surgeons,
    }
    with open('data/surgeons.json', 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('Surgeons kept:', len(surgeons))
    for hid, c in sorted(counts.items()):
        print(hid, sum(c.values()), c)


if __name__ == '__main__':
    main()
