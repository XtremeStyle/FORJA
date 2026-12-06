# Referencias de presentación y ritmo de juego

## Slow Roads

[Slow Roads](https://slowroads.io/) se presenta como una experiencia de conducción libre, interminable y contemplativa, con prioridad en el paisaje y sin objetivos intrusivos. La página oficial también destaca la personalización del entorno y sus controles; su hoja de ruta pública menciona una actualización de interfaz junto con mejoras gráficas.

Para FORJA, la lección útil es de jerarquía: que el robot y el espacio de juego sean el foco; que selección y ajustes se entiendan rápido y no compitan visualmente con la escena. Se refleja en el hangar actualizado: más aire alrededor del modelo, un halo de color ligado al chasis, etiquetas de vista más discretas y controles con menos peso visual. La identidad sigue siendo la de FORJA: taller industrial, grafito y acentos cálidos.

## Elysian

[Elysian](https://elysian.fun/) es una experiencia WebXR de ELIXR Games. [Meta la describe como un shooter multijugador](https://developers.meta.com/vr/discover/2d-apps-meta-spatial/) construido con Elixr 25 y Three.js. [UploadVR](https://www.uploadvr.com/elysian-is-the-first-webxr-game-on-quests-horizon-store/) reportó su lanzamiento como juego WebXR en Horizon Store y la disponibilidad en escritorio y VR.

La idea aplicable es quitar fricción para entrar a la acción y sostener encuentros legibles con una estructura de rondas. FORJA ya ofrece práctica, duelo contra IA, duelo local y copa local, así que el trabajo de producto debe mejorar la llegada a esos modos y su lectura antes de sumar otro modo. No se proponen copiar armas, personajes, arenas, modelos ni interfaz de Elysian.

## Cambios aplicados en FORJA

- El hangar conserva la composición de selección, exhibición y configuración; se rebaja la densidad de sus bordes y etiquetas y se le da más presencia al robot sin esconder las opciones.
- El tratamiento funciona también en anchos móviles y no cambia controles, reglas, HUD ni contenido del combate.
- La revisión abre directamente en `/arena/`; se puede comparar el diseño con `?physics=rapier`, que sigue siendo la ruta experimental descrita en [ENGINE_EVALUATION.md](ENGINE_EVALUATION.md).

La página de Slow Roads es una aplicación interactiva; esta nota recoge su descripción pública y la dirección visual solicitada, no una auditoría de cada estado de su interfaz. La ficha pública de Elysian y el artículo enlazado sustentan la caracterización técnica y de plataforma; no se midió su rendimiento.
