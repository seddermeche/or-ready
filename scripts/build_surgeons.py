#!/usr/bin/env python3
"""Build OR Ready's surgeon lists from Medicare's public data, one file per hospital.

Inputs (on the data-build branch):
  data/ccn-map.csv       Medicare hospital ID (CCN) -> OR Ready hospital id (see hospitals.js).
                         A CCN can cover several campuses; each campus gets the same list.
  data/affiliations.csv  npi,ccn pairs from Medicare's public Facility Affiliation Data
                         (data.cms.gov): which clinicians list which hospital.
  data/npi-cache.json    Specialty lookups already done, so each clinician is looked up once.

For each new clinician this reads the name and primary specialty from Medicare's public
NPI Registry API (npiregistry.cms.hhs.gov), identified as OR Ready. It keeps only surgeons
and writes data/surgeons/<hospital id>.json plus data/surgeons/index.json (name, credential,
specialty only; no addresses or phone numbers).

A run stops looking things up after BUDGET seconds so GitHub can save progress; push a change
to data/run.txt to continue. If the registry refuses the requests, the script stops.
"""
import csv
import datetime
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request

API = 'https://npiregistry.cms.hhs.gov/api/?version=2.1&number='
HEADERS = {'User-Agent': 'OR-Ready-data-build/1.0 (+https://github.com/seddermeche/or-ready)'}
BUDGET = 320 * 60
PAUSE = 0.3
CACHE = 'data/npi-cache.json'
OUT = 'data/surgeons'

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


def cred_of(raw):
    raw = re.sub(r'[^A-Za-z]', '', (raw or '').upper())
    m = re.match(r'(MD|DO|DPM|DMD|DDS)', raw)
    return m.group(1) if m else raw[:6]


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
                time.sleep(15 * (attempt + 1))
                continue
            return None
        except Exception as e:  # network hiccup
            print('retry', npi, e, file=sys.stderr)
            time.sleep(5 * (attempt + 1))
    return 'error'


def save_cache(cache):
    with open(CACHE, 'w') as f:
        json.dump(cache, f, separators=(',', ':'), sort_keys=True)


def main():
    campuses = {}
    with open('data/ccn-map.csv', newline='') as f:
        for row in csv.DictReader(f):
            campuses.setdefault(row['ccn'].strip().upper(), []).append(row['hospital'].strip())
    at = {}  # npi -> set of hospital ids
    with open('data/affiliations.csv', newline='') as f:
        for row in csv.DictReader(f):
            for hid in campuses.get(row['ccn'].strip().upper(), []):
                at.setdefault(row['npi'].strip(), set()).add(hid)
    cache = json.load(open(CACHE)) if os.path.exists(CACHE) else {}
    todo = [npi for npi in sorted(at) if npi not in cache]
    print('Clinicians at mapped hospitals:', len(at), '| already looked up:', len(at) - len(todo), '| to look up now:', len(todo))

    start = time.time()
    stopped = ''
    for i, npi in enumerate(todo):
        if time.time() - start > BUDGET:
            stopped = 'PAUSED: time budget used; push a change to data/run.txt to continue.'
            break
        try:
            data = lookup(npi)
        except Blocked as e:
            stopped = 'STOPPED: the NPI Registry refused the requests (%s). Nothing else was tried.' % e
            break
        if data == 'error':
            continue  # try again next run
        results = (data or {}).get('results') or []
        if results:
            rec = results[0]
            basic = rec.get('basic') or {}
            taxes = rec.get('taxonomies') or []
            primary = next((t for t in taxes if t.get('primary')), taxes[0] if taxes else {})
            cache[npi] = [primary.get('code') or '', basic.get('first_name') or '', basic.get('last_name') or '', basic.get('credential') or '']
        else:
            cache[npi] = None
        if (i + 1) % 500 == 0:
            save_cache(cache)
            print('looked up', i + 1, 'of', len(todo))
        time.sleep(PAUSE)
    save_cache(cache)
    if stopped:
        print(stopped)

    # Write a list for each hospital whose clinicians have all been looked up.
    by_hospital = {}
    for npi, hids in at.items():
        for hid in hids:
            by_hospital.setdefault(hid, []).append(npi)
    os.makedirs(OUT, exist_ok=True)
    index = {}
    waiting = []
    built = datetime.date.today().isoformat()
    for hid, npis in sorted(by_hospital.items()):
        if any(npi not in cache for npi in npis):
            waiting.append(hid)
            continue
        people = []
        for npi in npis:
            rec = cache.get(npi)
            if not rec:
                continue
            code, first, last, cred = rec
            spec = specialty_for(code)
            if not spec or not last:
                continue
            people.append({'npi': npi, 'name': 'Dr. ' + ' '.join(x for x in (proper(first), proper(last)) if x), 'cred': cred_of(cred), 'specialty': spec})
        people.sort(key=lambda s: (s['name'].split(' ')[-1], s['name']))
        if people:
            with open(os.path.join(OUT, hid + '.json'), 'w', encoding='utf-8') as f:
                json.dump({'built': built, 'surgeons': people}, f, ensure_ascii=False, separators=(',', ':'))
            index[hid] = len(people)
    with open(os.path.join(OUT, 'index.json'), 'w', encoding='utf-8') as f:
        json.dump({'source': 'Medicare public data: Facility Affiliation Data (data.cms.gov) and the NPI Registry (npiregistry.cms.hhs.gov)',
                   'built': built, 'hospitals': index}, f, ensure_ascii=False, separators=(',', ':'))
    print('Hospitals with a list:', len(index), '| surgeons in all lists:', sum(index.values()))
    if waiting:
        print('NOT FINISHED for', len(waiting), 'hospitals:', ', '.join(waiting[:20]))
    for hid, n in sorted(index.items(), key=lambda kv: -kv[1]):
        print(' ', hid, n)


if __name__ == '__main__':
    main()
