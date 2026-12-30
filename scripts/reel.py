# Ajoute aux annonces passées (USD) la valeur publiée, depuis les séries officielles diffusées par FRED.
# Rien n'est deviné : si la série ne contient pas la période attendue, « actual » reste absent.
import csv, io, json, sys, datetime as dt, urllib.request

# titre du calendrier : (série, calcul)
CARTE = {
    'CPI m/m': ('CPIAUCSL', 'mm'), 'Core CPI m/m': ('CPILFESL', 'mm'), 'CPI y/y': ('CPIAUCNS', 'aa'),
    'Unemployment Rate': ('UNRATE', 'niveau'), 'Non-Farm Employment Change': ('PAYEMS', 'ecart'),
    'Unemployment Claims': ('ICSA', 'hebdo'),
}

def lire_csv(texte):
    out = {}
    for ligne in csv.reader(io.StringIO(texte)):
        try:
            out[dt.date.fromisoformat(ligne[0])] = float(ligne[1])
        except (ValueError, IndexError):
            pass
    return out

def mois_avant(d, n):
    m = d.year * 12 + d.month - 1 - n
    return dt.date(m // 12, m % 12 + 1, 1)

def valeur(calcul, serie, jour):
    if calcul == 'hebdo':  # semaine close le samedi précédant la publication
        v = serie.get(jour - dt.timedelta(days=(jour.weekday() - 5) % 7 or 7))
        return None if v is None else '%dK' % round(v / 1000)
    p = mois_avant(jour, 1)
    v = serie.get(p)
    if v is None:
        return None
    if calcul == 'niveau':
        return '%.1f%%' % v
    ref = serie.get(mois_avant(p, 12 if calcul == 'aa' else 1))
    if ref is None:
        return None
    if calcul == 'ecart':  # PAYEMS est en milliers
        return '%dK' % round(v - ref)
    return '%.1f%%' % ((v / ref - 1) * 100)

def completer(evenements, maintenant, telecharger):
    cache, n = {}, 0
    for e in evenements:
        regle = CARTE.get(e.get('title'))
        if e.get('country') != 'USD' or not regle or e.get('actual'):
            continue
        quand = dt.datetime.fromisoformat(e['date'].replace('Z', '+00:00'))
        if quand > maintenant:
            continue
        sid, calcul = regle
        try:
            if sid not in cache:
                cache[sid] = lire_csv(telecharger(sid))
        except Exception as err:
            print('série', sid, 'illisible :', err)
            cache[sid] = {}
        v = valeur(calcul, cache[sid], quand.date())
        if v is not None:
            e['actual'] = v
            e['actual_url'] = 'https://fred.stlouisfed.org/series/' + sid
            n += 1
    return n

def fred(sid):
    req = urllib.request.Request('https://fred.stlouisfed.org/graph/fredgraph.csv?id=' + sid, headers={'User-Agent': 'eDeZfx-calendrier'})
    with urllib.request.urlopen(req, timeout=40) as r:
        return r.read().decode('utf-8')

if __name__ == '__main__':
    with open(sys.argv[1], encoding='utf-8') as f:
        d = json.load(f)
    print(completer(d['events'], dt.datetime.now(dt.timezone.utc), fred), 'valeurs publiées ajoutées')
    with open(sys.argv[1], 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, separators=(',', ':'))
