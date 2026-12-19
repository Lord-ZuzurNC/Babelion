# Contrat du monde texte • proposition à éprouver avant 0.2

## Domaine

Alphabet ordonné proposé `abcdefghijklmnopqrstuvwxyz ,.`, soit a à z puis espace U+0020, virgule et point. Aucun accent dans ce profil. La langue du chat est indépendante. Fixer l’ordre avec les vecteurs avant publication. 40 lignes de 80 symboles sans encoder les sauts de ligne, 410 pages par volume. Une salle pleine contient 640 livres et 262 400 pages.

Soit Q = 29^3200 et N = Q^410. Un rang de livre dans [0,N[ demande au pire 6 373 672 bits, soit 796 709 octets ou 1 593 418 chiffres hexadécimaux. Un bloc de page de largeur fixe demande 1 944 octets. Un hash court n’identifie pas de façon réversible les N livres. Les adresses courtes désignent un sous-ensemble.

## Grammaire de travail

- GEO explicite de 16 chiffres hexadécimaux séparés par des points, insensible à la casse en entrée. Une unique occurrence de `::` remplit au moins une position nulle. Canoniser en minuscules, comprimer la plus longue suite de zéros, la première en cas d’égalité. Normaliser sur huit octets avant comparaison. Préserver les zéros intérieurs. Sans compression, moins de 16 chiffres indique un chemin dans l’atlas.
- Profondeur D en hexadécimal non signé sans zéros initiaux. `::` abrège zéro. Pour une compression interne, fixer la largeur au nombre de chiffres de D maximal et utiliser une seule suite `::` entre chiffres hexadécimaux contigus. Préférer la forme minimale sans compression si plus courte. Le slash sépare les deux espaces de compression.
- FULL = `D/GEO#mur.étagère.livre.page`. Champs documentaires décimaux indexés à partir de 1. Bornes 4, 5, 32, 410. Refuser négatifs, fractions, caractères inattendus, adresses trop longues, deux compressions dans un champ ou dépassements. Vérifier la longueur avant conversion. Un repère de livre omet la page et s’ouvre sur 1. Pour les échanges, joindre version, type de média et adresse normalisée. Définir le conteneur binaire avant gel.
- Réserver GEO zéro dans toutes les profondeurs pour le même lobby extérieur au catalogue. Refuser un livre au lobby. Les coordonnées de circulation ne sont pas publiables comme livres. Ce choix simplifie le calcul et doit être confirmé.

## Rang et inverse

G = 2^64 − 1 salles utilisables par profondeur pleine. Pour g entre 1 et G, mur m, étagère e et livre l, calculer en entiers exacts.

~~~text
slot = ((m - 1) * 5 + e - 1) * 32 + l - 1
r = (D * G + g - 1) * 640 + slot
Dmax = (N - 1) div (640 * G)
~~~

Accepter uniquement r < N. La dernière profondeur et la dernière salle peuvent être partielles. Nombre de salles documentaires = plafond(N / 640). Inverse par divisions euclidiennes, où divmod donne quotient et reste.

~~~text
room, slot = divmod(r, 640)
D, g0 = divmod(room, G)
wallShelf, l0 = divmod(slot, 32)
m0, e0 = divmod(wallShelf, 5)
g, m, e, l = g0 + 1, m0 + 1, e0 + 1, l0 + 1
~~~

Ces divisions inversent le rangement, car chaque reste a exactement la largeur du champ retiré. La page est un curseur dans le livre. Même rang pour les pages 1 et 410. Cas de référence, rang 0 → `::/::1#1.1.1.1`, 639 → `::/::1#4.5.32.1`, 640 → `::/::2#1.1.1.1`, 640G → `1/::1#1.1.1.1`.

## Lecture directe et recherche

Décomposer r en 410 chiffres en base Q, de poids faible en premier. Appeler B0 le premier chiffre. Une permutation est un mélange sans doublon que l’on peut inverser. Déterministe signifie que les mêmes entrées produisent toujours les mêmes sorties. Modulo désigne le reste, comme 17 mod 5 = 2.

Piste simple à tester, indépendante de toute fonction de sécurité. P0 = F(B0), avec F une permutation fixe du domaine des pages. Pour chaque autre indice i, Pi = (Bi + décalage(version,B0,i)) mod Q. Dériver un décalage reproductible de 3 200 symboles en fixant l’encodage des paramètres et le procédé de conversion. Pour éviter un biais avec des octets uniformes, garder les octets inférieurs à 232 puis prendre le reste par 29. Le choix de F et du générateur reste ouvert. Une simple translation de la première page rendrait les pages voisines trop similaires.

Pour inverser, récupérer B0 avec F inverse, soustraire chaque décalage modulo Q puis recomposer le rang. Chaque étape est bijective à B0 fixé. Tester exhaustivement une miniature avec les mêmes conventions. Pour chercher un extrait, choisir page, position et remplissage, fixer B0 si nécessaire et calculer les blocs concernés. Afficher l’occurrence construite. La recherche de toutes les occurrences est hors périmètre.

**Coût réel.** Une FULL géographique arbitraire doit être lue puis convertie en blocs. Cette étape peut toucher toute l’adresse. Séparer import à froid et lecture après indexation. Proposer un conteneur local à blocs fixes ou clairsemés, zéros implicites, pour accéder à B0 et Bi seuls. Valider chaque bloc < Q, la taille et la cohérence du format. Pour les petites GEO, les blocs supérieurs sont nuls. Ne jamais régénérer les 409 autres pages pour lire la page 203.

## Recette avant gel

Tester extrêmes 0, N−1, N, frontières d’étage et profondeur, sérialisation canonique, caractères répétés, inverse texte complet, alias expiré, import corrompu et lecture sans nœud. Comparer octet pour octet Rust natif, WASM et deux navigateurs. Conserver les vecteurs versionnés dans le dépôt. Un changement de permutation, alphabet ou ordre d’octets crée une nouvelle version lisible en parallèle.

