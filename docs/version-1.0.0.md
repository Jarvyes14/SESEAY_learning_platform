# Versión 1.0.0 de SESEAY

Esta versión identifica la primera entrega formal del código fuente de la plataforma de aprendizaje. La etiqueta `v1.0.0` fija la revisión entregada. El SHA completo se obtiene con `git rev-parse v1.0.0^{commit}`.

## Código y documentación incluidos

- Frontend React, API Node.js con Express, esquema Prisma y migraciones PostgreSQL.
- Archivos de bloqueo de dependencias, configuración Docker y Compose, y plantilla `.env.example`.
- Pruebas automatizadas, guía de despliegue, documentación de arquitectura y matriz de aceptación.

El archivo ZIP corresponde al contenido versionado de la etiqueta. Para configurar una instalación, utilice como base la plantilla de variables de entorno y los valores del entorno institucional.

## Construcción y comprobación

Consulte la [guía de despliegue](../README.md) y la [estrategia de pruebas](../TESTING.md). Para clonar la versión, ejecute:

```sh
git clone --branch v1.0.0 --single-branch https://github.com/Jarvyes14/SESEAY_learning_platform.git
```

## Estado de aceptación

La revisión técnica local documentada registró 81 pruebas de unidad, API y backend aprobadas, además de lint y compilación. La regresión de navegador del 2 de diciembre de 2026 obtuvo 8 de 9 casos aprobados en Chromium, Firefox y WebKit. El caso pendiente es la emisión simultánea de certificados. El recorrido de una solicitud, descarga y verificación pública se comprobó por separado en la instancia de demostración.

La recepción institucional requiere evidencias de la versión desplegada, pruebas en el entorno oficial y la evaluación final de dependencias. La [matriz de aceptación](matriz-aceptacion.md) conserva los criterios y pendientes de cierre.
