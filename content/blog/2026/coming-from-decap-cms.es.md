---
title: ¿Vienes de Decap CMS? Cambia una etiqueta script
date: 2026-11-20
draft: false
featured: false
authors:
  - mara-okafor
  - ines-calvo
category: migration
tags:
  - migration
  - decap
summary: Sveltia CMS lee la misma configuración que Netlify CMS y Decap CMS. En la mayoría de los sitios, migrar es cambiar el script que lo carga.
updated: ''
---

Sveltia CMS empezó como una reescritura de Netlify CMS, no como un fork. Lee el mismo `config.yml`, así que en la mayoría de los sitios la migración es una sola línea de `admin/index.html`:

```html
<script src="https://unpkg.com/@sveltia/cms/dist/sveltia-cms.js"></script>
```

## Qué revisar después del cambio

1. **El inicio de sesión.** Sveltia no usa Netlify Identity ni Git Gateway. Se entra con una cuenta de GitHub, GitLab, Gitea o Forgejo, o con un token de acceso personal.
2. **El widget `date`.** Ya no existe; usa `datetime` con `type: date`.
3. **Las colecciones en las que antes no se podía crear.** Sveltia deja crear entradas por defecto (`create: true`); Decap no.

## Qué ganas

- Un editor más rápido y un paquete más pequeño.
- Las traducciones una al lado de otra, con traducción automática en un clic.
- Tipos de campo que Decap nunca tuvo: `compute`, `keyvalue`, `uuid`.

La [guía de migración](https://sveltiacms.app/docs/migration/netlify-decap-cms) cuenta el resto.
