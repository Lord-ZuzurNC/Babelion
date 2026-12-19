---
name: babelion-check
description: Vérifier une modification de Babelion touchant aux adresses, au design ou aux documents de référence.
---

1. Lire le diff et repérer le contrat concerné dans PRODUCT.md et docs/CORE.md.
2. Exécuter python3 scripts/check_docs.py à la racine. En cas de changement CSS, comparer les composants, les couleurs et les états de focus à DESIGN.md.
3. Pour un parseur, vérifier les alias de zéro, le premier livre, les dépassements et la dernière salle partielle. Comparer les vecteurs aux tests applicatifs lorsqu’ils existent.
4. Signaler les divergences par fichier et fournir un test de reproduction. Séparer preuves, tests sur miniature et hypothèses.

