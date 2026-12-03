# StickKit Studio

Animaciones en Three.js para TikTok (9:16) con estilo **cartoon 2D en mundo 3D** (personajes cabeza-judía en tarjetas, mundo pintado con tinta negra, luz de dos tonos, desenfoque de lente). La IA solo escribe una **escena JSON**; el motor la reproduce, sincroniza con tu guion y la exporta.

## Arrancar
1. Windows: doble clic en `iniciar.bat` · Mac/Linux: `iniciar.command` (o `python3 start.py`). Se abre http://localhost:8765
2. Necesita internet la primera vez (carga three.js). Para trabajar sin conexión, guarda `three.module.js` (r160) en `vendor/`.
3. Pulsa **Cargar ejemplo** para ver un vídeo de prueba.

## Flujo de trabajo
1. Carga tu `transcript.json` (botón *Guion*). También sirve arrastrar archivos a la ventana. Opcional: carga el **audio** de la locución.
2. Pestaña **Prompt** → *Generar prompt* → *Copiar*. Pégalo en un chat nuevo (ya lleva catálogo + guion compacto).
3. La IA responde con un bloque ```json (escena) y, solo si hace falta, bloques ```js (kits nuevos).
4. Pestaña **3D**: **Ver modelados** muestra entornos/props en 3D y **Crear kit** genera el prompt para pedir uno nuevo (entorno o prop) a la IA.
5. Pestaña **Nuevos** → pegar el bloque `js` → *Añadir kit*. Pestaña **Escena** → pegar el `json` → *Aplicar* (Ctrl+Enter).
6. Los errores salen en rojo con sugerencias (`¿quisiste decir…?`): copia el mensaje a la IA para que lo corrija.
7. **Exportar vídeo**: graba en tiempo real a 1080×1920 con audio (MP4 si tu Chrome lo permite, si no WebM).

## Estructura
- `engine/` motor (core, cámara, `post.js` tinta+DOF+grade, `lights.js` looks día/dorado, subtítulos, partículas, sfx, catálogo, prompt)
- `kits/` personajes (`kit_bean.js`; `char.stick` sigue valiendo como alias), props, entornos (`env.town`, `env.field`…) y pantalla (HUD)
- `examples/` escena + transcript de ejemplo
- `tools/make_prompt.mjs` genera el prompt desde la terminal
- `tests/` pruebas con THREE simulado (`node tests/run.mjs`)

## Reglas del motor
- Todo es función pura del tiempo → puedes saltar y rebobinar sin errores.
- Tiempos con anclas a palabras: `"@dios"`, `"@dios>"` (fin), `"@cuatro#2"`, `"w12"`, `"s3"`, `+0.3`.
- Ids reservados: `cam fx sfx subs meta`.
- **Subtítulos desactivados por defecto** en los vídeos. La mecánica sigue intacta: actívalos con `meta.subs.on:true` o con la casilla **subs** del Studio.

## Estilo cartoon-3D (qué cambió)
- **Personajes** (`char.bean`, alias `char.stick`): tarjeta 2D 600×1000 que mira a cámara, cabeza-judía (h/w .94), 3.5 cabezas de alto, extremidades de palo, manos = punto de tinta, contorno ciruela `#241726` más grueso por abajo, parpadeos cada 0.5–2.3 s (4 frames), sin rubor. Mismas poses, emotes y acciones (`pose`, `emote`, `talk`, `walk`…) y mismos joints para `attach`. El cuerpo gira con `ry` respecto a la cámara (esqueleto 3D proyectado); la cabeza gira menos para que la cara se lea. La resolución de la tarjeta sube sola en primeros planos.
- **Tinta** (`engine/post.js`): pase de siluetas y pliegues (#030303, ~5 px cerca → ~3 px lejos a 1080×1920, escala con la altura), sin línea en el horizonte ni sobre los personajes. Pipeline: color (MSAA 4) → normales/profundidad → tinta → lente (DOF) → tone map neutral + grade.
- **Luz** (`meta.look`: `day` | `golden`): sombreado de dos tonos, sol relativo a cámara, cielo en cúpula, niebla = color del horizonte, tinte cálido en las tarjetas por la tarde.
- **Cámara**: cada plano avanza muy despacio solo (`meta.creep`, 0 = off); `cam.kick` (sacudida seca de impacto, 7 frames), `cam.shot` con `roll` y `dof` (auto por tamaño de plano: close 12 px, medium 10, wide 0…), `cam.dof`.
- `meta.post:false` apaga tinta y DOF (contornos de malla clásicos, más ligero). Si el navegador no soporta el postproceso se desactiva solo.
- `tools/preview_cards.mjs` (necesita `npm i canvas`) dibuja una hoja de personajes sin abrir el navegador.
- Lo de **voz, transcripción, subtítulos, audio y exportación** no se ha tocado.
