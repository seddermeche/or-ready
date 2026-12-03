#!/usr/bin/env python3
"""Build OR Ready's surgeon name list from Medicare's public data.

Input, data/hudson-npis.csv: the NPI and Medicare hospital ID (CCN) of every clinician that
Medicare's public Facility Affiliation Data lists at our hospitals (from data.cms.gov).
For each NPI this reads the clinician's name and primary specialty from Medicare's public
NPI Registry API (npiregistry.cms.hhs.gov), keeps only surgeons, and writes
data/surgeons.json: name, credential, specialty, hospital. No addresses or phone numbers.

Runs on GitHub (see .github/workflows/surgeons.yml). If the registry refuses the requests,
the script stops and says so in data/build-log.txt.
"""
import csv
import datetime
import json
import re
import sys
import time
import urllib.error
import urllib.request

API = 'https://npiregistry.cms.hhs.gov/api/?version=2.1&number='
HEADERS = {'User-Agent': 'OR-Ready-data-build/1.0 (+https://github.com/seddermeche/or-ready)'}

# Medicare hospital ID (CCN) -> OR Ready hospital id (see hospitals.js)
HOSPITALS = {
    '310040': 'nj-hoboken-university-hospital',
    '310025': 'nj-bayonne-university-hospital',
    '310118': 'nj-secaucus-university-hospital',
    '310074': 'nj-jersey-city-medical-center',
    '310003': 'nj-palisades-medical-center',
}

# Provider taxonomy code -> OR Ready specialty. Exact codes first, then code families.
EXACT = {
    '2086S0120X': 'Pediatric Surgery', '2086S0122X': 'Plastics', '2086S0105X': 'Hand',
    '2086X0206X': 'Surgical Oncology', '2086S0127X': 'Trauma', '2086S0129X': 'Vascular',
    '2086S0102X': 'General Surgery', '2086H0002X': None,
    '207XS0114X': 'Joint Replacement', '207XX0004X': 'Foot & Ankle', '207XS0106X': 'Hand',
    '207XS0117X': 'Spine', '207XX0005X': 'Sports Medicine',
    '207VX0201X': 'Gynecologic Oncology',
    '2082S0105X': 'Hand',
    '1223S0112X': 'Oral & Maxillofacial',
    '213ES0103X': 'Foot & Ankle',
}
FAMILY = [
    ('2086', 'General Surgery'), ('207X', 'Orthopedics'), ('207V', 'OB/GYN'), ('2088', 'Urology'),
    ('207Y', 'ENT'), ('2082', 'Plastics'), ('207W', 'Ophthalmology'), ('207T', 'Neurosurgery'),
    ('208G', 'Cardiothoracic'), ('208C', 'Colorectal'), ('204F', 'Transplant'),
    ('204E', 'Oral & Maxillofacial'), ('213E', 'Podiatry'),
]


def specialty_for(code):
    code = (code or '').upper()
    if code in EXACT:
        return EXACT[code]
    for prefix, name in FAMILY:
        if code.startswith(prefix):
            return name
    return None


def proper(s):
    s = re.sub(r'\s+', ' ', (s or '').strip().lower())
    out = []
    for part in re.split(r"([ \-'])", s):
        if part and part not in " -'":
            part = part[0].upper() + part[1:]
            if part.startswith('Mc') and len(part) > 2:
                part = 'Mc' + part[2].upper() + part[3:]
        out.append(part)
    return ''.join(out)


class Blocked(Exception):
    pass


def lookup(npi):
    for attempt in range(4):
        try:
            req = urllib.request.Request(API + npi, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code in (401, 403):
                raise Blocked('HTTP %d' % e.code)
            if e.code == 429 or e.code >= 500:
                time.sleep(10 * (attempt + 1))
                continue
            return None
        except Exception as e:  # network hiccup
            print('retry', npi, e, file=sys.stderr)
            time.sleep(5 * (attempt + 1))
    return None


def main():
    hospitals_of = {}
    with open('data/hudson-npis.csv', newline='') as f:
        for row in csv.DictReader(f):
            if row['ccn'] in HOSPITALS:
                hospitals_of.setdefault(row['npi'], set()).add(HOSPITALS[row['ccn']])
    print('Clinicians to look up:', len(hospitals_of))

    surgeons, not_found, other = [], 0, 0
    for i, npi in enumerate(sorted(hospitals_of)):
        try:
            data = lookup(npi)
        except Blocked as e:
            print('STOPPED: the NPI Registry refused the requests (%s). Nothing else was tried.' % e)
            sys.exit(0)
        time.sleep(0.25)
        results = (data or {}).get('results') or []
        if not results:
            not_found += 1
            continue
        rec = results[0]
        basic = rec.get('basic') or {}
        taxes = rec.get('taxonomies') or []
        primary = next((t for t in taxes if t.get('primary')), taxes[0] if taxes else {})
        specialty = specialty_for(primary.get('code'))
        if not specialty:
            other += 1
            continue
        first, last = proper(basic.get('first_name')), proper(basic.get('last_name'))
        if not last:
            continue
        surgeons.append({
            'npi': npi,
            'name': 'Dr. ' + ' '.join(x for x in (first, last) if x),
            'cred': re.sub(r'[^A-Za-z,]', '', basic.get('credential') or '').upper().split(',')[0],
            'specialty': specialty,
            'hospitals': sorted(hospitals_of[npi]),
        })
        if (i + 1) % 100 == 0:
            print('looked up', i + 1)

    surgeons.sort(key=lambda s: (s['name'].split(' ')[-1], s['name']))
    counts = {}
    for s in surgeons:
        for h in s['hospitals']:
            counts.setdefault(h, {}).setdefault(s['specialty'], 0)
            counts[h][s['specialty']] += 1
    out = {
        'source': 'Medicare public data: Facility Affiliation Data (data.cms.gov) and the NPI Registry (npiregistry.cms.hhs.gov)',
        'built': datetime.date.today().isoformat(),
        'hospitals': {v: k for k, v in HOSPITALS.items()},
        'counts': counts,
        'surgeons': surgeons,
    }
    with open('data/surgeons.json', 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('Surgeons kept:', len(surgeons), '| not surgeons:', other, '| not found:', not_found)
    for h, c in sorted(counts.items()):
        print(h, sum(c.values()), c)


if __name__ == '__main__':
    main()
