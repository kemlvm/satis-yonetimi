#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Mevcut akademik Markdown kaynaklarını satis-akademi/src/data/*.json'a dönüştürür."""
import json, re, pathlib

SRC = pathlib.Path('/Users/kemalunlu/Desktop/sayis/CALISMA_NOTLARI/kaynak_markdown')
OUT = pathlib.Path('/Users/kemalunlu/Desktop/sayis/satis-akademi/src/data')
OUT.mkdir(parents=True, exist_ok=True)

def rd(n): return (SRC / n).read_text(encoding='utf-8')

# ---------- TOPICS ----------
topics = []
files = [('b02','bolum02.md'),('b03','bolum03.md'),('b04','bolum04.md'),('b05','bolum05.md'),
         ('b06','bolum06.md'),('b07','bolum07.md'),('b08','bolum08.md'),('b09','bolum09.md'),
         ('b11','bolum11.md'),('ek','ek_tahta_konulari.md')]
for tid, fn in files:
    md = rd(fn)
    title = md.splitlines()[0].lstrip('# ').strip()
    m = re.search(r'\(Basılı s\. ([\d–-]+)\)', title)
    pages = m.group(1) if m else 'ders/tahta'
    topics.append({'id': tid, 'title': title, 'pages': pages, 'md': md})
(OUT/'topics.json').write_text(json.dumps(topics, ensure_ascii=False), encoding='utf-8')

# ---------- CLASSICAL ----------
classical = []
bank = rd('klasik_soru_bankasi.md')
pat = re.compile(r'^\*\*(\d+)\. \(([KOZ]), (B\d+) s\.([\d–-]+)\) (.*?)\*\*\s*$', re.M)
ms = list(pat.finditer(bank))
for i, m in enumerate(ms):
    end = ms[i+1].start() if i+1 < len(ms) else len(bank)
    ans = bank[m.end():end].strip()
    classical.append({'id': f'kb{m.group(1)}', 'src': 'bank', 'diff': m.group(2),
                      'topic': m.group(3).lower(), 'pages': m.group(4),
                      'q': m.group(5), 'a': ans})
def parse_exam(fn, prefix):
    md = rd(fn)
    qs = list(re.finditer(r'^\*\*S(\d+)\.\s*(?:\(VAKA[^)]*\)\s*)?\*\*\s*(.*?)$', md, re.M))
    qmap = {}
    for i, m in enumerate(qs):
        end = qs[i+1].start() if i+1 < len(qs) else md.find('<!-- CEVAPLAR -->')
        qmap[m.group(1)] = (m.group(2) + ' ' + md[m.end():end].strip()).strip()
    print(fn, 'soru:', len(qmap), sorted(qmap.keys(), key=int))
    cs = list(re.finditer(r'^## C(\d+)[^\n]*\n', md, re.M))
    for i, m in enumerate(cs):
        end = cs[i+1].start() if i+1 < len(cs) else len(md)
        body = md[m.end():end].strip()
        pm = re.search(r's\. ([\d–-]+)', m.group(0))
        n = m.group(1)
        tm = re.search(r'Bölüm (\d+)', m.group(0))
        topic = 'b' + tm.group(1).zfill(2) if tm else 'b11'
        if topic == 'b10': topic = 'b11'
        classical.append({'id': f'{prefix}{n}', 'src': 'deneme', 'diff': 'Z' if n in ('10','1') and prefix=='a' else 'O',
                          'topic': topic, 'pages': pm.group(1) if pm else '',
                          'q': qmap.get(n, ''), 'a': body})
parse_exam('deneme_a_10_soru.md', 'a')
parse_exam('deneme_b_5_soru.md', 'b')
(OUT/'classical.json').write_text(json.dumps(classical, ensure_ascii=False), encoding='utf-8')

# ---------- CASES ----------
cases = []
cm = rd('vaka_analizleri.md')
parts = re.split(r'^## VAKA (\d+) — (.*?)\s*$', cm, flags=re.M)
for i in range(1, len(parts), 3):
    cases.append({'id': 'v' + parts[i], 'title': parts[i+1], 'md': parts[i+2].strip()})
(OUT/'cases.json').write_text(json.dumps(cases, ensure_ascii=False), encoding='utf-8')

# ---------- FLASHCARDS ----------
cards = []
st = rd('son_tekrar.md')
secA = st.split('## A.')[1].split('## B.')[0]
for m in re.finditer(r'^\d+\.\s+\*\*(.*?)\*\*[:.]?\s*(.*?)\s*\((\d+[\d–-]*)\)\s*$', secA, re.M):
    cards.append({'id': f'fa{len(cards)+1}', 'front': m.group(1).rstrip(':'), 'back': m.group(2), 'pages': m.group(3), 'topic': ''})
secD = st.split('## D.')[1].split('## E.')[0]
for m in re.finditer(r'^-\s+\*\*(.*?)\*\*\s*→\s*(.*?)\s*$', secD, re.M):
    cards.append({'id': f'fd{len(cards)+1}', 'front': m.group(1), 'back': m.group(2), 'pages': '', 'topic': ''})
(OUT/'flashcards.json').write_text(json.dumps(cards, ensure_ascii=False), encoding='utf-8')

# ---------- QUICK ----------
quick = {'numbers': '', 'qa30': [], 'confuse': [], 'qa50': []}
secB = st.split('## B.')[1].split('## C.')[0]
quick['numbers'] = secB.strip()
secC = st.split('## C.')[1].split('## D.')[0]
for m in re.finditer(r'^(\d+)\.\s+(.*?)\?\s+(.*?)\s*\((\d+[\d–/\-]*)\)\s*$', secC, re.M):
    quick['qa30'].append({'n': int(m.group(1)), 'q': m.group(2) + '?', 'a': m.group(3), 'pages': m.group(4)})
oz = rd('sinav_odakli_ozet.md')
sec3 = oz.split('## 3.')[1].split('## 4.')[0]
for m in re.finditer(r'^\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*$', sec3, re.M):
    a, b = m.group(1), m.group(2)
    if a in ('Kavram çifti',) or set(a) <= set('-: '): continue
    quick['confuse'].append({'pair': a, 'note': b})
quick['qa50'] = quick['qa30'][:]
for c in classical[:20]:
    first = re.split(r'(?<=[.!])\s', c['a'])[0]
    quick['qa50'].append({'n': len(quick['qa50'])+1, 'q': c['q'], 'a': first, 'pages': c['pages']})
(OUT/'quick.json').write_text(json.dumps(quick, ensure_ascii=False), encoding='utf-8')

print('topics', len(topics), '| classical', len(classical), '| cases', len(cases),
      '| flashcards', len(cards), '| qa30', len(quick['qa30']), '| confuse', len(quick['confuse']), '| qa50', len(quick['qa50']))