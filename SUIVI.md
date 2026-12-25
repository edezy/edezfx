# Suivi eDeZfx

Sauvegarde avant ces changements : branche `sauvegarde-2026-12-25`.

## Fait (25/12/2026)
- Prix : plus aucun prix au hasard hors mode Simulation. Liste, alertes et lot utilisent des prix réels datés.
- Bougies journalières Twelve Data : lecture des dates sans heure.
- Robot D1/H4/H1/M15 branché (onglet Robot) : profil par paire, spread, annonces, contexte, lot, corrélation, trades suivis à niveaux figés, test sur le passé.
- Onglet Décision : reprend le verdict du robot ; « stop trop serré » jugé sur l'ATR H1.
- Anciennes règles du robot conservées (liste « Règle »).

## Vérifié
- Dans un navigateur, avec des données FABRIQUÉES : pas d'erreur, calcul, affichage, blocages.

## Pas vérifié
- Vraies réponses Twelve Data et Binance, vrai calendrier.
- Rentabilité : NON prouvée. Trading fictif d'abord.

## À faire
- Essai avec la vraie clé, puis test sur le passé par paire.
- Walk-forward sur un long historique.
- Autres outils à revoir un par un (Moteurs, IA, Backtest, Replay, indicateurs).
- Non inclus : carnet d'ordres dans le score, funding, open interest, liquidations, VIX. Les titres géopolitiques sont affichés (onglet Contexte) mais ne comptent pas dans la décision.

## Limites
- Alertes et analyse seulement quand le site est ouvert.
- Indices et pétrole : jeton OANDA nécessaire.
