---
title: 'Sveltia CMS 5.7 : ImageKit, et un aperçu qui montre le champ'
date: 2026-12-09
draft: false
featured: true
authors:
  - leo-brandt
category: releases
tags:
  - release
  - media
  - preview
cover: /uploads/blog/sveltia-5-7.svg
summary: La version 5.7 ajoute ImageKit au stockage des médias, et l’aperçu indique le champ vers lequel un clic mène.
updated: ''
---

Sveltia CMS 5.7.0 est sortie le 9 décembre 2026, suivie de quatre versions correctives en trois jours. Deux changements se distinguent.

## ImageKit rejoint les fournisseurs de médias

[ImageKit](https://imagekit.io) peut désormais servir de stockage des médias, aux côtés de Cloudinary, d’Uploadcare et des services compatibles S3. Il se configure sous `media_libraries.imagekit` et ouvre le widget d’ImageKit lui-même : aucune clé d’API dans le fichier de configuration.

## L’aperçu montre le champ

Un clic dans l’aperçu menait déjà au champ correspondant. Désormais, au survol, ce champ est mis en évidence avant le clic. Cela fonctionne aussi avec les modèles d’aperçu personnalisés qui marquent leurs éléments avec `data-key-path`.

Les détails sont dans les [notes de version](https://github.com/sveltia/sveltia-cms/releases/tag/v5.7.0).
