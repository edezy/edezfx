import datetime as dt, os, sys, unittest
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'scripts'))
from reel import completer

# Séries FABRIQUÉES : elles testent le calcul, pas les vraies valeurs.
S = {'ICSA': 'observation_date,ICSA\n2026-12-19,200000\n2026-12-26,188000\n',
     'CPIAUCSL': 'observation_date,X\n2026-10-01,100\n2026-11-01,100.3\n'}

def ev(t, d, c='USD'):
    return {'title': t, 'date': d, 'country': c}

class Reel(unittest.TestCase):
    def test_point2(self):
        e = [ev('Unemployment Claims', '2026-12-31T08:30:00-05:00'), ev('CPI m/m', '2026-12-10T08:30:00-05:00'),
             ev('CPI m/m', '2027-01-13T08:30:00-05:00'), ev('Chicago PMI', '2026-12-30T09:45:00-05:00')]
        n = completer(e, dt.datetime(2027, 1, 14, tzinfo=dt.timezone.utc), S.__getitem__)
        self.assertEqual(n, 2)
        self.assertEqual((e[0]['actual'], e[1]['actual']), ('188K', '0.3%'))
        self.assertNotIn('actual', e[2])  # période absente : rien d'inventé
        self.assertNotIn('actual', e[3])  # titre non couvert

    def test_pas_avant_publication(self):
        e = [ev('Unemployment Claims', '2026-12-31T08:30:00-05:00')]
        self.assertEqual(completer(e, dt.datetime(2026, 12, 30, tzinfo=dt.timezone.utc), S.__getitem__), 0)

if __name__ == '__main__':
    unittest.main()
