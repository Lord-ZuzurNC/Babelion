# Roadmap de Babelion

Tous les jalons sont prévus. La première démonstration publique du texte complet vise 1.0. Les versions 0.x valident séparément les risques. Les noms et les limites sont ajustables.

| Version | Livrable | Condition de sortie |
|---|---|---|
| 0.1 Genesis | Scène locale, lobby, six arches identifiées, fontaine, marche, téléphone minimal, GEO et voyages 0/1/5 | Parcours souris seule, clavier et tactile. Retour hors lobby exact, erreur sans perte de position, mémoire stable sur 100 voyages. Les portes sociales annoncent leur indisponibilité. |
| 0.2 Codex | Moteur texte Rust/WASM, lecteur, FULL, import et export, recherche inversée | Miniature exhaustive sans collision, cas limites du rang, page 203 seule, repère rouvert hors ligne, parité native et navigateur. |
| 0.3 Nexus | Nœud Tokio, sessions, présence, groupes, chat, porte 3 et identité | Deux clients se rejoignent puis se séparent, la lecture continue après panne. Vérifier purge du chat, perte de connexion, changement de zone et charge jusqu’à 1 000 clients simulés. |
| 0.4 Vestigia | Porte 2, publications, likes, tags, annotations, parcours, collections, visites | Démontrer signature, masquage, classement, dédoublonnage et pagination de 3 200 traces sur une page puis dispersées. |
| 0.5 Constellation | Porte 4, atlas complet, fédération, Docker et reprise | Deux nœuds volontaires partagent une découverte, se déconnectent et convergent sans doublon. Mesurer densités et charge à 10 000 sessions si possible. |
| 1.0 Logos | Monde texte stabilisé, toutes portes, PWA, formats et protocole publiés | Recette de PRODUCT, compatibilité de sauvegardes, budgets mesurés sur machines documentées, procédure autonome de reconstruction. Publier les écarts. |
| 2.0 Imago | Images à résolution, palette et ordre de pixels versionnés | Décoder une zone et retrouver une image de référence sur deux appareils. Prévoir contrôle d’affichage. |
| 3.0 Sonus | Sons de durée, canaux et fréquence définis | Accès temporel reproductible, lecture volontaire, volume borné, collections. |
| 4.0 Motus | Vidéos de durée et cadence définies | Lecture par tranches, recherche d’image, arrêt immédiat, budget mémoire stable. |
| 5.0 Omnia | Fichiers binaires de tailles définies | Export explicite vérifié, aucune exécution automatique, anciennes destinations préservées. |

## Première itération de Genesis

1. Inspecter le dépôt et choisir l’outillage de build minimal. Isoler client, cœur et nœud. Ne télécharger aucune police distante.
2. Implémenter le parseur GEO et le retour hors lobby en fonctions pures. Tester `::`, `::1`, `1.0.a::`, `1::2::3` invalide, les 16 chiffres f et la distinction chemin/voyage.
3. Construire une scène grise avec caméra, collisions, une pièce voisine et une porte réciproque. Vérifier orientation, touches, clic sur sol et redimensionnement mobile.
4. Ajouter fontaine, signalétique, téléphone et brouillard. Vérifier 0, 5, 6, 9 999 et 10 000 sur le compteur avec données simulées clairement désignées.
5. Mesurer poids compressé, temps d’image et ressources après 100 trajets aller-retour. Joindre résultats, limites et prochaine tâche à CODEX.md.

## Décisions à prendre avant publication

Geler le lexique des adresses et le profil texte après preuve et mesures. Choisir les appareils témoins, le stockage du nœud et les règles de premier passage. Définir l’autorité du lobby, le périmètre des compteurs et le traitement des conflits fédérés avant d’annoncer un total mondial.

