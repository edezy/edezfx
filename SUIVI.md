# Suivi eDeZfx

Sauvegarde avant ces changements : branche `sauvegarde-2026-12-25`.

## Mes frais par paire (2/1/2027), branche `frais-par-paire-2027-01-02`, à fusionner
- Nouvel onglet « Frais » (aussi « Mes frais par paire » sous Position) : une case par paire, virgule acceptée, case vide = valeur supposée.
- Utilisés par la taille de lot, « Frais / ATR », les robots, les tests qui utilisent les frais automatiques, les onglets Lignes et Jour. Même réglage que les cases déjà présentes dans Robot.
- Inchangés : les tableaux d'essais écrits à l'avance, le test CVD de l'onglet Tendance, et Backtest / Replay quand on saisit ses propres frais à la main.

## Calculs corrigés et écran « Propre » (2/1/2027), fusionné (demande n°16)
- Forex : les taux officiels des 8 devises sont dans le site (lus le 2/1/2027, périmés le 8/2/2027). Le moteur « Moteurs » peut de nouveau dire ACHAT ou VENTE. Attention : pour GBP, JPY, CHF, AUD, CAD, NZD il n'y a que le taux ; avec les seuls chiffres officiels, la comparaison ne porte que sur les taux (EUR/USD : vente seulement).
- Métaux : le taux du dollar seul ne suffit pas ; il faut le tableau macro (Banque mondiale) ou l'IA.
- Position et robot adapté : la taille du lot compte les frais ; le risque affiché est celui du lot arrondi. Les robots MX et « repli / cassure » ne sont pas changés.
- « Spread / ATR » s'appelle « Frais / ATR ». « 0.00 lot » expliqué aussi pour un plan sans objectif.
- Vues du graphique : Propre (par défaut), Analyse (l'ancien écran), Tout, Mes choix (vos anciennes cases). Sur téléphone, le graphique tient dans l'écran.
- Pas testé : votre téléphone, vos clés, votre courtier.

## Onglet « Jour » : cassure du jour (1/1/2027), à mettre en ligne
Demande du 30/12 (étape 2) : un second indicateur, testé sur de vrais prix jusqu'à trouver un résultat positif.

Méthode publiée par Larry Williams (cassure de volatilité). Achat seulement, au plus un trade par jour et par marché :
- niveau d'achat = ouverture du jour (00 h GMT) + 0,6 × amplitude d'hier (plus haut − plus bas) ; ordre « achat stop » placé à l'avance ;
- bitcoin et ether : stop à 0,6 × amplitude sous l'entrée, sortie à 23 h GMT ; or : stop à 1 × amplitude, sortie à 21 h GMT.

Essais sur vrais prix, frais compris (bitcoin et ether 0,10 % aller-retour, or 0,02 %), Bitcoin et ether : bougies de 15 min, comme le site. Or : bougies de 1 h, confirmées en 15 min sur 2019-2022 (+0,02 R) et 2026 (+0,07 R). R = fois la somme risquée.

| Marché | Années | Trades | Gagnés | Moyenne | Pire creux | Pertes de suite |
|---|---|---|---|---|---|---|
| BTC | 2022-2026 | 609 | 43 % | +0,07 R | 20 R | 11 |
| BTC (réglage choisi ici) | 2015-2021 | 761 | 52 % | +0,27 R | 13 R | 8 |
| Or | 2016-2026 | 917 | 46 % | +0,03 R | 18 R | 8 |
| Or | 2004-2015 | 981 | 51 % | +0,06 R | 19 R | 10 |
| ETH (réserve : ancien) | 2017-2020 | 342 | 56 % | +0,35 R | 7 R | 5 |

- Gain petit depuis 2022, et incertain. Bitcoin : avec 0,15 % de frais, +0,03 R ; avec 0,20 % (Binance au comptant sans remise BNB), plus rien. 2022 et 2025 un peu perdantes.
- Forex (11 paires) : perdant. Ventes : à peu près zéro sur bitcoin, plus faibles sur l'or.
- Autres méthodes essayées et écartées (perdantes ou trop faibles après frais) : cassure des premières heures, suivi du mouvement du jour (zone de bruit), range asiatique, effets d'horaire, VWAP, cassure du plus haut de la veille.
- Contrôles : calculs du site identiques à mes essais (2 278 trades comparés, 0 écart) ; testé en format téléphone et ordinateur, thèmes sombre et clair, week-end, sans clé, alertes, historique ; anciens tests réussis (`node tests/test_site.js`).
- Aussi : noms des sessions qui ne se chevauchent plus sur H1 / H4 ; lignes de tendance qui ne débordent plus sur le volume.
- Pas testé : vos clés, votre téléphone, le son, un ordre réel.
- Étape 3 faite : la notice (marchés, paires, heures) est dans un document Claude, partagé dans la discussion.

## Lignes de tendance (31/12/2026) : onglet « Lignes », en ligne
Demande du 30/12 : un vrai indicateur de lignes de tendance avec cassures notées, puis un second indicateur testé, puis la notice par marché et par moment.

FAIT (étape 1) :
- Onglet « Lignes » et tracé sur le graphique. Grandes lignes (sommets confirmés, au moins 60 bougies d'écart, aucune information future). Cassure = une bougie ferme au-delà de la ligne. Note sur 100 (marché calme avant, nombre d'appuis, tendance de fond, âge de la ligne, bougie franche, volume). Signal à partir de 55.
- Règle : entrée à l'ouverture de la bougie suivante, stop sous la ligne (entre 1 et 3 ATR), puis stop suiveur à 3 ATR, 120 bougies au plus, pas d'objectif.
- Aussi : alerte, historique gagné / perdu, recherche sur 9 marchés validés, quantité selon le risque (0,5 % par défaut), vérification par le robot de contrôle.

Essais sur vrais prix, frais compris, sur des années qui n'ont pas servi à choisir la règle (R = fois la somme risquée, une position à la fois) :

| Marché | Années | Trades | Gagnés | Moyenne | Pire creux | Pertes de suite |
|---|---|---|---|---|---|---|
| BTC jour | 2022-2026 | 24 | 33 % | +1,52 R | 5 R | 7 |
| BTC H4 | 2022-2026 | 134 | 31 % | +1,02 R | 13 R | 6 |
| BTC H1 (réserve) | 2022-2026 | 537 | 28 % | +0,23 R | 39 R | 12 |
| Or jour | 2019-2026 | 18 | 44 % | +1,29 R | 2 R | 2 |
| Or H4 | 2019-2026 | 120 | 32 % | +0,64 R | 12 R | 6 |
| Or H1 | 2019-2026 | 467 | 30 % | +0,36 R | 31 R | 15 |
| ETH jour (réserve) | 2018-2020 | 17 | 59 % | +2,03 R | 3 R | 2 |
| ETH H4 (réserve) | 2017-2020 | 79 | 38 % | +1,63 R | 8 R | 7 |
| ETH H1 (réserve) | 2017-2020 | 386 | 30 % | +0,35 R | 17 R | 10 |

- Réserve BTC H1 : le gain disparaît si les frais sont deux fois plus chers. Réserve ETH : années anciennes et favorables.
- Perdant : forex (11 paires : jour, H4, H1, M15), BTC M5 et M15 ; or M15 à peu près zéro. Rebonds et fausses cassures : pas fiables, aucun signal dessus.
- Contrôles : les signaux du site sont identiques à ceux des essais ; l'or refait avec des bougies à l'heure GMT donne les mêmes conclusions ; anciens tests réussis (`node tests/test_site.js` : tout passe).
- Pas testé : vos clés, votre téléphone, le son.

- Achats et ventes séparés (ajout du 1/1) : les achats ont été bien meilleurs. BTC H4 : +1,6 R par achat contre +0,4 R par vente ; BTC jour : +2,7 contre +0,1 ; or H4 : +1,3 contre −0,1 ; or jour : +1,9 contre −0,3 ; or H1 : +0,4 contre +0,3. Période où bitcoin et or ont surtout monté.

Étapes 2 (second indicateur) et 3 (notice) : faites, voir la section du 1/1/2027 ci-dessus.

## Garde-fou et 13 corrections (30/12/2026), branche `correction-garde-fou-2026-12-30` : à fusionner par vous
Export (annonces à venir, Ichimoku, supports, 100 bougies), ATTENDRE (prix > 60 s, annonce forte ±30 min, spread/ATR > 20 % réglable, donnée manquante, fondamental et graphique en désaccord), chiffres macro officiels datés (valables jusqu'au 07/02/2027, à remettre à jour), sources de l'IA retirées, test sur 5000 bougies, valeurs publiées USD via FRED (tâche « calendrier »).
Tests : `node tests/test_site.js` et `python3 tests/test_reel.py` (données fabriquées).
Pas testé : vraies clés, FRED depuis GitHub, téléphone. Les robots des onglets Robot et Alertes gardent leurs propres blocages.

## Grande tâche du 29/12/2026 : feuille de route (lire avant de reprendre)
Demande : lire tout le code peu à peu, corriger les erreurs en testant, design professionnel, sans rien retirer ni casser. Aucun résultat n'est promis : seuls des chiffres mesurés sont affichés.
Avant toute modification : repartir de la dernière version en ligne (une autre discussion a modifié le site le 29/12).

FAIT (étape 1, en ligne) : « Historique des signaux » (onglet Robot, en bas). Les 3 robots et les signaux de l'onglet Alertes, sans doublon : gagné / perdu / en cours, bilans jour, semaine, mois, année, par paire, CSV. Vérifié : 977 résultats identiques aux essais de chaque robot sur cours fabriqués. Pas encore vu avec de vrais signaux.
FAIT (étape 2) : nouvel onglet « Contrôle » (robot de contrôle). Bougies (corrige les impossibles), trous, prix à jour et comparé à Binance, indicateurs recalculés d'une 2e façon, stop / objectif / taille, résultats de l'historique, nombres impossibles à l'écran, heure de l'appareil, erreurs du code, journal des problèmes. Il signale ; il ne peut pas réécrire le code. Vérifié : erreurs provoquées exprès détectées ; aucun faux signalement sur tous les onglets (BTC réel, forex simulé).

FAIT (étape 3) : 36 paires ajoutées (61 en tout) : 16 croisements forex et 20 cryptos Binance ; filtre Toutes / Forex / Métaux / Crypto / Indices ; spreads prudents ; bouton « Vérifier que toutes les paires existent » (onglet Contrôle), à lancer sur le téléphone car Binance et Twelve Data sont injoignables depuis l'atelier.
FAIT (étape 4) : « Paires à privilégier » (onglet Contexte, en haut ; résumé dans l'onglet Robot). Critères affichés pour chaque paire : règle H4 gagnante sur l'historique testé, vos signaux (à partir de 20 terminés), tendance 20 jours d'accord avec le contexte (grands fonds CFTC + force des devises), frais par rapport au mouvement d'un jour, annonce forte dans les 24 h. Bouton pour faire surveiller les 4 premières par les robots. Aide au choix : pas testé comme moyen de gagner plus.

FAIT (étape 5, 30/12) : relecture et corrections, avec outils d'analyse (ESLint, TypeScript), erreurs cachées enregistrées, calculs refaits à part (EMA, RSI, ATR, ADX, Ichimoku, volume : identiques). Corrigé : pivot du jour absent le lundi (forex, or, indices) et faux sur les petites unités de temps ; capital ou risque négatif acceptés (Backtest, Position, Replay) ; « Claimant Count Change » lu à l'envers ; « 254 » au lieu de « 254K » inversait le signal ; carnet d'ordres annoncé à ±0,5 % sans le couvrir ; POC jamais envoyé à l'IA ; message de limite Twelve Data effacé ; minimum Binance refusé par arrondi ; import CSV (MT5, fichiers français, dates jour/mois lues à l'envers, décalage horaire). Testé avec faux serveurs : à confirmer sur le téléphone.

FAIT (étape 6, 30/12) : design, sans rien retirer (mêmes boutons et champs dans chaque onglet, comptés avant et après). Onglets en grille de 5, titres lisibles, boutons secondaires plus nets, champs et cases à cocher identiques, choix des actifs en grille, signal des robots en bandeau coloré, tableau macro avec titres de colonnes, listes déroulantes non coupées, « 4 / 8 conditions » remis à sa place, noms des sessions non coupés. Fait par-dessus le « Garde-fou » du 30/12 ; tous les tests passent (les miens, tests/test_site.js). Vu en 360, 412 et 1280 px, thèmes sombre et clair : à confirmer sur le téléphone.

FAIT (étape 7) : mis en ligne le 30/12.
À faire sur le téléphone : clés (Binance sans clé, Twelve Data), « Contrôler maintenant » et « Vérifier que toutes les paires existent » (onglet Contrôle), et essai en compte fictif avant tout argent réel.

## Entrée en attente et résultats des alertes (29/12/2026), demande n°7 : à fusionner par vous
Demande : en plus de « Dessiner quand même », dessiner une entrée qui attend les conditions ; afficher gagné ou perdu sur les alertes ; corriger les erreurs de « Décision ». Réunie avec votre envoi n°6 (Tendance, CVD) : rien retiré.
Ajouté :
- Décision : quand les conditions ne sont pas remplies, carte « Entrée en attente des conditions » (repli, sinon cassure ; stop, objectif, taille, ce qui manque). L'alerte d'entrée part seulement si le prix touche le niveau sans aucune condition bloquante. Annulée si le stop ou l'objectif est atteint avant, ou à l'échéance. Pas d'entrée en retard (site fermé, veille, prix déjà reparti).
- Alertes : chaque signal affiche gagné, perdu ou en cours (spread, commission et nuits déduits) et un bilan. Son seulement si les conditions sont remplies (réglable).
- Journal : lignes « avec / sans condition bloquante » et « entrées en attente », résultat après frais.
Corrigé : proposition dite « cohérente » malgré une condition bloquante ; stop touché dans la bougie d'entrée non compté (anciens résultats du journal non recalculés) ; liste de contrôle calculée sur un autre plan que celui dessiné ; égalité entre unités de temps comptée comme un accord ; obstacle calculé différemment entre proposition et liste ; alerte Ichimoku sans flèche sur le graphique. Signalé : lot minimal trop risqué pour le capital ; capital différent entre Position et Journal.
Testé sur l'historique (7 actifs, H1, frais compris) : entrée en attente 664 trades, 38 % gagnés, −0,05 R par trade ; entrée immédiate aux mêmes moments 655 trades, 31 %, −0,26 R. En comptant 0 quand l'attente ne donne aucun trade : −0,017 R contre −0,032 R par situation. Moins mauvais, mais pas gagnant : à essayer en fictif.
Testé aussi en format téléphone (prix rejoués) : déclenchement, annulation, coupure, alertes, journal, sauvegarde, 14 onglets, sans erreur.
Non testé : vos vraies clés, votre téléphone, le son, un vrai flux en direct.
Limite : le site doit rester ouvert sur la paire et l'unité de temps du plan.

## Onglet « Tendance » (28/12/2026), demande n°6, fusionnée
Demande : une solution réelle, testée et gagnante. Ajout : suivi de tendance journalier, achat au comptant seulement, sans levier, 8 cryptos + or (PAXG), règles publiées (« Catching Crypto Trends », Zarattini, Pagani, Barbon, 2025). Rien d'autre n'est retiré.
Testé sur cours réels, frais compris : BTC 2015 à mars 2025 +29 %/an, pire baisse 18 % (à peu près comme l'étude) ; les 9 actifs 2019 à mars 2025 +15,7 %/an, pire baisse 12 % ; mars 2025 à décembre 2026, période jamais vue : +2 % (garder les cryptos : −54 %) ; or seul 2006 à 2019 : +3,5 %/an.
Les calculs du site sont identiques à ceux du test (BTC, ETH, DOGE, LINK, or). Essai en format téléphone, avec et sans clé Twelve Data : pas d'erreur.
Stop de sécurité (préférence du propriétaire) : un ordre par actif, 10 % sous le prix de sortie le plus haut. BTC 2015 à mars 2025 : +24,5 %/an (sans stop +29), pire baisse 19 % ; or 2006 à 2025 : inchangé (+4,4 %/an). Non testé avec stop sur les 7 autres cryptos (hauts et bas disponibles depuis fin 2025 seulement).
Ajout (29/12) « méthode dynamique » : BTC au-dessus de sa moyenne 200 jours. 2013-16 +197 %/an (pire baisse 71 %), 2017-21 +88 (68), 2022-26 +24 (32), 2025-26 -8. Stable pour des moyennes de 50 à 300 jours ; un stop à 5-15 % sous la moyenne n'améliore rien. Aussi comparées : rotation hebdomadaire des cryptos les plus fortes (2022-26 : +2 à +32 %/an selon le réglage, instable, non ajoutée), croisement 50/200, momentum 28 j, achat des creux RSI, tendance à parts doublées.
Décision du propriétaire (29/12) : méthodes affichées sans stop (les stops testés ne faisaient pas gagner plus). Cela remplace la ligne sur le stop de sécurité ci-dessus.
Affichage des « gros murs » (Flux d'ordres) corrigé. 39 règles d'indicateurs testées (Ichimoku, RSI, MACD, profils) : aucune nettement et solidement meilleure, rien ajouté.
Flux d'ordres : boutons « Tester le CVD » (journalier, H4), calculés sur l'appareil avec l'historique Binance. Calcul vérifié sur des données fabriquées ; aucun résultat réel connu pour l'instant. Carnet et murs non testables.
Écarté après essais : forex (tendance et horaires) et trades dans la journée sur or et BTC (les frais mangent le gain).
Limites : rien n'est garanti, certaines années perdent, peu d'argent placé quand le marché baisse (environ 5 % fin décembre). Jamais essayé avec de vrais ordres.

## Votre envoi (28/12/2026), demande n°4, fusionné : « Analyse complète » (onglet Décision)
Réunie avec la demande n°3 sans rien retirer (un seul conflit : rafraîchissement des plans ; les deux changements sont gardés).
Vérifié : pas d'erreur, l'analyse s'exécute sur de vraies bougies BTC.
Attention : les résultats de test inscrits dans le site pour ces règles sont perdants sur les 5 actifs (−0,11 à −0,53 R par trade). Non recalculés par Claude. Démo seulement.

## Onglet IA (28/12/2026), demande n°5, fusionnée
L'IA recevait sur les cryptos un spread de 1 $ et, sur les petites (XRP…), une volatilité de « 0 pip ». Elle reçoit maintenant l'ATR en prix et les frais en % ; sur le forex et l'or, le spread du robot en pips.
Vérifié avec de vraies bougies (BTC, XRP, EUR/USD, or). Pas testé avec une clé Gemini.

## Corrections (28/12/2026), demande n°3, fusionnée
Erreurs trouvées en faisant tourner le site sur de vraies bougies, puis corrigées :
- Backtest : frais faux (1 « pip » = 1 $ sur les cryptos : XRP affichait −72 R par trade, BTC n'avait presque aucun frais). Par défaut : frais réels de l'actif, comme le robot ; « Frais moyens » affiché. Vos frais en pips restent au choix (mêmes chiffres qu'avant).
- Replay : solde « NaN » sur une paire croisée sans taux ; stop de 15 $ sur les cryptos. Corrigé.
- Taille de lot DE30 : euros non convertis (risque dépassé de 4 %). Corrigé ; 25 actifs sur 25 justes.
- Plans d'avant la demande n°2 : statut calculé comme avant. Rafraîchissement des plans toutes les 15 min (quota Twelve Data).
- Onglet Décision : avertissement sur les actifs sans preuve.
Vérifié aussi (après réunion avec la demande n°4) : les signaux des 8 stratégies du Backtest ne changent jamais après coup ; tous les onglets s'ouvrent sans erreur.
Pas testé : vraies clés, votre téléphone.

## Test forex (27/12/2026) : aucune entrée gagnante trouvée
Demande : la meilleure entrée forex (Ichimoku, Market Profile, Volume Profile…). Aucun signal forex n'a été activé sur le site.
- 14 règles + 1 témoin au hasard, 11 paires, règles et seuils écrits avant le calcul.
- Frais : spread 1,5 pip (majeures) ou 2,5 (croisées) + 0,3 de glissement (+1,5 de 21 h à 23 h GMT), 0,5 pip par nuit. Profil de volume en ticks.
- 2013-2017 puis 2018-mars 2022 : toutes les règles perdent après frais (avant frais : environ 0). La moins mauvaise, cassure du nuage H4 dans le sens D1 : −0,05 R puis −0,10 R par trade.
- 165 couples règle + paire : 8 gagnants sur les deux périodes. Passés une seule fois sur 2025 : −0,14 R sur 195 trades. C'était de la chance.
- Meilleur couple (GBP/USD, croisement Tenkan/Kijun H1 dans le sens D1) : +0,14 R (2013-17), +0,08 R (2018-22), puis sur des années jamais testées : 2022-2024 = 0,00 R (155 trades), 2026 = −0,65 R (32 trades, août manque). 2025 en entier = −0,12 R (le +0,10 venait d'avril-décembre seulement). **Abandonné : aucune entrée forex prouvée.** Source des années neuves : github.com/SoberCTrader/GBPUSD (proche des deux autres : 0,2 à 0,4 pip d'écart médian).
- Contrôle du moteur : entrées au hasard ≈ 0 avant frais (−0,01 R) ; une règle qui triche gagne (+0,71 R).
- Pas pris en compte : annonces, carnet d'ordres.
- Données : github.com/ejtraderLabs/historical-data et github.com/iamsaisamhithreddy/Historical-Dataset-2025.
- Suite possible : tester votre propre méthode (entrée, stop, sortie), ou vos données MT5.

## Votre envoi (27/12/2026), demande n°2, fusionné
Chaque plan garde son unité de temps (statut et stop) ; repères sur le stop, le gain visé et le risque dans l'onglet Position.
Vérifié par Claude : pas d'erreur de syntaxe, le site s'ouvre sans erreur en mode Simulation. Pas testé avec de vrais prix.

## Fait (27/12/2026), demande n°1, fusionnée
Sauvegarde d'avant la fusion : branche `sauvegarde-2026-12-26`.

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

Non testé : prix réels en direct avec vos clés (le réseau d'ici les bloque), votre téléphone, les alertes sonores et vibrations, un ordre réel chez un courtier, le site en ligne après fusion (seul le déploiement a réussi). Aucun gain n'est garanti : essayer en fictif d'abord.

À vérifier par vous : ouvrir le site, appuyer sur « Analyser maintenant » et vérifier que les prix correspondent à ceux de votre courtier.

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

## 2027-01-02 : étape 3, la case unique ACHAT / VENTE / ATTENDRE

Fait :
- La barre d'attente en haut devient une case toujours visible : décision, raison, autres raisons à la demande.
- ACHAT ou VENTE seulement si : bitcoin, ether ou or en H4, cassure de ligne sur la dernière bougie fermée, prix pas déjà parti (plus de la moitié du risque), lot possible, garde-fou sans blocage, limites du Journal non atteintes, et pour l'or fondamental d'accord. Sinon ATTENDRE avec la raison.
- Avec ACHAT ou VENTE : entrée, stop, quantité (frais compris, capital et risque du Journal).
- « Lignes » et « Jour » : la quantité oubliait les frais, corrigé (même calcul que la case).
- Onglets Analyse, Robot, IA, Décision, Tendance, Moteurs, Jour : mention « information seulement ». Rien retiré.

Testé : tests 21 et 22 (données fabriquées), tous les anciens tests, écran de téléphone simulé 390×844.

Pas vérifié : un vrai signal en direct, le téléphone réel, l'or avec une vraie clé. La rentabilité future reste non prouvée.
