# Babelion • instructions de dépôt

Lire [CODEX.md](CODEX.md) pour l’état courant, [PRODUCT.md](PRODUCT.md) pour les exigences et [ROADMAP.md](ROADMAP.md) pour les critères. Pour le moteur, lire [CORE](docs/CORE.md). Pour une interface, lire [DESIGN.md](DESIGN.md), tokens.css et globals.css.

## Stack et conventions

Répondre et documenter en français, conserver les identifiants de code en anglais. TypeScript strict et Three.js pour le client, Rust partagé avec WASM pour le texte, Tokio et Axum pour le nœud. Garder les fonctions de conversion indépendantes du rendu et du réseau. Ne pas convertir les GEO en Number JS. Ne jamais utiliser un hash comme inverse d’un livre. Préserver la lecture locale, la compatibilité des versions et le symbole `::`.

## Setup et vérification

- Examiner `git status --short` et les manifestes présents. Ce lot documentaire ne fournit pas encore d’application ni de serveur.
- Lancer `python3 scripts/check_docs.py` depuis la racine avec Python 3.11+. Après modification du design, réexécuter le [linter](https://design.dev/ai/design-md-linter/) sur le seul DESIGN.md.
- Lorsqu’un workspace Cargo existe, vérifier `cargo fmt --all -- --check`, `cargo clippy --workspace --all-targets -- -D warnings` et `cargo test --workspace`. Pour le client, employer les scripts réellement déclarés et le gestionnaire du verrou présent.
- Livrer des changements ciblés, des tests de régression et un compte rendu des contrôles exécutés ou bloqués. Mettre à jour CODEX.md après chaque jalon. Ne pas publier de secrets, historique de chat ou clés de joueurs.

## Spécialistes

Voir [SKILLS.md](SKILLS.md). Les profils de revue sont facultatifs. Pour une délégation demandée, préciser le périmètre et consolider les constats avant de modifier les contrats.

