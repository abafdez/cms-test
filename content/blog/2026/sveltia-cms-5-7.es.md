---
title: 'Sveltia CMS 5.7: ImageKit y una vista previa que señala'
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
summary: La versión 5.7 añade ImageKit como almacenamiento de medios, y la vista previa indica a qué campo vas a saltar.
updated: ''
---

Sveltia CMS 5.7.0 salió el 9 de diciembre de 2026, seguida de cuatro versiones de corrección en tres días. Destacan dos cambios.

## ImageKit se suma a los proveedores de medios

[ImageKit](https://imagekit.io) ya puede ser uno de los proveedores de almacenamiento de medios, junto a Cloudinary, Uploadcare y los servicios compatibles con S3. Se configura en `media_libraries.imagekit` y abre el propio widget de ImageKit, así que no hace falta poner ninguna clave de API en el archivo de configuración.

## La vista previa señala el campo

Al hacer clic en una parte de la vista previa ya se saltaba al campo que la contiene. Ahora, al pasar el ratón por encima, ese campo se resalta antes, para que veas adónde te llevará el clic. También funciona con plantillas de vista previa personalizadas, siempre que marquen sus elementos con `data-key-path`.

## Versiones de corrección

Las versiones 5.7.2 a 5.7.5 corrigen errores y traen pequeñas mejoras. Los bancos de pruebas cargan la última versión desde unpkg, así que las recibieron sin cambiar nada.

Los detalles están en las [notas de la versión](https://github.com/sveltia/sveltia-cms/releases/tag/v5.7.0).
