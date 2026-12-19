# Outils de travail du dépôt

| Invocation | Usage |
|---|---|
| [$babelion-check](.agents/skills/babelion-check/SKILL.md) | Vérifier les contrats et la cohérence des fichiers |
| [$babelion-perf](.agents/skills/babelion-perf/SKILL.md) | Préparer et interpréter un benchmark |
| [babelion-core](.codex/agents/babelion-core.toml) | Revue des invariants et formats |
| [babelion-render](.codex/agents/babelion-render.toml) | Revue du rendu et des entrées |
| [babelion-network](.codex/agents/babelion-network.toml) | Revue du protocole et de la charge |

Les fichiers SKILL.md individuels déclarent les compétences. Ce répertoire ne contient pas de service ni d’agent lancé en arrière-plan. Exemple de demande de revue après implémentation : « Utilise babelion-render pour examiner le parcours de la porte 5, sans modifier les fichiers. »

