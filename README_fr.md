# <img src="client/src/aleph.svg" width="48" alt=""> <img src="client/src/babelion.svg" width="220" alt="Babelion">

[English](README.md) · Français

Explore une immense bibliothèque en 3D et en pixel art. Promène-toi entre les étagères, franchis une porte au hasard et garde tes salles préférées dans le téléphone du jeu.

<sub>Essaie dans ton navigateur, sans installation : [aperçu de la rc.3](https://lord-zuzurnc.github.io/Babelion/) (Candidate) · [aperçu de la rc.4](https://lord-zuzurnc.github.io/Babelion/beta/) (Candidate).</sub><br>
<sub>Les données de jeu des démos sont temporaires : recharger ou fermer l’onglet les efface. Ces démos ne s’installent pas comme application, et l’export, l’import de sauvegarde et le stockage persistant y sont désactivés. Aucune n’est une version officielle.</sub>

## Jouer à Genesis · v0.1.0-rc.4

Version candidate de Genesis v0.1.0, pas une version stable. Voir les [notes de version et limites connues](docs/GENESIS.md) (en anglais).

**Première visite ?** À la fontaine d’Aleph, choisis **Parler au guide** puis **Guide-moi**. Suis ses messages sur ton téléphone. Tu peux interrompre, reprendre ou quitter la visite à tout moment.

**1. Récupère l’application Web.** Tu peux jouer hors ligne, sans compte ni serveur. Télécharge [babelion-web-0.1.0-rc.4.zip](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.4/babelion-web-0.1.0-rc.4.zip), extrais-le dans un dossier `babelion-web` et sers-le sur `localhost`, par exemple avec `python3 -m http.server 8080 --bind 127.0.0.1 --directory babelion-web`. Ouvre ensuite `http://127.0.0.1:8080`. Ouvrir `index.html` via `file://` ne fonctionne pas. Dès que le téléphone affiche **Prêt hors ligne.**, tu peux l’installer comme application.

Alternative de bureau · [Windows 64 bits (.exe)](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.4/Babelion_0.1.0-rc.4_x64-setup.exe) · [Linux (.deb)](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.4/Babelion_0.1.0-rc.4_amd64.deb) · [Linux (AppImage)](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.4/Babelion_0.1.0-rc.4_amd64.AppImage)

Sous Windows, lance le fichier `.exe`. Sous Linux, ouvre le `.deb` avec la logithèque ou autorise l’exécution de l’AppImage dans ses propriétés.

**2. Choisis ta langue et ton réticule, puis clique sur Origine.** Clique au sol pour marcher et fais glisser la souris pour regarder autour de toi. Pour découvrir une autre bibliothèque, ouvre **Téléphone → Hasard**.

**3. Envie de tester un serveur ?** Ouvre **Téléphone → Serveur · Test HTTP**.

- **Serveur existant** — Saisis l’adresse fournie par la personne qui l’héberge, par exemple `https://bibliotheque.example.org`, puis clique sur **Tester**.
- **Ton propre serveur** — Sur un PC Linux, installe aussi le paquet serveur AMD64. Saisis ensuite `http://127.0.0.1:8080` et clique sur **Tester**.

Télécharger le serveur · [Linux PC (AMD64)](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.4/babelion-server_0.1.0-rc.4_amd64.deb) · [Linux ARM64 (Raspberry Pi)](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.4/babelion-server_0.1.0-rc.4_arm64.deb) · [Docker Compose](https://github.com/Lord-ZuzurNC/Babelion/releases/download/v0.1.0-rc.4/docker-compose.yml)

**Que permet cette préversion ?** Le test affiche la version du serveur et son temps de réponse. Tu joues encore en solo. Tu peux prendre un livre en main. La lecture et le multijoueur arriveront plus tard.

<details>
<summary>Utiliser Docker ou un Raspberry Pi</summary>

Avec Docker, télécharge le fichier Compose et lance `docker compose up -d` dans son dossier. Sur le même PC, teste `http://127.0.0.1:8080`.

Sur un Raspberry Pi sous Linux 64 bits, choisis le serveur ARM64. Par défaut, le serveur accepte uniquement les connexions depuis la machine qui l’héberge. Pour le joindre depuis un autre PC, configure un accès HTTPS en suivant le [guide d’hébergement en anglais](docs/GENESIS.md), puis saisis cette adresse dans le jeu.

</details>

[Préversion précédente (bêta 5)](https://github.com/Lord-ZuzurNC/Babelion/releases/tag/v0.1.0-beta.5) · [Guide de jeu](#explorer) · [Contribuer](#contribuer) · [Architecture](#architecture) · [Mesures](#mesures) · [Feuille de route en anglais](ROADMAP.md)

## Explorer

Dans **Téléphone → Confort**, tu peux changer le réticule, sa couleur et son contour. Si les rotations rapides te gênent, essaie une limite de 180°/s ou réduis la sensibilité de chaque axe. Les animations sont douces par défaut. Choisis **Désactivées** pour figer Aleph et passer les effets de voyage. Le cadrage automatique limite le champ de vision horizontal sur les écrans larges. Les angles manuels sont verticaux. La résolution automatique utilise 180p dès 540 pixels de hauteur de fenêtre, 135p entre 405 et 539 et 90p en dessous.

Pour changer de langue, ouvre **Téléphone → Langue**. Le jeu mémorise ton choix sur cet appareil.

**AppImage Linux.** Pour garder les pixels nets, le jeu désactive par défaut le rendu DMA-BUF de WebKit. En cas de problème graphique ou de baisse de performances, essaie `WEBKIT_DISABLE_DMABUF_RENDERER=0 ./Babelion_0.1.0-rc.4_amd64.AppImage`. Le paquet DEB conserve le réglage du système.

> Tout ce qui peut être écrit a déjà été écrit.<br>
> Tout ce qui peut être vu a déjà été vu.<br>
> Tout ce qui peut être entendu résonne déjà quelque part.<br>
> Il ne reste plus qu’à le trouver.<br>
> Bienvenue dans Babelion.

### Première balade

1. Tu arrives sur **Aleph ℵ**, l’île flottante à l’adresse `::`. C’est le seul endroit où tu trouveras une fontaine. Clique ou appuie sur **0 · Origine** pour rejoindre la première salle de lecture, `::1`.
2. Clique au sol pour te rapprocher d’une étagère. Fais glisser la souris ou le doigt pour regarder autour de toi. Repère un livre facile à reconnaître.
3. Choisis **Retour**, puis emprunte la porte **5 · Réminiscence** sur Aleph. Tu devrais retrouver le même livre devant toi, à la même distance.
4. Passe sous l’arche **Suivante** pour changer de salle, puis retourne-toi et emprunte **Précédente** pour revenir. Tu peux marcher jusqu’à l’ouverture ou sélectionner l’arche. Les salles vont par paires (`::2` avec `::3`, etc.) grâce à une ouverture qui ne retire aucune étagère. `::1` n’a pas de partenaire `::0`. Un couloir relie chaque carrefour à l’atrium. Les quatre carrefours sont identiques : cinq accès, le hall et quatre salles, plus un mur. Le téléphone affiche un plan local, et une tablette dépliable l’affiche sur les grands écrans. **Retour** te ramène sur Aleph. **Réminiscence** peut aussi te ramener dans un passage.
5. Dans l’atrium, entre dans l’**Escalier**. Choisis **Monter** ou **Descendre** (Page haut ou Page bas) pour suivre les marches suspendues, étage par étage. Retourne-toi pour retrouver l’arche de l’atrium.
6. Dans l’**Ascenseur**, sélectionne **Choisir l’étage** ou clique sur une tablette de la dalle. Le signe de gauche indique le nombre d’étages (16), celui de droite l’étage actuel. Choisis une destination de 0 à F. La réduction des animations rend le trajet instantané. Si tu choisis **Retour** en chemin, tu rejoins Aleph et **Réminiscence** garde en mémoire le palier de départ.
7. Sur Aleph, essaie **1 · Hasard** pour découvrir une salle au hasard. Les salles `::1` et `::2` sont sur la même planète. Compose `8::` pour voir une bibliothèque froide, `3::` pour des étagères dorées ou `b::` pour des ruines.

### Commandes

| Action | Commande |
|---|---|
| Marcher ou courir | ZQSD ou WASD, avec Maj pour courir. Sur écran tactile, maintiens une flèche et **Courir**. |
| Regarder autour de toi | Fais glisser la souris ou le doigt, ou tourne avec les flèches gauche et droite. |
| Voyager | Clique sur une porte, place-toi face à elle et appuie sur Entrée, ou ouvre le **Téléphone** avec Tab. |
| Revenir | Clic droit ou **Retour**. |

Dans **Téléphone → Touches**, tu peux modifier les quatre touches de déplacement et celle de course. Chaque touche ne peut servir qu’à une action. Les flèches restent disponibles. Les réglages sont conservés sur cet appareil si le stockage local est disponible. **Réinitialiser les touches** rétablit les commandes d’origine. Sur écran tactile, maintiens une direction avec un doigt et fais glisser l’autre pour regarder autour de toi.

Choisis **Lampe** pour éclairer les étagères de la main gauche. Clique sur le dos d’un livre pour le prendre de la main droite. Si le téléphone est sorti, clique sur un livre visible ou appuie sur **Livre** pour saisir celui au centre de l’écran. Il faut une main libre. **Reposer** remet le livre à sa place. Quand tu ranges le téléphone, le livre passe dans ta main droite. Un voyage le renvoie sur son étagère.

### Téléphone et voyages

Ouvre le **Téléphone** pour voir tes coordonnées et tes raccourcis. Sélectionne **Composer une GEO** ou commence à écrire pour déployer le clavier. La touche **::** du bas insère les deux caractères. **Accueil** replie le clavier sans effacer ta saisie. **Ranger** remet le téléphone dans ta poche.

Compose `::` pour Aleph, `::1` pour la première salle, `*` pour une destination aléatoire et `~` pour revenir au dernier lieu mémorisé. Un chemin partiel comme `1.0.a` désigne une région du futur atlas. Ajoute `::` pour obtenir l’adresse d’une salle. Une adresse incorrecte te laisse sur place. **Réminiscence** conserve ta position exacte pendant la session.

Avec les animations normales, lors d’un saut, le décor se replie vers **::** puis s’ouvre sur ta destination. **Hasard** révèle les 16 chiffres hexadécimaux sur quatre rangées, zéros initiaux compris. Appuie sur une touche ou touche l’écran pour interrompre l’effet. Si tu as réduit les animations, retrouve l’adresse en haut de l’écran. En cas d’échec, **Réessayer** relance le voyage et **Retour** conserve ta vue actuelle.

### Retrouver et partager une salle

Appuie sur les coordonnées sous **Babelion**. **Copier la GEO** copie l’adresse complète de la salle. **Partager** ouvre le menu de partage du système si disponible. Seule l’adresse est transmise. Le nom du favori reste privé. Les passages n’ont pas d’adresse de salle.

Saisis un nom et sélectionne **Ajouter aux favoris**. Depuis **Favoris**, tu peux rejoindre, renommer ou supprimer une salle enregistrée. L’**Historique** conserve les 64 dernières salles distinctes, de la plus récente à la plus ancienne, hors Aleph et passages. Deux appuis suffisent pour le vider sans toucher aux favoris.

Les deux listes restent sur cet appareil, dans l’application ou le navigateur utilisé. Effacer les données du site les supprime. Si le stockage est indisponible, le téléphone t’avertit et la liste concernée reste utilisable pendant la session.

### Fontaine et présence simulée

Ouvre **Téléphone → Fontaine · Simulation** pour essayer un nombre ou simuler une déconnexion. Si les animations sont actives, le nombre change toutes les cinq secondes en mode automatique. Une tige dorée seule représente zéro. Une face vide indique une déconnexion. Lis les groupes de quatre chiffres de haut en bas. Pour 10 000, un 1 flotte sur une colonne de basalte au-dessus du zéro.

Sur la tranche du téléphone, le total simulé du réseau apparaît au-dessus du nombre local. **Fontaine · Simulation** affiche leur équivalent décimal. En attendant les présences réelles prévues pour Nexus, la simulation attribue la moitié du total à Aleph et un quart à un bâtiment.

## Contribuer

### Lancer le jeu en local

Installe Git, Node.js 26 avec npm, Python 3.11 ou plus récent pour les contrôles documentaires et un navigateur compatible WebGL 2. Depuis la racine du dépôt, exécute ces commandes.

```sh
python3 scripts/check_docs.py
cd client
npm ci
npm run dev
```

Ouvre l’adresse locale affichée par Vite. Aucun compte ni serveur de jeu n’est nécessaire. Le jeu propose six langues, dont le français.

### Vérifier une modification

Depuis `client/`, utilise les commandes suivantes.

| Commande | Vérification |
|---|---|
| `npm test` | Tests de régression Node de la branche actuelle |
| `npm run build` | Vérification TypeScript stricte et compilation de production dans `dist/` |
| `npm run test:mutation` | Stryker modifie un élément de logique à la fois et relance les tests |

Par exemple, remplacer `geo > maxGeo` par `geo >= maxGeo` exclut la dernière salle. Un bon test détecte cette erreur. Pour chaque mutation survivante, vérifie si le comportement change réellement. Si oui, ajoute un test de régression ciblé. Examine séparément les dépassements de délai. Le score global minimal est de 95 %. Stryker sert uniquement au développement.

Commence par les [exigences du produit](PRODUCT.md) et les [critères de validation](ROADMAP.md). Utilise une branche par étape et consigne les vérifications et les questions ouvertes avant la fusion. Consulte les [consignes de contribution](AGENTS.md) pour le nettoyage des branches et le [guide graphique](DESIGN.md) pour les changements visuels.

## Architecture

### Fonctionnement actuel

Le module TypeScript des adresses fonctionne indépendamment de Three.js. Il analyse et normalise les adresses, puis mémorise la dernière position et les angles de la caméra dans la salle. Un passage par Aleph préserve ces données. Le jeu dessine la scène 3D sur une petite surface et superpose les commandes à la résolution de l’écran.

Une GEO contient 16 chiffres hexadécimaux, soit 64 bits. En JavaScript, utilise un `bigint`. Huit octets identifient un lieu à une profondeur donnée. Zéro est réservé à Aleph. Un seul `::` remplace les zéros manquants. À l’écriture, abrège la plus longue suite de zéros, ou la première en cas d’égalité.

### Comment les livres recevront leur adresse

Le [format de texte proposé](docs/CORE.md) prévoit 40 lignes de 80 symboles par page, un alphabet de 29 symboles et 410 pages par livre. Cela donne `Q = 29^3200` pages possibles et `N = Q^410` livres possibles. Une salle contient `4 × 5 × 32 = 640` livres.

Une seule couche de salles ne suffit pas. Le modèle ajoute une profondeur entière `D` supérieure ou égale à zéro. Pour une salle `g` comprise entre 1 et `G = 2^64 − 1`, la numérotation des murs, des étagères et des livres commence à 1.

```text
slot = ((wall − 1) × 5 + shelf − 1) × 32 + book − 1
rank = (D × G + g − 1) × 640 + slot
```

À la profondeur zéro, la première salle contient les rangs 0 à 639. La deuxième commence à 640. Il faut rejeter les rangs supérieurs ou égaux à `N`, car la dernière salle peut être incomplète. La division entière par 640 donne l’indice de la salle et le reste donne l’emplacement. Le numéro de page indique la position dans le volume.

Pour accéder directement à la page 203, le décodeur proposé utilise le premier bloc et le bloc 202, en comptant à partir de zéro. L’indexation évite de régénérer les 409 autres pages. Importer une adresse complète quelconque peut toutefois nécessiter sa lecture intégrale. La permutation et les implémentations native et WebAssembly restent à valider.

### Économiser des octets et du travail de rendu

- **Pixels.** Au format 16/9, une image de 160 × 90 contient 14 400 pixels, soit le quart d’une image de 320 × 180. Le rendu est local. La résolution change le coût graphique sans modifier le trafic du serveur.
- **Géométrie.** Les étagères et les dos des livres sont des instances du même bloc. Le jeu met à jour un tampon d’instances à l’arrivée, réutilise deux scènes et saute le rendu quand la caméra et la scène restent immobiles.
- **Adresses.** Une GEO compacte occupe huit octets. Le rang complet d’un livre peut en demander 796 709. Une empreinte courte peut vérifier une adresse, mais ne permet pas de reconstruire tous les livres.
- **Présence.** Le paquet de déplacement envisagé occupe 18 octets, dont 4 pour la session, 6 pour la position, 4 pour l’orientation, 2 pour l’animation et les indicateurs, et 2 pour le numéro de séquence. Regrouper les mises à jour permet de partager l’identifiant de zone. Le serveur pourra écarter les mouvements périmés tout en garantissant la livraison des événements de voyage.

Pour `P` joueurs en mouvement à 10 mises à jour par seconde et au plus `K` destinataires par joueur, le débit sortant estimé est de `180 × P × min(P − 1, K)` octets/s. Pour 1 000 joueurs et 32 destinataires, cela donne 5,76 Mo/s avant encapsulation. Cette estimation concerne le futur serveur multijoueur. Voir la [proposition de protocole](PRODUCT.md).

### Compiler et tester l’application Web

L’application Web progressive (PWA) est le client officiel. Voir la [transition et ses contrats](ROADMAP.md#client-transition--beta-6-to-stable). Les téléchargements précédents restent publiés et la version de bureau ci-dessous reste disponible jusqu’à la validation de la version stable.

- **Compiler.** Dans `client/`, lance `npm ci` puis `npm run build`. Le client complet est écrit dans `client/dist`.
- **Servir.** Héberge `client/dist` sur n’importe quel serveur statique. Le service worker exige HTTPS ou `localhost`. En HTTP simple ailleurs, le jeu se charge mais ne peut être ni installé ni mis en cache.
- **Hors ligne.** Après un premier chargement réussi, le navigateur rouvre le jeu sans réseau. Avant ce premier chargement, rien n’est en cache.
- **Installer.** Attends le statut **Prêt hors ligne.** dans le téléphone. Si le navigateur propose l’installation, le téléphone affiche un bouton **Installer Babelion**. Sinon, installe depuis le navigateur (barre d’adresse ou menu, **Ajouter à l’écran d’accueil** sur mobile). Il n’y a pas d’installateur à télécharger.
- **Mettre à jour.** Une nouvelle version prend le relais après la fermeture de tous les onglets et fenêtres de Babelion.
- **Archive ZIP.** Extrais-la et sers le dossier en HTTP sur `localhost` (ou en HTTPS ailleurs). Ouvrir `index.html` en `file://` ne fonctionne pas.
- **Limites par origine.** Le cache, les réglages et les favoris appartiennent à une seule origine (schéma, hôte et port). `http://localhost:8080` et `https://library.example.org` ne les partagent pas, et le navigateur peut les effacer.
- **Sauvegarder.** Dans une application Web normale (pas les démos), **Confort** contient une section **Sauvegarde**. L’export écrit un seul fichier JSON versionné avec ta langue, tes réglages, tes favoris, ton historique et ton dernier lieu. L’import remplace les données actuelles après confirmation. Le stockage persistant n’est demandé que sur ta demande, et c’est le navigateur qui l’accorde ou non.
- **Venir de l’application de bureau.** Utilise la version de bureau rc.3 : exporte la sauvegarde, qui arrive dans ton dossier Téléchargements, puis importe-la dans l’application Web. L’application de bureau de la bêta 5 n’a pas d’export. Tant que tu n’as pas importé, ne désinstalle pas l’application de bureau et ne supprime pas son profil.
- **Tester.** Lance `node scripts/perf/pwa.mjs` sur la version compilée pour vérifier l’enregistrement, le rechargement hors ligne et le chemin de mise à jour.

Les bêtas 6 à 9 n’ont jamais été publiées. La bêta 6 (Universality) et la bêta 7 (Portability) sont archivées, avec les résultats locaux de la bêta 7 dans la [feuille de route](ROADMAP.md#portability--v010-beta7). La bêta 8 (Compatibility) est archivée, avec ses résultats automatisés sur trois moteurs de navigateur dans [docs/compatibility.md](docs/compatibility.md). La bêta 9 (Performance) est archivée et n’est plus servie, avec ses mesures dans [docs/perf/beta9.md](docs/perf/beta9.md). La candidate rc.1 est mesurée dans [docs/perf/rc1.md](docs/perf/rc1.md) et n’est plus servie. La première démo ci-dessus est la rc.2 : la rc.1 plus quatre corrections sur PC (tourner la caméra téléphone ouvert, reposer le livre tenu, plans de l’atrium qui masquent les panneaux, retour par l’entrée Aleph du téléphone dans la visite guidée), avec 88 tests client et un score de mutation de 95,59 %. La seconde démo est la rc.3 : plans de l’atrium en dalles hexagonales de basalte flottantes, avec des étiquettes vectorielles fixes et un seul repère Atrium ambré (16 salles par étage, 15 à l’étage d’origine), et un sol d’Aleph en filtrage au plus proche fixe, sans mipmaps, avec une gravure plus large et moins contrastée pour réduire le scintillement, avec 91 tests client et un score de mutation de 95,82 %. Les mesures de la rc.1 restent la dernière passe de performance complète. Le matériel réel, Safari et les tests avec de vrais joueurs restent à faire. Résultats locaux de la bêta 6 sur une seule machine, non garantis : 65 tests client, six langues en cinq tailles. Dans Chromium (SwiftShader, profil persistant, `localhost`), serveur Rust arrêté, un nouveau processus du navigateur a ouvert Aleph hors ligne et rejoint `::1`, le contrôle d’installabilité CDP n’a renvoyé aucune erreur et `/health` n’est pas mis en cache. L’installation réelle dans un système et les autres navigateurs restent à contrôler. `gzip -9cn` par fichier sur `dist`, hors HTTP : 179 889 o avant, 183 882 o après. Sur 100 voyages en 960 × 540, avant → après : médiane 46,7 → 46,7 ms, p95 52,7 → 52,9 ms, p99 170,9 → 158,8 ms, total 4 992 → 5 030 ms, delta du tas JS +273 032 contre +274 244 o, image p50 16,7 ms.

### Construire les paquets

Installe les [prérequis de Tauri 2](https://v2.tauri.app/start/prerequisites/). Dans `client/`, lance `npm ci`, puis `npm exec -- tauri build --bundles deb,appimage -- --locked` sous Linux. Sous Windows, remplace `deb,appimage` par `nsis`. L’application embarque la version Web compilée.

Pour le serveur Linux, compile d’abord le client Web. Depuis la racine, lance `cargo build --manifest-path server/Cargo.toml --release --locked`. En développement, démarre le serveur avec `server/target/release/babelion-server --root client/dist`. Sur l’architecture cible, utilise `scripts/package-server.sh` avec debhelper installé ou `docker build -t babelion-server .`. Le conteneur embarque le binaire natif et la version Web.

## Mesures

Le [bilan des performances v0.0.13b](docs/perf/README.md) compare 1 à 100 sessions dans Aleph, dans quatre salles ou dans des salles séparées. Le client partage les textures des passages et actualise uniquement la partie occupée des tampons d’instances. Les essais réseau se déroulent séparément du jeu hors ligne.

### Premiers prototypes

Le prototype Movement (`v0.0.4b`) a été testé en version de production sous Chromium 155 sans interface, sous Linux avec un Intel Core i7-13700KF et un rendu WebGL logiciel. Après échauffement, la vue tactile émulée mesurait 390 × 844 pixels CSS et le tampon de rendu 42 × 90 pixels. Chaque cycle revenait à Aleph et rouvrait la salle mémorisée par téléphone, avec une attente d’une image après chaque transition.

| Mesure | Résultat |
|---|---|
| HTML, CSS et JavaScript de production, estimation gzip de Vite | 140,63 Ko au total |
| 100 allers-retours | 3,32 s |
| Durée d’un aller-retour, p50 / p95 / p99 | 33,3 / 33,6 / 33,8 ms |
| Mémoire JavaScript après ramasse-miettes forcé, avant → après | 4,55 → 4,72 Mo |

Ces durées incluent les deux attentes. Elles ne permettent ni d’isoler le coût d’une image ni de garantir 60 images/s en continu. Une seule comparaison mémoire ne suffit pas à exclure une fuite. Ces essais ne mesuraient pas la mémoire totale du processus, le GPU, les téléphones physiques ni le trafic réseau réel.

Fountain ajoute 1,17 Ko à Atrium, soit 143,51 Ko au total après compression gzip estimée. Sous Chromium en rendu logiciel, 100 allers-retours entre Aleph et la salle précédente ont pris 33,3 ms par trajet aller-retour en médiane et 33,5 ms au p95, avec deux attentes d’image. La mémoire JavaScript après ramasse-miettes forcé est passée de 4,84 à 4,95 Mo.

Pour comparer deux versions, garde le même appareil, le même navigateur, les mêmes dimensions et le même état du cache. Note le commit et les tailles gzip de `npm run build`. Répète le parcours 100 fois en vérifiant les deux destinations à chaque tour. Présente la distribution des durées séparément des mesures mémoire. Les [objectifs initiaux](PRODUCT.md) servent de référence.

## Licence

[MIT](LICENSE)
