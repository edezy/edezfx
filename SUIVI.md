# Suivi eDeZfx

Sauvegarde avant ces changements : branche `sauvegarde-2026-12-25`.

## Prêt, en attente de votre accord pour fusionner (27/12/2026), demande n°1, branche `robot-adapte`
Sauvegarde de la version en ligne : branche `sauvegarde-2026-12-26`. Rien n'est fusionné.

Fait :
- Moteur « tendance H4 » dans index.html (mêmes trades que les essais : 0 différence sur 14 séries).
- Calendrier réparé : une tâche GitHub le recopie toutes les 4 h dans la branche `donnees` (premier essai réussi).
- Étape 1 : un plan sans objectif (stop suiveur) s'affiche correctement. Avant : « RR 1:100 » et gain faux. Testé dans un navigateur ; les plans avec objectif sont inchangés.
- Étape 2 : robot adapté branché dans l'onglet Robot (liste « Règle », pas encore choisi par défaut). Le brouillon est supprimé (son code est dans index.html). Testé dans un navigateur avec des prix FABRIQUÉS : signal, refus, saisie du trade, suivi, journal, arrêt d'urgence, anciennes règles, données gardées après rechargement, aucune erreur.
- L'onglet Position affiche la taille du robot quand le plan vient de lui (il a son propre capital).
- Le nouveau robot est choisi par défaut (une seule fois) ; votre choix dans « Règle » est ensuite gardé. Les trades D1/H4/H1/M15 déjà ouverts restent suivis. Testé (nouvel et ancien utilisateur, rechargement).
- Étape 3 : l'arrêt d'urgence coupe tous les robots ; la limite de baisse du capital et les trades ouverts comptent aussi pour le robot D1/H4/H1/M15 (les règles « repli » et « cassure » n'ont que l'arrêt d'urgence) ; l'onglet Décision donne l'avis du nouveau robot. Testé.
- Étape 4 : le code du site, rejoué sur les vraies bougies des essais, redonne exactement les chiffres affichés (0 écart ; 30 à 46 % de trades gagnants selon l'actif). Tous les onglets s'ouvrent sans erreur ; stop suiveur, stop touché, or, devises, sauvegarde testés avec des prix fabriqués.
- À savoir : avec un petit capital, l'or n'est pas jouable (le plus petit lot risque plus que 0,5 %). Après un week-end, le robot ne prend pas le signal de vendredi soir (les essais le prenaient à la réouverture).

- Étape 5 : calculs d'argent (lot, stop, limites de perte) relus par Claude, sans relecteur séparé (à votre demande). Une vraie faille corrigée : avec 2 trades ou plus autorisés, le robot D1/H4/H1/M15 ne réduisait pas le lot face à un trade du nouveau robot. Déclencheur d'essai du calendrier retiré.

Non testé : prix réels en direct avec vos clés (le réseau d'ici les bloque), votre téléphone, les alertes sonores et vibrations, un ordre réel chez un courtier, le site en ligne après fusion. Aucun gain n'est garanti : essayer en fictif d'abord.

Après votre fusion : ouvrir le site, appuyer sur « Analyser maintenant » et vérifier que les prix correspondent à ceux de votre courtier.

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
