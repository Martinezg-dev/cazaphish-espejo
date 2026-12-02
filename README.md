# CazaPhish · copia de emergencia y vigilancia

Este repositorio público no contiene la web: solo las tareas automáticas que la cuidan desde fuera de Cloudflare.

| Tarea | Cada cuánto | Qué hace |
|---|---|---|
| `espejo.yml` | cada 3 horas | Copia la web pública de cazaphish.com y la publica en **[espejo.cazaphish.com](https://espejo.cazaphish.com)** (GitHub Pages), para cuando cazaphish.com no carga por los bloqueos de algunas operadoras durante el fútbol. |
| `vigilancia.yml` | cada 30 minutos | Comprueba desde fuera de España que la web, el servidor y la base de datos responden. Si no, abre una incidencia; cuando vuelve, la cierra. |
| `mantener.yml` | cada mes | Deja constancia de actividad para que GitHub no pause las tareas programadas. |

La copia no tiene IA, opiniones ni certificados (necesitan el servidor) y no se indexa en buscadores. No hay contraseñas ni claves en este repositorio.

Web: [cazaphish.com](https://cazaphish.com) · Contacto: contacto@cazaphish.com
