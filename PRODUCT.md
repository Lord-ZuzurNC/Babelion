# :: Babelion

**Cahier des charges produit et technique • édition initiale • MIT**

Babelion est un monde 3D partagé où l’on parcourt les œuvres que permet un format fini. Deux personnes qui ouvrent la même page dans la même version du monde doivent lire exactement les mêmes caractères, même après disparition de tous les serveurs. Le réseau sert à se rencontrer et à publier des découvertes.

[Roadmap et critères de sortie](ROADMAP.md) · [Contrat mathématique](docs/CORE.md) · [Interface](DESIGN.md) · [Reprise Codex](CODEX.md)

> Tout ce qui peut être écrit est déjà écrit.  
> Tout ce qui peut être vu existe déjà.  
> Tout ce qui peut être entendu résonne quelque part.  
> Il ne reste qu’à le trouver.  
> Bienvenue dans Babelion.

## 1. Portée et décisions

Le nom Babelion, le signe `::`, les livres entiers, la lecture à la demande, le rendu très basse résolution, le multijoueur de proximité et les nœuds auto-hébergeables structurent le projet. Les paramètres chiffrés de performances sont des objectifs à mesurer. La grammaire détaillée, les quotas, la palette et les découpages de versions sont des propositions de travail. Aucune version jouable n’est livrée avec ce dossier initial.

- Le lecteur peut visiter une salle sans compte, retrouver un livre et emporter sa destination hors ligne.
- L’explorateur peut parcourir un étage à pied, changer d’échelle et conserver son itinéraire.
- Un groupe peut se retrouver à la fontaine, partir ensemble, se séparer et comparer ses découvertes.
- L’opérateur peut lancer un nœud indépendant, définir sa politique sociale puis se fédérer volontairement.
- La première version majeure couvre le texte. Les autres médias ont chacun leur propre format versionné. Aucune blockchain, transaction de voyage, économie ou obligation de servir de relais.

**Parcours de référence.** Entrer dans `::`, franchir la porte 0, marcher jusqu’à une étagère, ouvrir la page 203, copier sa destination, revenir à la fontaine, passer par la porte 5 et retrouver la salle. Un second appareil importe le repère et ouvre cette page sans récupérer son texte sur le réseau.

## 2. Géographie et navigation

Un bâtiment offre 16 étages de 16 salles de lecture. Un hexagone ordinaire contient quatre murs garnis et deux passages. Deux voisins par salle ne permettent que des chaînes ou des cycles. Les embranchements sont des espaces de circulation supplémentaires, sans emplacement de livre. Un atrium à six branches distribue les ailes, les carrefours ont trois passages, les vestibules quatre et les puits permettent les trajets verticaux par escalier ou ascenseur. La première maquette peut relier quatre ailes de quatre salles à un atrium dont les deux autres ouvertures desservent les puits. Tester la connexité et la réciprocité des portes avant de retenir un plan.

Un joueur dans un passage conserve un identifiant local de zone de circulation et une position relative. Les coordonnées GEO identifient les salles. Les espaces de circulation ne gonflent pas le dénominateur des visites. Prévoir un point d’arrivée dégagé pour chaque destination. Le vide vertical laisse deviner les étages dans le brouillard sans les simuler tous.

L’explorateur affiche dans l’ordre multivers, univers, superamas, amas, galaxie, système solaire, planète, continent, pays, région, département, ville, quartier, bâtiment, étage, salle. Chaque choix ajoute un chiffre hexadécimal. Afficher 16 enfants et le chemin sélectionné. Passer des points lumineux aux sphères, puis aux cartes, volumes urbains et intérieurs par changement de scène. Remonter avec `..`. Le niveau géographique est indépendant de la profondeur documentaire.

## 3. Adresses et téléphone

| Entrée | Comportement |
|---|---|
| `::` | Accueil universel |
| `::1` | Première salle de la profondeur zéro |
| `1.2.0` | Sélection d’un territoire dans l’atlas |
| `1.2.0::` | Voyage vers la salle complétée par des zéros |
| `::/::1#2.4.17.203` | Profondeur zéro, première salle, mur 2, étagère 4, livre 17, page 203 |
| `*` | Tirage d’une GEO valide |
| `~` | Dernière destination hors lobby |
| `@pseudo` | Profil, rejoindre seulement avec consentement |

Le téléphone rétro monochrome s’ouvre à la demande. Accueil, composer, coordonnées, scanner de livre, historique, favoris locaux, contacts, messages, groupes, atlas, découvertes, collections, itinéraires, statistiques, réseau et paramètres. Montrer la profondeur active. Une GEO seule s’applique à celle-ci sauf `::` qui ramène toujours au lobby. La commande de retour mémorise aussi la profondeur. Les grands identifiants se copient sans troncature malgré un aperçu court. Prévoir import et export `.babelion`, puis étudier les liens `babelion://`. Afficher origine et destination avant de suivre un lien reçu. Une adresse invalide laisse le joueur sur place.

Le voyage brouille le téléphone puis l’image pendant le chargement, révèle le nouveau lieu et rend le contrôle. Charger hors du rendu courant. En cas d’échec conserver la position initiale, expliquer et proposer de réessayer. Réduction des animations, coupe simple et statut textuel. Ne jamais retarder une arrivée pour finir une animation.

## 4. Lobby et fontaine

| Porte | Fonction et recette |
|---|---|
| 0 Origine | Rejoindre `::1` à profondeur zéro depuis toute instance. |
| 1 Hasard | Tirer huit octets par `crypto.getRandomValues`, rejeter lobby et destinations hors domaine. Animer les 16 chiffres dans 16 zones de bruit de l’image du jeu, sans capture du bureau. |
| 2 Découvertes | Trier les publications accessibles par date ou likes. Un lieu amène au point sûr, un marque-page place devant le livre et ouvre la page. |
| 3 Expéditions | Groupe public, amis ou privé. Le leader propose la GEO. Confirmer ou suivre volontairement, puis circuler librement. Autoriser départ, dissolution, changement de leader et itinéraire associé. |
| 4 Observatoire | Zoom récursif, choix réversible, adresse visible à chaque étape, confirmation au bâtiment ou à la salle. |
| 5 Réminiscence | Restaurer la dernière position valide hors lobby, orientation comprise. Sans historique rester au lobby. Le passage par `::` ne remplace jamais cette valeur. |

Fontaine hexagonale, eau pixelisée, monolithe central et joints dorés. Construire le glyphe cistercien à partir de segments instanciés activés par masque. Unités en haut à droite, dizaines en haut à gauche, centaines en bas à droite, milliers en bas à gauche. Variante Babelion avec triangle ascendant pour 5 et descendant pour 6 avant symétries. Valider visuellement les dix chiffres et leurs combinaisons. Zéro proposé par tige seule. Au-delà de 9 999, ajouter un groupe de quatre chiffres par sculpture. Fournir l’équivalent décimal accessible.

Actualiser toutes les quelques secondes. Indiquer le périmètre du compteur, les sessions actives du réseau connu et l’heure de collecte. Distinguer déconnexion et zéro. Le mouvement de pierre et le son grave sont désactivables. Référence d’étude signalée par le créateur, [notae-elegantissimae](https://github.com/alelouis/notae-elegantissimae). Concevoir les segments indépendamment, vérifier la licence avant toute reprise.

## 5. Contrôles, livre et rendu

| Entrée | Action |
|---|---|
| WASD ou ZQSD, Maj | Marche et course, touches configurables |
| Souris ou glissement | Orienter le regard |
| Clic gauche ou toucher | Livre, interaction, porte ou marche au point accessible le plus proche |
| Clic droit ou retour | Ranger ou revenir |
| Molette ou balayage | Tourner les pages, défiler dans les menus |
| Tab, Échap | Téléphone, puis menu ou fermeture selon le contexte |

Un mouvement manuel interrompt la marche automatique. Donner priorité aux commandes de l’interface, puis aux objets, puis au sol. En saisie, bloquer les raccourcis du monde, libérer le pointeur et préserver la navigation Tab. Prévoir des commandes tactiles explicites et un bouton de retour. La navigation à la souris seule doit permettre tout le parcours de référence.

Chaque mur a cinq étagères de 32 livres. Cibler la face de l’étagère avec un rayon et convertir les coordonnées locales en ligne et colonne. Tester les bords et les interstices. Animer seulement le volume choisi. Consulter, changer de page, sauter à une page, copier le repère et ranger. Ne jamais retirer l’ouvrage chez les autres joueurs.

Esthétique PS1, brutaliste, silencieuse, lumière simulée, textures 32 à 128 px, nearest, sans anticrénelage, ombres dynamiques ni reflets calculés. Rendu interne 320 × 180, variante 426 × 240, agrandissement pixelisé, interface et lecture natives. Distance de visibilité de départ 20 à 40 m. Palette et caractères définis dans [DESIGN.md](DESIGN.md).

- Conserver géométrie, collisions et interactions dans la salle active. Précharger les métadonnées des voisines. Recycler les objets et libérer les ressources GPU des salles sorties du cache.
- Éliminer par champ de vision, puis par ouvertures visibles avec plans de découpe et limite de distance. Gérer cycles, demi-tours et puits. Garder les collisions nécessaires même derrière la caméra.
- Au-delà de 10 m, texture d’ensemble. De 3 à 10 m, rangées. Sous 3 m, livres instanciés. Mutualiser maillages et atlas. Mesurer les appels de rendu.
- Dériver les paramètres visuels de l’adresse canonique et d’un domaine versionné par échelle. Planète, ville et bâtiment transmettent matériaux, lumière, ciel, usure et ambiance. La décoration et les choix graphiques ne changent jamais les pages.

## 6. Réseau et présence

Solo hors ligne après installation PWA, client connecté ou serveur volontaire. Le serveur minimal tient les sessions, groupes, abonnements et événements sociaux. Les livres, décors et pages sont calculés localement. Un navigateur fermé ne sert jamais de nœud. Pas de maillage pair-à-pair obligatoire.

**Paquet de mouvement proposé**, 18 octets de charge utile avant enveloppe. Entiers réseau en ordre grand-boutiste à confirmer par vecteurs communs. La zone et sa génération figurent dans l’enveloppe de lot. Refuser les lots d’une ancienne zone après voyage.

| Décalage | Champ | Octets |
|---|---|---:|
| 0 | Session attribuée par le serveur | 4 |
| 4 | X, Y, Z locaux quantifiés sur 16 bits chacun | 6 |
| 10 | Lacet, inclinaison | 4 |
| 14 | Animation | 1 |
| 15 | Drapeaux d’état | 1 |
| 16 | Séquence circulaire | 2 |

Émettre à 10 Hz en mouvement, interpoler côté client. Vérifier session, bornes locales, séquences y compris retour à zéro, vitesse et transitions de zone. Remplacer les positions périmées avant envoi en cas de congestion. Ne pas perdre les événements fiables de groupe et d’arrivée. BLAKE3 sur lieu canonique versionné pour le routage, vérification de la référence en cas de conflit. Éviter la transmission répétée de grandes coordonnées.

Commencer par salle courante, avant, arrière, dessus et dessous accessibles. Adapter aux connexions des carrefours. Côté client filtrer distance, champ, portes puis occlusion résiduelle. Les membres éloignés du groupe peuvent partager un indicateur grossier avec consentement. Dans le lobby privilégier un seul espace logique. Tester les 16 voisins prioritaires à 10 Hz, 16 suivants à 5 Hz, 64 à 1 Hz et silhouettes agrégées plus loin. Ne jamais présenter ces silhouettes comme des positions exactes. Instances supplémentaires uniquement si les mesures l’imposent, avec regroupement des amis.

**Fédération progressive.** Une racine coordonne accueil, annuaire, versions et statistiques. Nœuds régionaux, communautaires et personnels peuvent se rattacher en arbre ou se joindre directement. Le nœud hébergeant une salle arbitre sa présence. Prévoir identifiants d’événements, dédoublonnage, expiration, prévention des boucles et resynchronisation après partition. Si la racine tombe, conserver lecture, visites et services locaux, indiquer les données incomplètes. Les règles de confiance, les conflits de noms et la coordination entre racines restent à spécifier avant 0.5. Le lobby global dépend encore de son coordinateur.

## 7. Identité, messages et traces

Identité Ed25519 générée localement, clé publique de 32 octets, signature de 64 octets. Employer une bibliothèque maintenue, authentifier par défi unique à durée courte lié au serveur puis utiliser la session. Ne jamais envoyer la clé privée. Prévoir export chiffré, restauration et avertissement en cas de perte. Aucun e-mail obligatoire. Signer les publications persistantes dans un format canonique versionné. Une signature établit l’auteur, la première observation est relative à un nœud et une date. Pas de revendication d’antériorité universelle.

Le chat local, de groupe ou privé consenti reste en mémoire. Propositions de 256 caractères par message, 100 messages par historique et cinq envois par dix secondes. Purger la session à la déconnexion, exclure corps des journaux, télémétrie et sauvegardes. Une copie faite par un destinataire demeure possible. Autoriser lettres latines, accents français, chiffres, espace et ponctuation suivante.

~~~text
.,!?:;/#-_=+~"'^&*()@$%
~~~

Reconnaître uniquement des destinations validées. Afficher le texte sans interprétation HTML. Joindre les longues coordonnées par objet borné au lieu de les injecter dans le fil. L’utilisateur peut bloquer, masquer et quitter. Chaque nœud applique ses quotas, filtres d’alias, règles de publication et limitations anti-spam. Les contenus générés peuvent être offensants. Fournir des commandes de masquage et de signalement pour les publications. Les traces restent une couche facultative, sans effet sur la bibliothèque.

| Objet public | Syntaxe | Action |
|---|---|---|
| Découverte | `@pseudo/#nom` | Visiter un lieu |
| Marque-page | `@pseudo/$nom` | Ouvrir un livre ou une page |
| Itinéraire | `@pseudo/%nom` | Suivre des étapes ordonnées séparées par `&` |
| Collection | `@pseudo/&&nom` | Lire dans l’ordre `+` ou visiter les originaux |

Conserver des listes structurées, échapper les séparateurs à l’export et lier l’objet à la clé de l’auteur. Une collection communautaire a un responsable et des contributeurs autorisés. Montrer les étapes indisponibles et permettre de les sauter. Les favoris personnels restent locaux jusqu’à publication explicite. Likes dédoublonnés par identité et objet, retrait possible. Atlas filtrable par popularité, dates, visites, commentaires, distance à l’origine ou amis. Définir la métrique de distance avant d’activer ce classement.

Une annotation est un mot de marge, budget proposé 24 octets UTF-8. Montrer huit annotations puis ouvrir la liste sur téléphone. Un tag occupe deux rangées de trois mots choisis dans un dictionnaire versionné de 4 096 entrées, soit 72 bits. Stocker surface, coordonnées et rotation. Autoriser sol, murs et montants, exclure volumes, portes et commandes. Limiter par surface et charger seulement à proximité.

Budget brut indicatif de 192 octets par trace avec référence compacte et signature. 3 200 traces valent 614 400 octets, indépendamment de leur répartition. Mesurer séparément index, réplication et stockage des adresses complètes dédupliquées. Paginer les zones denses. Une empreinte seule ne permet pas de retrouver une destination.

## 8. Exploration et progression

Compter une salle après entrée effective, une fois par joueur et une fois par ensemble global de référence. Séparer passages, visites et premières observations. Le retour au même lieu ne fait pas progresser le compteur. Définir les règles anti-automatisation avant tout classement public. Affichage public du pseudo du premier visiteur sur consentement. Distinguer statistiques locales privées et partagées.

Afficher à la fois compte exact, fraction et pourcentage par étage, bâtiment, quartier, ville et profondeur. Un bâtiment complet contient 256 salles, un quartier 4 096 et une ville 65 536, sauf réservations. Exclure lobby et adresses invalides. Afficher en notation scientifique les valeurs non nulles qui s’arrondiraient à zéro. Séparer la progression de la profondeur zéro de celle de tout Babelion.

Conserver des ensembles clairsemés par profondeur, comparer listes triées et Roaring 64. Un million de GEO brutes occupent 8 Mo avant index. Un bitmap dense de 2^64 bits coûterait 2 Eio. HyperLogLog est envisageable pour les estimations fédérées explicitement étiquetées. Il ne prouve ni l’identité d’un premier visiteur ni une visite individuelle. Fusionner par union, jamais par simple somme de nœuds.

## 9. Architecture cible

| Couche | Décision et justification |
|---|---|
| Client | TypeScript, Three.js et WebGL 2 pour contrôler l’instanciation et la résolution. PWA pour le hors-ligne. |
| Moteur | Rust partagé natif et WebAssembly, grands entiers ou blocs bornés. Comparer à BigInt JS pour coût et taille. Exécuter les calculs longs en Worker. |
| Stockage local | IndexedDB pour historique, favoris, visites, fichiers importés et paramètres. Cache applicatif versionné, reprise après mise à jour. |
| Nœud | Rust, Tokio pour les entrées/sorties asynchrones, Axum pour HTTP et WebSocket sécurisé. Files limitées, calculs lourds hors exécuteur réseau. |
| Protocole | Messages binaires versionnés, négociation des versions du monde et du réseau. Refuser une version incompatible sans réinterprétation. |
| Intégrité | BLAKE3 pour empreintes et paramètres procéduraux, Ed25519 pour l’auteur. Comparer le poids WASM à SHA-256 natif avant gel. |
| Déploiement | Client statique, serveur Docker auto-hébergeable et stockage persistant séparé. Choix de base serveur ouvert. |

Le client fonctionne sans compte ni nœud après installation. Un nœud ne reçoit aucun texte de lecture par défaut. Documenter les données visibles par les relais, notamment zone et présence. Prévoir reconnexion, expiration des sessions, export des repères, restauration et migration des données. Versionner le format média indépendamment du protocole et de la décoration. Aucun fichier binaire découvert ne doit s’exécuter automatiquement.

## 10. Budgets et validation

| Mesure | Cible initiale à vérifier |
|---|---|
| Premier chargement compressé | Moins de 5 Mo hors musique facultative, WASM inclus |
| Mémoire client | Moins de 100 Mo additionnels, mesurer GPU séparément |
| Rendu | 60 images/s à 320 × 180, soit environ 16,7 ms par image |
| Lecture | Moins de 10 ms pour une page ordinaire à chaud, isoler import et initialisation |
| Réseau | Moins de 10 Ko/s par client en salle ordinaire, publier aussi le débit réel avec enveloppes |
| Concurrence | Aucune capacité annoncée avant essai. Viser un lobby logique commun. |

À 10 Hz et 18 octets, le débit sortant utile théorique vaut 180 × N × min(N−1, K) octets/s avec K destinataires par joueur. Pour 1 000 joueurs, diffusion totale 179,82 Mo/s, K = 32 donne 5,76 Mo/s. Ne pas extrapoler depuis dix joueurs sans mesurer densité et coût de sélection.

Mesurer 1, 10, 100, 1 000 et 10 000 sessions, puis 100 000 simulées si infrastructure disponible. Comparer foule compacte, salles dispersées, passages simultanés et pertes de liaison. Relever CPU, RAM, files, réseau entrant et sortant, latences p50/p95/p99, FPS, ressources GPU et croissance du cache. Documenter matériel, navigateur, build, durée et population. Tester ordinateur modeste, mobile tactile, AZERTY et QWERTY. Le protocole de recette figure dans [ROADMAP.md](ROADMAP.md).

## 11. Limites et arbitrages

L’exhaustivité porte sur le format choisi. Un livre trouvé ne garantit aucune vérité. La recherche d’un texte doit construire une occurrence compatible et indiquer son remplissage. Elle ne prouve ni découverte historique ni unicité d’un extrait. Un alias dépend de son annuaire. Les longs identifiants autonomes restent indispensables. La disponibilité d’un service social, la persistance d’une adresse et la pérennité de son interpréteur sont trois problèmes distincts. Publier spécification et vecteurs de référence avant de figer la version 1.

