---
name: Babelion
description: Bibliothèque hexagonale de basalte, papier ivoire et or mat.
colors:
  primary: "#F6CB72"
  on-primary: "#111518"
  background: "#111518"
  surface: "#20282C"
  on-surface: "#F3EEE1"
  secondary: "#B6C7CC"
  error: "#FFA59A"
typography:
  h1:
    fontFamily: Georgia
    fontSize: 2rem
    fontWeight: 700
  body-md:
    fontFamily: system-ui
    fontSize: 1rem
    fontWeight: 400
  address:
    fontFamily: monospace
    fontSize: 1rem
    fontWeight: 400
rounded:
  sm: 2px
spacing:
  sm: 8px
  md: 16px
  lg: 24px
components:
  phone:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
  status:
    backgroundColor: "{colors.background}"
    textColor: "{colors.secondary}"
  alert:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.error}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
    padding: "12px 20px"
---
# Babelion

## Overview

Le logo :: forme quatre points carrés. Dans le lobby, la fontaine dorée guide le regard entre six arches de basalte. Le brouillard masque les étages lointains. Le téléphone apparaît sur demande.

## Colors

Or pour action et focus, ivoire pour lecture, gris bleu pour métadonnées. Une erreur associe texte et couleur.

## Typography

Georgia pour titres et livres, system-ui pour commandes, monospace pour coordonnées copiables. Garder le texte à résolution native.

## Layout

Grille de 8 px. Marges de 16 px sur mobile, 24 px sur ordinateur. Limiter la lecture à 80 caractères par ligne et proposer un mode fluide.

## Elevation & Depth

Distinguer les plans par la lumière et le brouillard. Superposer le téléphone sur un fond opaque. Éviter les ombres dynamiques.

## Shapes

Hexagones pour architecture, coins de 2 px pour commandes. Conserver la silhouette des quatre points à 16 px.

## Components

Bouton principal de 44 px minimum, contour de focus visible. Afficher la progression du voyage et une commande de retour en cas d’échec.

## Do's and Don'ts

Respecter la réduction des animations. Remplacer le bruit par une coupe franche. Éviter les flashs et la pixellisation des menus.
