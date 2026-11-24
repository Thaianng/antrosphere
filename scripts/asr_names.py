"""Correct written forms of proper names / loan words for ASR scoring.

Old narrations spell foreign names phonetically for the TTS ("Pác cơ") and keep the real spelling in their
`display` map ("Parker"). The ASR should write the real spelling, so these spans are scored against it.
"""
import json, re, unicodedata
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
# Vietnamese spellings that are also correct written forms (the model may use either)
ALSO_OK = {'hiđrô': ['hiđrô', 'hydro', 'hydrogen'], 'hi đrô': ['hiđrô', 'hydro'], 'heli': ['heli', 'helium'], 'hê li': ['heli', 'helium'],
           'các bon': ['carbon', 'cacbon', 'các-bon'], 'ra đa': ['radar', 'ra-đa', 'rađa'], 'la de': ['laser', 'laze', 'la-de'],
           'plát ma': ['plasma'], 'ô xy': ['oxy', 'ôxy', 'oxygen'], 'ni tơ': ['nitơ', 'nitrogen'], 'ba zan': ['bazan', 'basalt'],
           'a mô ni ác': ['amoniac'], 'mê tan': ['mêtan', 'metan', 'methane'], 'can xi': ['canxi', 'calcium'], 'ác gông': ['argon', 'agon'],
           'oát': ['W', 'oát', 'watt'], 'ê tan': ['êtan', 'etan', 'ethane'], 'phốt phát': ['phốt phát', 'phosphat', 'phosphate']}
# display entries that are not spelling corrections (a Vietnamese name, a translation, a symbol)
EXCLUDE = {'ấn độ', 'chấm xanh nhạt', 'độ c', 'ô dôn', 'ê tan'}


def key(s):
    s = unicodedata.normalize('NFC', s).lower().replace('-', ' ')
    return re.sub(r'\s+', ' ', re.sub(r'[^\w\s]', ' ', s)).strip()


@lru_cache(None)
def table():
    m = {}
    for f in (ROOT / 'videos').glob('*/*/script/narration.json'):
        try:
            d = json.loads(f.read_text(encoding='utf-8')).get('display') or {}
        except Exception:
            continue
        for k, v in d.items():
            if not isinstance(v, str) or re.search(r'\d', v + k) or k == v or key(k) in EXCLUDE or (v.islower() and len(v) <= 4):   # units (km, cm) are formatting, not names
                continue
            forms, caps, vw = [v], sum(w[0].isupper() for w in k.split()), v.split()
            if 1 <= caps < len(vw) and vw[0][0].isupper():   # "Ét đinh tơn" -> "Arthur Stanley Eddington": only "Eddington" is spoken
                forms = [' '.join(vw[-caps:]), v]
            m.setdefault(key(k), forms)
    for k, v in ALSO_OK.items():
        m[key(k)] = v
    return m


def judge(ref, hyp):
    """(verdict, canonical) for a ref span that is a known phonetic name: 'ok', 'case' or 'wrong'; None if unknown."""
    forms = table().get(key(ref))
    if not forms:
        return None
    h = re.sub(r'^[\W_]+|[\W_]+$', '', unicodedata.normalize('NFC', hyp))
    if h in forms:
        return 'ok', forms[0]
    if h.lower() in [f.lower() for f in forms]:
        return 'case', forms[0]
    return 'wrong', forms[0]


def canonical_text(ref):
    """The sentence with phonetic names replaced by their written form (the label a model should output)."""
    out = ref
    for k in sorted(table(), key=len, reverse=True):
        if ' ' in k or len(k) > 3:
            pat = r'(?<!\w)' + r'[\s-]+'.join(re.escape(w) for w in k.split()) + r'(?!\w)'
            out = re.sub(pat, table()[k][0], out, flags=re.I)
    return out


def fix_record(rec):
    """Score a logged sentence against real spellings. Returns the record (ref = correct written sentence, ref_tts =
    the text sent to TTS) or None when nothing is left."""
    if 'ref_tts' not in rec:
        rec['ref_tts'] = rec['ref']
        rec['ref'] = canonical_text(rec['ref'])
    if rec.get('clip'):
        rec['clip'] = rec['clip'].replace('\\', '/')
    keep = []
    for i in rec['issues']:
        if i['type'] == 'dinh_dang':      # model wrote the number/unit as digits: correct, not logged
            continue
        j = judge(i['ref'], i['hyp']) if i['type'] != 'dau_cau' and i.get('ref') else None
        if j is None:
            keep.append(i); continue
        v, canon = j
        if v == 'ok':
            continue
        keep.append({**i, 'type': 'ten_rieng', 'ref': canon, 'note': 'sai hoa thường' if v == 'case' else 'viết sai'})
    rec['issues'] = keep
    return rec if keep else None
