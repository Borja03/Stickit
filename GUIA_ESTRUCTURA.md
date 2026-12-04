# StickKit Studio — Mapa completo del proyecto

> Guía de navegación y de "dónde atacar" para cambiar personajes, fondos, props, luz, tinta, cámara, HUD, etc.
> Léela de arriba abajo la primera vez; después usa el **Mapa de ataque** (sección 4) como índice rápido.

---

## 0. Resumen en 30 segundos

StickKit no es una app con editores visuales: es **un motor que interpreta una escena JSON** y la reproduce en tiempo real con Three.js.

```
transcript.json ──► palabras + tiempos ──► subtítulos karaoke + anclas "@palabra"
                                              │
escena JSON ──► Engine.load() ──► Entity por cada kit ──► canales (x,y,ry,pose,emote…)
                                              │
                          requestAnimationFrame ──► eng.render(t) ──► update(t) ──► postproceso
```

Tres ideas que explican todo el código:

1. **Todo es función pura de `t`.** No hay estado acumulado: `update(t)` recalcula el mundo entero para ese instante. Por eso puedes saltar, rebobinar y exportar sin bugs.
2. **Todo lo visual es un "kit"** registrado en `REG` (`char`, `env`, `prop`, `hud`) con `build()` + `update()` + `actions`.
3. **La IA solo escribe JSON** (y a veces un kit nuevo en JS). El estilo vive en el código de los kits, no en la escena.

---

## 0.1 Atajo: los cambios más pedidos

| Quiero… | Ruta corta |
|---|---|
| **Recolorear/vestir** a un personaje | Escena JSON → `ents.<id>` → `color`, `skin`, `shirt`, `pants`, `hat`, `hair`, `glasses`, `outfit`… (tabla completa en 5.1). Sin tocar código. |
| **Añadir un sombrero/pelo/pose/emote** | `kits/kit_bean.js` → array (`HATS`/`HAIRS`/`POSES`/`EMOTES`) + su `drawHat`/`drawHair`/acción. Recarga con Ctrl+F5. |
| **Cambiar el personaje entero** | Copia `kits/kit_bean.js` → `kits/kit_mipj.js`, `register('char','mipj',DEF)` y añade el import en `studio.js` + tests/tools (receta en 5.5). |
| **Cambiar de escenario a mitad de vídeo** | Varios `env` en zonas separadas (`pos`) + `cam.cut` a sus personajes; el motor activa el más cercano (receta en 6.6). |
| **Ver los entornos/props ya modelados** | Pestaña **3D → Ver modelados**: visor 3D, ficha del kit y botón **Copiar uso**. |
| **Escribir el prompt de un kit nuevo** | Pestaña **3D → Crear kit**: describe el entorno/prop, elige destino y copia el prompt para la IA. |

Para fondos: `kits/kit_env.js` (paletas `SKY`/`TOWN`, `facadeTex`, `sandTex`, `groundTex`).
Para objetos: `kits/kit_props.js` (`P(...)`) + primitivas `H.*` de `engine/helpers.js`.

---

## 1. Flujo real de ejecución

```
index.html
  └─ studio.js
       ├─ importa three (vendor/ o CDN)
       ├─ importa engine/core.js, words.js, catalog.js, prompt.js, sfx.js
       ├─ importa kits/kit_bean.js, kits/kit_props.js, kits/kit_env.js   ← aquí se REGISTRAN los kits
       ├─ new Engine({canvas, THREE, width:540, height:960})
       ├─ compile()
       │    ├─ JSON.parse(textarea)
       │    └─ eng.load(scene, words)
       │         ├─ reset()
       │         ├─ parseTranscript / makeResolver
       │         ├─ meta (look, bg, post, creep, light, fog, subs)
       │         ├─ addEntity() por cada ents.*  → def.build(H, params) → THREE.Group
       │         ├─ ordena timeline y exec() cada evento → canales (Chan: keyframes)
       │         └─ update(0)
       └─ frame(now) → eng.render(t) → update(t) → cámara, entidades, partículas, subs → Post
```

### Qué hace `update(t)` por dentro (`engine/core.js`)

1. Muestrea los canales de cámara (`camCh`: `lx, ly, lz, dist, az, el, fov, roll, crp, dof`).
2. Aplica capas de cámara (`follow`, `shake`, `kick`, `punch`).
3. Coloca cámara, calcula `focus`/`dofPx`, actualiza sol y cielo relativo a cámara.
4. Recorre todas las entidades: `Entity.update(t)` → canales + capas (`spin`, `bob`, `pulse`, `pop`, `wobble`, `shake`, `arc`) + `def.update()` del kit.
5. Actualiza partículas (`Burst`) y subtítulos (`Subs`).
6. `render(t)` dibuja escena → pase de tinta → DOF/grade → overlay HUD.

---

## 2. Árbol de archivos y responsabilidades

| Archivo | Tamaño | Qué es | ¿Cuándo tocarlo? |
|---|---:|---|---|
| `index.html` | 4 KB | UI: header, canvas, pestañas, timeline | Añadir controles o pestañas |
| `studio.js` | 35 KB | Pegamento de la UI: cargar escena/guion/audio, compilar, galería 3D, generador de prompts de kits, prompt maestro, kits nuevos, exportar vídeo | Cambiar flujo de trabajo o exportación |
| `studio.css` | 5,3 KB | Estilos de la UI (incluye galería y formularios de la pestaña 3D) | Aspecto del Studio |
| `start.py` / `iniciar.bat` | — | Servidor local en `localhost:8765` (los módulos ES no abren con doble clic) | Puerto / arranque |
| `engine/core.js` | 35 KB | **Corazón**: registro de kits, Entity, canales, acciones genéricas, cámara, fx, bucle | Solo para cambios de motor (cámara, canales, acciones globales) |
| `engine/post.js` | 8 KB | Postproceso: **tinta**, **DOF**, tone map + saturación | Estilo de contorno y desenfoque |
| `engine/lights.js` | 3,5 KB | **LOOKS** (`day`, `golden`), cielo con degradado y disco solar, sol relativo a cámara | Paletas de luz/cielo globales |
| `engine/helpers.js` | 5,7 KB | Primitivas `H.*` (box, rbox, sph, cyl, star, heart, label, blob…) con contorno automático | Añadir primitivas para props |
| `engine/textures.js` | 2,8 KB | `textTex()` (texto → canvas) y `gradTex()` (cielos) | Tipografía de carteles/subtítulos |
| `engine/words.js` | 4,6 KB | Parsea transcript, frases, anclas `@palabra`, guion compacto | Formato de guion/tiempos |
| `engine/subs.js` | 4,1 KB | Subtítulos karaoke/pop/plain (desactivados por defecto) | Estilo de subtítulos |
| `engine/particles.js` | 4,2 KB | Ráfagas deterministas (confetti, sparks, smoke, rain, snow, hearts, stars) | Nuevos tipos de partículas |
| `engine/sfx.js` | 3,9 KB | 16 efectos sintetizados (sin archivos) | Nuevos sonidos |
| `engine/catalog.js` | 3,1 KB | Genera el catálogo compacto para el prompt desde `REG` | Formato del catálogo |
| `engine/prompt.js` | 7 KB | Plantilla del **prompt maestro** | Reglas que recibe la IA |
| **`kits/kit_bean.js`** | **44 KB** | **Personaje** `char.bean` (alias `char.stick`) dibujado en tarjeta Canvas2D | Personajes: cara, cuerpo, ropa, poses, emotes |
| **`kits/kit_env.js`** | **31 KB** | **Fondos** `env.*` + **HUD** `hud.*` | Fondos, cielos, paletas, pantalla |
| **`kits/kit_props.js`** | **21 KB** | **Objetos** `prop.*` | Props, textos, gráficos, multitud |
| `examples/` | — | `scene_dios.json`, `scene_bean.json`, `scene_envs.json` (varios entornos), `transcript.json` | Ejemplos / pruebas |
| `tests/` | — | Stub de THREE + barridos NaN | Verificar cambios sin navegador |
| `tools/preview_cards.mjs` | 2,7 KB | Hoja de personajes a PNG (requiere `npm i canvas`) | Revisar el dibujo del personaje |
| `tools/make_prompt.mjs` | 664 B | Genera el prompt desde terminal | Automatizar prompt |

**Regla de oro:** si cambias *contenido visual*, casi siempre tocas `kits/`. Si cambias *cómo se comporta todo*, `engine/`.

---

## 3. Diccionario mínimo del motor

| Concepto | Dónde vive | Qué es |
|---|---|---|
| `REG` | `core.js` | `{ char:{}, prop:{}, env:{}, hud:{} }`. `register(cat, name, def)` añade un kit. |
| `kitDef(ref)` | `core.js` | Resuelve `"char.bean"` → definición. `"stick"` se traduce a `"char.stick"`. |
| `Entity` | `core.js` | Instancia de un kit en la escena: canales, capas, jerarquía, opacidad, joints. |
| `Chan` | `core.js` | Canal animable por keyframes. `sample(t)` devuelve el valor en ese instante. |
| Canal | varía | Propiedad numérica: `x,y,z,rx,ry,rz,s,sx,sy,vis,op,ay` + las del kit (`pose` no es canal; `smile` sí). |
| Capa | kit / core | Efecto temporal sumado (`walk`, `talk`, `dance`, `bob`, `spin`…). No es estado, se evalúa en `t`. |
| Acción | kit / core | Lo que escribe la timeline: `eddie.walk`, `cam.shot`, `mundo.show`, `fx.burst`. |
| `billboard` | def kit | La entidad se orienta a cámara (personajes, textos). |
| `joints` | build del kit | Puntos (`handR`, `head`, `top`…) para `attach` de props. |
| `params` / `opts` | def kit | Parámetros de la escena y valores válidos (validados con warning). |
| `doc.lists` / `doc.note` | def kit | Se inyectan al prompt de la IA. Si añades algo, documéntalo aquí. |
| `dd` | def kit | Duración por defecto de cada acción. |
| `meta` | escena | Ajustes globales: `look`, `bg`, `post`, `creep`, `light`, `fog`, `subs`. |
| `creep` | `core.js` | Empuje lento automático de cámara por plano (`0.04` por defecto). |
| `noink` | userData | Marca una malla para que el pase de tinta **no** la contornee (tarjetas 2D, halos) y para que el DOF use su profundidad real (si no, la trata como fondo). |
| `nodepth` | userData | No entra en el pase de normales/profundidad (sombras planas). |
| `H` | `helpers.js` | Constructor de geometría con contorno: `H.box`, `H.sph`, `H.cyl`… |
| `K` | `kit_bean.js` | Metros por píxel de tarjeta (personaje de 735 px = 1,9 m). |

---

## 4. MAPA DE ATAQUE — "quiero cambiar X"

> Esta es la tabla que buscas cuando no sabes dónde ir.

| Quiero cambiar… | Archivo | Busca / línea aprox. | Notas |
|---|---|---|---|
| Color de piel, ropa, pelo, sombrero de un personaje | `kits/kit_bean.js` | `params` (≈L461) | Sin código: se hace desde la escena JSON |
| Apariencia "oficial" de Eddie/Sheriff/… | `kits/kit_bean.js` | `PRESETS` (≈L327) | Cambia el preset, no la escena |
| Forma de la cabeza / proporciones | `kits/kit_bean.js` | `U` (≈L97), `beanPath` (≈L129) | Afecta a todos los `char.bean` |
| Grosor y color del contorno del personaje | `kits/kit_bean.js` | `INK` y `LW` (≈L93-94) | Es tinta **de la tarjeta** |
| Sombreado plano del personaje | `kits/kit_bean.js` | `SHADE`, `LIGHT`, `LSIDE` (≈L95-96) | Y los `ellipse` de `drawCard` |
| Ojos, boca, cejas, rubor, sudor | `kits/kit_bean.js` | `drawFace` (≈L176) | Los valores vienen de `EMOTES` |
| Pelo | `kits/kit_bean.js` | `drawHair` (≈L130) + `HAIRS` (≈L71) | Añade un tipo en arrays y switch |
| Sombreros | `kits/kit_bean.js` | `drawHat` (≈L144) + `HATS` (≈L70) | Ídem |
| Gafas | `kits/kit_bean.js` | bloque gafas en `drawCard` (≈L313) + `GLASSES` | |
| Ropa / torso / cuello / solapas | `kits/kit_bean.js` | `drawCard` (≈L261-291) + `OUTFITS` | |
| Manos, brazos, piernas | `kits/kit_bean.js` | `armDraw` (≈L244), piernas (≈L258) | |
| Poses del cuerpo | `kits/kit_bean.js` | `POSES` (≈L12) | Nombres usados como `pose{name}` |
| Emociones de la cara | `kits/kit_bean.js` | `EMOTES` (≈L46) | Nombres usados como `emote{name}` |
| Animaciones (andar, hablar, bailar…) | `kits/kit_bean.js` | `apply()` capas (≈L353-400) y `actions` (≈L467) | |
| Tamaño real del personaje en el mundo | `kits/kit_bean.js` | `K` (≈L98) | 1,9 m = 735 px |
| Resolución/nitidez de la tarjeta | `kits/kit_bean.js` | `S0` (≈L339) y bloque `want` (≈L425) | Sube si ves el personaje borroso |
| Cielo, sol, niebla y tinte global | `engine/lights.js` | `LOOKS` (≈L4) | `day` / `golden` |
| Añadir un "look" nuevo (noche, atardecer…) | `engine/lights.js` | `LOOKS` + `applyLook` | Luego `meta.look:"noche"` |
| Fondo de una escena concreta | `kits/kit_env.js` | bloque `ENV('town'…)` etc. | Un solo `env` por escena |
| Paleta del pueblo western | `kits/kit_env.js` | `TOWN` (≈L41) y `SKY` (≈L11) | |
| Fachadas, carteles, ventanas | `kits/kit_env.js` | `FACADES` (≈L47) y `facadeTex` (≈L51) | Dibujo en Canvas2D |
| Arena, luces y sombras del suelo | `kits/kit_env.js` | `sandTex` (≈L92), `groundTex` (≈L99) | |
| Hierba/piedras de primer plano | `kits/kit_env.js` | `tuftTex` (≈L112), `p.fg` en `town` | |
| Añadir un entorno nuevo | `kits/kit_env.js` | llama a `ENV('nombre', …)` | Se registra solo |
| Un prop nuevo | `kits/kit_props.js` | `P('nombre', desc, params, build)` | Base en `y=0` |
| Primitivas para construir props | `engine/helpers.js` | `H.box/sph/cyl/poly/star/heart/rod…` | |
| Estilo de la tinta (grosor, color, pliegues) | `engine/post.js` | shader `inkMat` (≈L14-42) | Afecta al mundo 3D, no a las tarjetas |
| Desenfoque de fondo (DOF) y saturación | `engine/post.js` | `finMat` (≈L43-63) | DOF automático por tamaño de plano |
| Tamaños de plano y DOF por plano | `engine/core.js` | `SIZES`, `DOF_BY_SIZE` (≈L258-262) | |
| Cámara por defecto / avance automático | `engine/core.js` | `CAM0` (≈L260), `this.creep` (≈L297) | |
| FX (flash, fade, bars, speed, vignette, burst) | `engine/core.js` | `execFx` (≈L542) | |
| Partículas | `engine/particles.js` | `Burst` | |
| Sonidos | `engine/sfx.js` | `SFX_NAMES` (≈L3) + `switch` | |
| Subtítulos | `engine/subs.js` | `defaults` (≈L6) y `update` | Desactivados por defecto (`on:false`); se activan con `meta.subs.on:true` |
| HUD (título, tarjeta, contador, barra…) | `kits/kit_env.js` | bloque `HUD(...)` (≈L224-262) | Capa ortográfica 1080×1920 |
| Texto/carteles | `engine/textures.js` | `textTex` (≈L7) | Fuente en ≈L11 |
| Flujo de la UI / exportación | `studio.js` | `compile`, `play`, `bExport` | |
| Prompt que recibe la IA | `engine/prompt.js` | `TEMPLATE` | El catálogo se inyecta solo |
| Catálogo que ve la IA | `engine/catalog.js` | `buildCatalog`, `kitLine` | Se genera de `REG` |

---

## 5. Personajes (`kits/kit_bean.js`) en profundidad

### 5.1 Cambiar el personaje SIN tocar código

Todo esto se pone en `ents` de la escena:

```json
"eddie": {
  "kit": "char.bean",
  "preset": "eddie",
  "pos": [-1.2, 0, 1],
  "ry": 25,
  "color": "#2b2540",
  "skin": "#eef0f8",
  "shirt": "#d8362f",
  "pants": "",
  "accent": "#7a4a2c",
  "hat": "widebrim",
  "hatColor": "#1b181d",
  "hatBand": "#e0a92e",
  "hair": "short",
  "hairColor": "#3a2a1e",
  "glasses": "none",
  "gloves": "#e9e6ef",
  "nose": false,
  "mustache": true,
  "mustacheColor": "#241726",
  "straw": false,
  "badge": false,
  "belt": true,
  "dirt": false,
  "outfit": "tshirt"
}
```

| Parámetro | Qué pinta | Valores |
|---|---|---|
| `preset` | Rellena varios de golpe | `eddie`, `sheriff`, `telegraph`, `diner_purple`, `diner_yellow`, `rider` |
| `color` | Extremidades, cuello (la "piel de palo") | hex |
| `skin` | Relleno de la cabeza y manos si no hay `gloves` | hex |
| `shirt` | Torso | hex |
| `pants` | Piernas (si vacío usa `color`) | hex |
| `accent` | Solapas, corbata, banda del sombrero de copa | hex |
| `hat` | Sombrero | `none,widebrim,sheriff,visor,cap,tophat,crown,beanie,party,santa,helmet,cowboy,chef,headband` |
| `hatColor` / `hatBand` | Colores del sombrero | hex |
| `hair` | Pelo | `none,short,spiky,long,bun,mohawk` |
| `hairColor` | Color del pelo | hex |
| `glasses` | Gafas | `none,round,shades,nerd` |
| `gloves` | Manos | hex |
| `nose` | Nariz de línea | bool |
| `mustache` + `mustacheColor` | Bigote manillar | bool / hex |
| `straw` | Pajita en la boca | bool |
| `badge` | Placa de sheriff | bool |
| `belt` | Cinturón con hebilla | bool |
| `dirt` | Manchas de suciedad | bool |
| `outfit` | Ropa | `none,fringe,sheriff,tshirt,suit,dress,hoodie,vest` |

> ⚠️ **`shoes` está declarado en `params` pero hoy no se dibuja.** Si quieres cambiar zapatos, hay que añadirlo en `drawCard` (las piernas terminan en `ank`, no hay pie). Es un buen primer cambio pequeño.

> ⚠️ **Cómo funcionan los presets (`dress()`, ≈L335):** el preset solo rellena un parámetro si en la escena vale lo mismo que el valor por defecto. Es decir, si escribes `"shirt":"#d8362f"` (que es el default), el preset lo pisará. Si escribes otro color, se respeta. Tenlo en cuenta al depurar.

### 5.2 Cambiar el dibujo (las 4 capas del personaje)

`drawCard()` compone en este orden (importante para saber qué tapa qué):

```
1. Brazos de atrás        armDraw()            ≈L244
2. Piernas                limb()               ≈L258
3. Torso / ropa           inkShape(body)       ≈L261-291
4. Cuello y cabeza        beanPath(skin)       ≈L291-305
   ├─ pelo detrás         drawHair('back')     ≈L130
   ├─ sombreado de cara
   ├─ cara                drawFace()           ≈L176
   ├─ gafas               bloque gafas         ≈L313
   └─ pelo delante        drawHair('front')
5. Sombrero               drawHat()            ≈L144 / L320
6. Brazos de delante      armDraw()            ≈L322
```

Para cambiar el "look" general del personaje:

| Cambio | Dónde | Efecto |
|---|---|---|
| Contorno más grueso/fino | `LW` ≈L94 | Todo el personaje |
| Color del contorno | `INK` ≈L93 | Debe coincidir con la tinta del mundo si quieres cohesión |
| Sombra/luz plana | `SHADE`, `LIGHT` ≈L95 | Cambia el volumen cartoon |
| Cabeza más redonda/ovalada | `U.HW`, `U.HH` ≈L97 + `beanPath` | Proporción de la cara |
| Cuello/torso/piernas | `U.TORSO`, `U.SH_Y`, `U.LEG`, `U.ARM1/2` | Esqueleto |
| Forma del torso | `body()` dentro de `drawCard` ≈L267 | Cápsula/vestido/etc. |
| Manos | `hand()` ≈L246 | Ahora son guante con pulgar |
| Estilo de ojos | `drawFace` ≈L185-203 | Tamaño `r = 35*big`, pupila, párpado |
| Boca | `drawFace` ≈L205-218 | Sonrisa, abierta, dientes, lengua |

> 💡 El personaje se dibuja con **Canvas2D**, no con geometría 3D. Por eso puedes hacer cambios de ilustración muy finos (líneas, curvas, sombreado) sin pelear con Three.js. La escena 3D solo ve una tarjeta (`PlaneGeometry`) con esa textura.

### 5.3 Cambiar proporciones y escala

| Qué | Constante | Dónde |
|---|---|---|
| Alto real en metros | `K = 1.9 / 735` | ≈L98 |
| Tamaño de la tarjeta (px lógicos) | `U.CW=600`, `U.CHT=1000` | ≈L97 |
| Suelo de la tarjeta | `U.GROUND=975` | ≈L97 |
| Resolución de la textura | `S0=1.5` | ≈L339 |
| Resolución dinámica | `want = [1,1.5,2,2.5]` | ≈L428 |
| Sombra en el suelo | `H.circle(0.3, …)` | ≈L346 |

Si haces un personaje más cabezón, toca `U.HH` (cabeza) y `U.HW`. Si lo haces más alto, `K`. Si lo haces más detallado, sube `S0` y el máximo de `want` (cuesta rendimiento).

### 5.4 Poses, emotes y animaciones

- **`POSES`** (≈L12): diccionario de canales de cuerpo. Ej. `point` pone `shR:20, fwR:90, elR:0`. Los nombres salen del catálogo y del prompt.
- **`EMOTES`** (≈L46): canales de cara (`smile`, `mouth`, `eye`, `blush`, `teeth`, `sweat`…).
- **Poses vs emotes:** `pose` no pisa la cara si la pose no define canales de cara (ver `actions.pose`, ≈L468). Así puedes combinar `pose:"proud"` + `emote:"malice"`.
- **Capas animadas** (en `apply`, ≈L360-399): `talk`, `walk`, `wave`, `nod`, `nope`, `clap`, `laugh`, `cry`, `dance` (`bounce|disco|robot|floss`), `jump`, `tremble`.
- **Acciones** (≈L467): `pose`, `emote`, `talk`, `walk`, `run`, `jump`, `wave`, `nod`, `nope`, `clap`, `laugh`, `cry`, `dance`, `tremble`, `look`, `pointAt`, `reset`.
- **Timing de poses:** `pose()` llega escalonada (cadera → torso → brazos → cabeza) y los brazos usan `EASE.back` para tener un pequeño overshoot. Evita que el cuerpo entero se mueva como un bloque.
- **Caminar/correr:** `walk` usa cadera alterna, rodilla solo en el aire, brazos en oposición, `twist` de cadera, cabeza con retardo y rebote a 2×. `stride` (0.5–1.5) alarga o acorta el paso; `run:true` inclina el torso y cierra los codos.
- **Salto:** `jump{h}` tiene anticipación (se agacha), estirón al despegar, vuelo y aterrizaje con squash + recuperación.
- **Boca sincronizada:** `wordMouth()` (≈L78) usa las palabras del guion dentro de la capa `talk`.
- **Parpadeo:** `blinkClosed()` (≈L109), determinista por id, cada 0,5–2,3 s, 4 frames.

### 5.5 Crear un personaje NUEVO (receta)

No dupliques `char.bean` sin más: el nombre `bean` es global. Haz esto:

1. Copia `kits/kit_bean.js` → `kits/kit_miPersonaje.js`.
2. Cambia el registro final:
   ```js
   register('char', 'mipj', DEF);   // se usará como "char.mipj"
   ```
3. (Opcional) Deja el alias si quieres que escenas viejas sigan funcionando:
   ```js
   register('char', 'stick', { ...DEF, hidden: true });
   ```
4. Añade el import en **los 4 sitios** donde se cargan los kits:
   - `studio.js` (línea 3)
   - `tests/run.mjs`
   - `tools/make_prompt.mjs`
   - `tools/preview_cards.mjs`
5. Recarga con **Ctrl+F5** y comprueba la pestaña **Kits**: debe aparecer `char.mipj`.
6. El prompt y el catálogo se actualizan solos (se generan de `REG`).

Si lo que quieres es un personaje **3D de primitivas** (no tarjeta 2D), no toques `kit_bean.js`: crea un kit nuevo con `H.box/sph/...` como los props, o pide a la IA un kit y pégalo en la pestaña **Kits nuevos**.

### 5.6 Gotchas de la tarjeta (muy importante si programas)

1. **`userData.noink = true`** en el plano de la tarjeta. Sin eso, el pase de tinta del mundo dibuja contornos sobre tu personaje y el DOF lo trata como fondo (lo desenfoca). Lo mismo aplica a textos/emojis del mundo: `H.label` ya lo pone por ti.
2. **La tarjeta tiene que ser billboard.** `kit_bean` usa `root.quaternion` con `def.billboard:true`; si creas otro personaje, copia ese mecanismo.
3. **Caché de redibujado.** En `apply()` (≈L438) se calcula una `key` con los canales que afectan al dibujo. Si añades un canal visual nuevo (p. ej. `peloAlViento`), **tienes que meterlo en esa key** o el canvas no se redibujará aunque cambie el valor.
4. **`toneMapped:false` + `cardMats`.** Las tarjetas se tiñen con el look (`lookDef.card`). Si añades un material de personaje propio, regístralo en `eng.cardMats` si quieres que reciba ese tinte.
5. **Fade y `alphaTest`.** Con `op<1` se desactiva `alphaTest` y se pone `transparent`. No lo rompas al cambiar el material.
6. **Determinismo.** Nunca uses `Math.random()` en el dibujo o la animación. Usa `H.rng(seed)` / `lcg(seed)`. Si no, al rebobinar cambia el resultado y la exportación “parpadea”.
7. **La resolución cambia sola** según la distancia a cámara. Si tu dibujo usa detalles de 1 px, al alejarse se perderán (es intencional).
8. **`char.stick` es alias oculto** de `char.bean`. Si renombras o borras `bean`, romperás escenas antiguas.

---

## 6. Fondos y entornos (`kits/kit_env.js` + `engine/lights.js`)

### 6.1 Cómo se decide el fondo (orden real)

1. `meta.bg` en la escena → **fondo liso** (anula cielo).
2. `meta.look` (`day` / `golden`) → aplica `LOOKS` (cielo, sol, niebla, tinte de tarjetas).
3. El `env` de la escena puede **sobrescribir** el look:
   - `env.field` y `env.town` llaman a `e.eng.setLook(...)` según su `theme`/`look`.
   - `env.town` además pone su propio gradiente de cielo y niebla si no hay `meta.bg`.
   - `env.room`, `saloon`, `telegraph`, `stage`, `space`, `void` usan `setBg()` (color plano + niebla).
4. Si no hay `env`, queda el color de fondo `#cfe8ff` y el look por defecto.

```
meta.look ──► LOOKS (global)
meta.bg  ──► fondo liso (manda sobre todo)
env.*    ──► puede llamar setLook() y/o setBg() (manda sobre meta.look)
```

### 6.2 Entornos disponibles

| Kit | Qué es | Parámetros | Dónde |
|---|---|---|---|
| `env.field` | Exterior simple: cielo, suelo, colinas, árboles, nubes | `theme`: day, sunset, night, snow, desert; `trees`, `clouds`, `ground` | ≈L12 |
| `env.room` | Habitación con pared, suelo, ventana | `theme`: warm, cool, dark, office; `window` | ≈L23 |
| `env.city` | Ciudad con edificios y calle | `theme`: day, night | ≈L30 |
| `env.town` | **Pueblo western** detallado (fachadas, porches, farolas, polvo, primer plano) | `look`: day, blue, sunset, night (+ `golden` = alias de `sunset`); `houses`, `ground`, `blur`, `fg` | ≈L117 |
| `env.saloon` | Interior de saloon | — | ≈L178 |
| `env.telegraph` | Oficina del telégrafo | `night` | ≈L189 |
| `env.stage` | Escenario oscuro con foco | `color`, `bg` | ≈L204 |
| `env.space` | Espacio con estrellas y planeta | `planet` | ≈L209 |
| `env.void` | Fondo liso con suelo-sombra | `bg`, `floor`, `grid` | ≈L215 |

> **Varios entornos por escena:** cada `env` va en una zona distinta (`pos`), con sus personajes/props en esas mismas coordenadas. El motor activa el más cercano a lo que mira la cámara; también puedes fijarlo con `cam.env`. Detalles en **6.6**.

### 6.3 Cambiar el estilo visual de un fondo existente

**Paletas:**
- `SKY` (≈L11): colores de cielo por tema en `env.field`.
- `TOWN` (≈L41): paleta completa del pueblo (`sky`, `sand`, `shade`, `mesa`, `tint`, `cloud`, `win`) por `day/blue/sunset/night`.
- `LOOKS` (en `lights.js` ≈L4): luz, sol, niebla, tinte de tarjetas, saturación.

**Texturas dibujadas:**
- `FACADES` (≈L47): nombre y subtítulo de cada fachada. Cambia textos/colores aquí.
- `facadeTex` (≈L51): dibuja tablas, cartel, ventanas, porche. Es el sitio para cambiar el estilo de los edificios.
- `sandTex` (≈L92): arena.
- `groundTex` (≈L99): charcos de sol, sombras cruzadas, roderas.
- `glowTex` (≈L111): halos de farolas.
- `tuftTex` (≈L112): hierba seca.

**Geometría del pueblo:**
- Casas: `house()` (≈L132) y los bucles de ≈L150-152 (alineación, número, lados).
- Mesetas: ≈L154.
- Nubes/estrellas: ≈L155-156.
- Farolas: ≈L158-164.
- Cables: ≈L165.
- Polvo: ≈L169-170.
- Primer plano (`fg`): ≈L171.

### 6.4 Crear un entorno nuevo

```js
ENV('playa', 'Playa con mar y sol', { sand: '#f2d7a0', sea: '#2f8fd0' }, (H, p, e) => {
  setBg(e, '#8fd3ff', [20, 70]);   // color plano + niebla; ya oculta la cúpula del cielo
  const g = H.grp();
  g.add(H.circle(380, p.sand, { rx: -90, y: -0.01, z: -40 }));
  g.add(H.pln(200, 80, p.sea, { rx: -90, y: -0.02, z: -60 }));
  // ... H.box / H.sph / H.pln ...
  return g;
}, { opts: {} });
```

Se registra solo. Aparecerá en el catálogo, en el prompt y en la galería **3D → Ver modelados**. No olvides importar el archivo (ya está `kit_env.js`).

Si quieres un degradado propio en vez de color plano, asigna `e.eng.scene.background = H.gradTex(...)` y oculta la cúpula con `e.eng.sky.visible = false` (si no, la cúpula tapa el degradado).

### 6.5 Gotchas de entornos

- `setLook()` se llama **durante `build()`**, no en cada frame. Si tu entorno depende del tiempo o de la cámara, hazlo en un `update` (como `env.field`/`town` no lo necesitan).
- `setBg()` ahora **oculta la cúpula del cielo** para que el color/niebla se vea de verdad. Si pintas `scene.background` a mano, oculta `e.eng.sky` tú mismo.
- `env.town` usa `meta.bg` para decidir si respeta un fondo liso. Si pones `meta.bg`, el pueblo pierde cielo y niebla propias.
- El `blur` de `env.town` **pre-desenfoca** las fachadas del fondo (no es el DOF de cámara). Súbelo para fondos más pictóricos.
- Los halos, la hierba y las tarjetas llevan `noink` para que la tinta no los contornee. Si añades planos decorativos, probablemente también quieras `noink`.
- La niebla se usa para fundir el final del mundo con el cielo. Si cambias colores, revisa `scene.fog`.
- El pase de tinta **se desvanece con la niebla** (`fogFar`). Un entorno con `fog` muy cercano puede perder contornos.

### 6.6 Varios entornos en la misma escena

Cada `env` se construye partiendo de la atmósfera base de `meta` (así no hereda el cielo del entorno anterior) y guarda su propio estado: **look, fondo, niebla y cúpula**. En cada frame el motor activa el entorno cuyo `pos` está más cerca del punto que mira la cámara.

```json
"ents": {
  "oficina": { "kit": "env.void",  "bg": "#e9eef5", "floor": "#d7dfe9", "pos": [0, 0, 0] },
  "campo":   { "kit": "env.field", "theme": "sunset", "pos": [500, 0, 0] },
  "yo":      { "kit": "char.stick", "pos": [0, 0, 0] },
  "viajero": { "kit": "char.stick", "pos": [500, 0, 0] }
},
"timeline": [
  [0,   "cam.shot", { "size": "full", "on": "yo" }],
  [3,   "cam.cut",  { "size": "full", "on": "viajero" }]
]
```

- Separa las zonas **≥ 400–500 m** en `x` o `z` para que las geometrías y nieblas no se pisen.
- Cada personaje/prop debe estar en las coordenadas de su zona; no hay jerarquía “prop dentro de env”.
- `cam.cut` a una entidad de otra zona cambia el entorno solo; no hace falta nada más.
- Para forzar el entorno: `[t, "cam.env", {"on": "campo"}]`; para devolver el control a la cámara: `[t, "cam.env", {"on": "auto"}]`.
- El cambio de atmósfera es instantáneo (encaja con cortes duros). Si haces un `glide` entre zonas, el fondo cambiará a mitad del movimiento.
- Los entornos inactivos siguen en la escena; a 400+ m quedan fuera del plano o totalmente en niebla. Para escenas con muchos entornos, reutiliza dos y cambia sus parámetros (`set` no aplica a `env`; usa `show/hide` o crea zonas separadas).

**Ejemplo listo:** `examples/scene_envs.json` (oficina → campo → oficina). Test: `node tests/envs.mjs`.

---

## 7. Props y objetos (`kits/kit_props.js` + `engine/helpers.js`)

### 7.1 Cómo se define un prop

```js
P('nombre', 'descripción para la IA', { color: '#ff0000', size: 1 }, (H, p) => {
  const g = H.grp([
    H.box(p.size, p.size, p.size, p.color, { y: p.size / 2 }),
    H.sph(0.2, '#fff', { y: p.size + 0.2 }),
  ]);
  return { obj: g, joints: { handR: H.grp([]) } };
}, { opts: { /* ... */ } });
```

- **Base en `y=0`** (convención del proyecto).
- Devuelve `{ obj, joints? }` o directamente un `Object3D`.
- `H.*` ya añade contorno automático (`hulls`) salvo `out:0`.
- **Acabado:** `H.rbox(w,h,d,c,{r})` hace cajas con esquinas redondeadas y bisel; `H.woodTex(color, seed)` devuelve una textura de veta para `mat:{map:...}`; `H.blob(w,d)` es una sombra de contacto suave.
- **Sombra automática:** todo prop con base en `y=0` recibe una sombra de contacto (tamaño = huella × 1.42). Para quitarla, `shadow:false` en el `P(...)` o añade el nombre a `NO_SHADOW` en `engine/core.js`. Los props que flotan o se sostienen ya están excluidos, y si el prop se adjunta a una mano (`attach`) la sombra se oculta sola.
- **Idle:** `flag` ondea, `balloon` flota, `tree` balancea la copa y `bulb` pulsa; usan `phase(id)` para no ir sincronizados.
- Si el prop tiene estado animable, añade `chans`, `actions` y `update` (ver `clock`, `door`, `scale`, `bars`, `pie`, `chart_line`).
- Si es un texto, usa `TXT()` + `swap` (ver `label`, `bubble`, `sign`, `wanted`).
- `billboard:true` para textos que miran a cámara.

### 7.2 Props existentes (agrupados)

| Grupo | Props |
|---|---|
| Texto/símbolos | `label`, `bubble`, `emoji`, `question`, `exclaim`, `sign`, `wanted` |
| Formas | `shape`, `arrow`, `heart`, `star`, `line` |
| Mobiliario | `chair`, `table`, `desk`, `laptop`, `phone`, `book`, `cup`, `door`, `throne`, `podium`, `cage` |
| Dinero/objetos | `coin`, `bill`, `moneybag`, `gift`, `bomb`, `key`, `lock`, `bulb`, `clock`, `trophy`, `flag`, `balloon`, `megaphone` |
| Escenografía | `tree`, `house`, `car`, `rocket`, `cloud`, `halo`, `crown` |
| Western | `revolver`, `wanted` |
| Datos | `bars`, `pie`, `chart_line` |
| Otros | `ballot_box`, `ballot`, `scale`, `crowd` |

### 7.3 Props en la mano

```json
[1.2, "revolver", {"kit": "prop.revolver"}],
[1.3, "revolver.attach", {"to": "eddie", "joint": "handR", "off": [0,-0.05,0.05]}]
```

Joints del personaje: `head`, `handL`, `handR`, `footL`, `footR`, `chest`, `back`, `top`, `hip`.

---

## 8. Estilo global (tinta, DOF, grade, luz)

### 8.1 Tinta (`engine/post.js`)

Pipeline: color con MSAA 4 → normales+profundidad → tinta → lente (DOF) → tone map neutral + saturación.

| Qué cambiar | Dónde | Efecto |
|---|---|---|
| Color de la tinta | `ink: '#241726'` (uniform, ≈L15) | Debe casar con `INK` de `kit_bean` |
| Grosor cerca/lejos | `mix(6.0, 3.0, smoothstep(6.0, 90.0, z0))` (≈L25) | `hs` escala con 1080×1920 |
| Ruido del trazo | `jit` y `vn` (≈L24) | Aspecto "dibujado a mano" |
| Sensibilidad de silueta/pliegue | `step(0.012, sec)` y `dot(...) < 0.82` (≈L34-35) | Más o menos líneas interiores |
| Desvanecido con niebla | `fade = 1 - smoothstep(fogFar*0.55, fogFar*0.9, zn)` (≈L37) | |
| Fuerza y radio del DOF | `coc()` y bucle de 40 muestras (≈L47, L53-60) | |
| Saturación | `sat` desde `lookDef.sat` (≈L108) | |
| Tone map | `neutral()` (≈L48-50) | |

> Los personajes/tarjetas **no reciben** la tinta del mundo: se les da una máscara especial en `_normalPass()` para que su propio contorno (Canvas2D) sea el que manda.

### 8.2 Luz (`engine/lights.js`)

`LOOKS` define:
- `sky: [arriba, horizonte]`
- `fog: [color, cerca, lejos]`
- `sun: { az, el, color, int }` (el sol es **relativo a la cámara**)
- `hemi: { sky, ground, int }`
- `card: [r,g,b]` (tinte de las tarjetas)
- `sat`, `disc`, `shade`

Para añadir un look:

```js
export const LOOKS = {
  day: { ... },
  golden: { ... },
  noche: {
    sky: ['#050a20', '#243b6b'], fog: ['#243b6b', 20, 180],
    sun: { az: -40, el: 20, color: '#9fb8ff', int: 1.2 },
    hemi: { sky: '#26356b', ground: '#0b1030', int: 0.8 },
    card: [0.72, 0.8, 1.1], sat: 1.05, disc: null, shade: 90,
  },
};
```

Luego en la escena: `"meta": { "look": "noche" }`.

> `applyLook()` pone `scene.background = null` y usa la cúpula de cielo. Si quieres un color plano, usa `meta.bg`.

### 8.3 La tarjeta y el look

En `Engine.update()` (≈L591) los materiales registrados en `cardMats` reciben `lookDef.card`. Eso es lo que hace que el personaje se vea más cálido en `golden`. Si creas un personaje nuevo, registra su material si quieres ese tinte.

---

## 9. Cámara y planos (`engine/core.js`)

| Constante | Qué hace | Dónde |
|---|---|---|
| `CAM0` | Estado inicial: `lx,ly,lz,dist,az,el,fov,roll,crp,dof` | ≈L260 |
| `SIZES` | Altura de encuadre y altura del punto de mira por plano | ≈L258 |
| `DOF_BY_SIZE` | Desenfoque automático por plano (`close=12`, `wide=0`…) | ≈L262 |
| `creep` | Avance lento automático por plano | `reset()` ≈L297 y `creepFrom()` ≈L530 |

Tamaños: `ecu`, `face`, `close`, `medium`, `full`, `wide`, `vwide`.

Acciones de cámara: `shot`, `cut`, `pan`, `zoom`, `orbit`, `tilt`, `roll`, `fov`, `follow`, `unfollow`, `shake`, `punch`, `kick`, `dof`.

Ejemplo de plano:

```json
[2.0, "cam.shot", {"size": "close", "on": "eddie", "roll": -4, "d": 0.7, "dof": 14}]
```

> El `dof` manual manda; si no lo pones, se usa el automático del tamaño de plano. `cam.kick` es la sacudida seca de impacto.

---

## 10. HUD, subtítulos, SFX y partículas

### 10.1 HUD (`kits/kit_env.js`, bloque `HUD`)

Capa ortográfica fija de **1080×1920**, coordenadas normalizadas `x,y ∈ [-1,1]` con **y hacia arriba**. `(0,0)` es el centro.

| HUD | Uso |
|---|---|
| `hud.flash` | Destello/fundido (lo usan `fx.flash` / `fx.fade`) |
| `hud.vignette` | Viñeta |
| `hud.speed` | Líneas de velocidad |
| `hud.bars` | Bandas cinematográficas |
| `hud.title` | Título grande (`texts` + `swap`) |
| `hud.card` | Tarjeta de dato/cita |
| `hud.stamp` | Sello inclinado |
| `hud.emoji` | Emoji enorme |
| `hud.counter` | Contador animado (`set{val}`) |
| `hud.progress` | Barra de progreso (`set{v}`) |
| `hud.arrow` | Flecha 2D |

### 10.2 Subtítulos (`engine/subs.js`)

Están **desactivados por defecto** (`on:false`), tanto en el motor como en el Studio. La mecánica sigue intacta: se generan desde el transcript y se activan con `meta.subs.on:true` o con la casilla **subs** del Studio.

```json
"subs": { "on": false, "style": "karaoke", "hi": "#ffd93b", "y": -0.28, "maxWords": 3, "size": 96, "caps": false }
```

Estilos: `karaoke` (palabra activa en color), `pop` (aparecen al hablar), `plain` (blanco fijo).
`[t,"subs.hide",{d}]` / `[t,"subs.show"]` para ocultarlos.

### 10.3 Sonido (`engine/sfx.js`)

16 efectos sintetizados: `pop whoosh ding boom buzz cash click tada sad zap knock tick alarm swipe laugh bell`.

```json
[1.2, "sfx.boom", {"v": 0.9}]
```

### 10.4 Partículas (`engine/particles.js`)

`fx.burst{kind, at, n, d, colors}` con `kind: confetti|sparks|smoke|rain|snow|hearts|stars`.

---

## 11. La escena JSON (contrato con la IA)

```json
{
  "meta": {
    "look": "day",
    "bg": "#cfe8ff",
    "post": true,
    "creep": 0.04,
    "light": { "amb": 1.15, "sun": 1.9 },
    "fog": [20, 60],
    "subs": { "on": false, "style": "karaoke", "hi": "#ffd93b", "y": -0.28, "maxWords": 3 },
    "duration": 12
  },
  "ents": {
    "mundo": { "kit": "env.town", "look": "day" },
    "eddie": { "kit": "char.bean", "preset": "eddie", "pos": [-1.2,0,1], "ry": 25 },
    "revolver": { "kit": "prop.revolver", "hidden": true }
  },
  "timeline": [
    [0, "cam.shot", { "size": "wide", "on": ["eddie"], "roll": 4 }],
    [0, "eddie.emote", { "name": "panic" }],
    [1.5, "cam.shot", { "size": "close", "on": "eddie", "d": 0.7 }],
    [2.0, "revolver.show"],
    [2.1, "revolver.attach", { "to": "eddie", "joint": "handR" }],
    [3.0, "fx.burst", { "kind": "sparks", "at": "eddie" }]
  ]
}
```

**Tiempos por ancla** (`engine/words.js`):

| Formato | Significado |
|---|---|
| `3.2` | Segundos absolutos |
| `"@dios"` | Inicio de esa palabra |
| `"@dios>"` | Fin de esa palabra |
| `"@dios#2"` | Segunda aparición |
| `"w12"` | Palabra nº 12 |
| `"s3"` | Inicio de la frase 3 |
| `"@dios>+0.2"` | Fin + 0,2 s |
| `{"until":"@mortales>"}` | Duración hasta ese instante |

**IDs reservados:** `cam`, `fx`, `sfx`, `subs`, `meta`.

**Reglas:** todo `hidden:true` necesita un `show`; puedes tener varios `env` en zonas separadas (se activa el más cercano a cámara o el fijado con `cam.env`); mucho mejor reutilizar entidades (`hide/show`, `set`) que crear decenas.

---

## 12. Kits nuevos con IA vs. archivos

Hay dos caminos y conviene no mezclarlos:

### A) Kits nuevos desde el Studio (`studio.js`)
- Pestaña **Nuevos** → pegas un bloque JS con `register(...)`.
- Se ejecuta con `new Function('register','EASE', code)`, **sin imports**.
- Se guarda en `localStorage` (`sk_kits`) y se reinstala al cargar.
- Sirve para props/entornos pequeños generados por la IA.
- ⚠️ "Quitar" un kit no lo elimina de `REG` hasta recargar la página (lo dice el propio Studio).
- ⚠️ Si el código nuevo redeclara un nombre, puede pisar un kit existente. Usa nombres únicos.

### B) Kits en archivos (`kits/*.js`)
- Control total, versionable en git, testeable.
- Requiere añadir el `import` en `studio.js`, `tests/run.mjs`, `tools/make_prompt.mjs` y `tools/preview_cards.mjs`.
- Es lo recomendable para personajes y fondos "de verdad".

### 12.1 Pestaña 3D: galería y generador de prompts

**Ver modelados** (`#p3D → #vGal`):
- Lista viva de `REG.env` y `REG.prop` (incluye kits personalizados).
- Visor 3D propio (`#gprev`, un segundo `Engine` a 960×640) que construye el kit real, no una miniatura. Usa el mismo postproceso que el vídeo para que colores y tinta coincidan.
- **Girar** (apagado por defecto) orbita la cámara en entornos y rota el prop; sirve para comprobar volumen y encuadre. Solo repinta cuando giras o cambias de kit, así no gasta GPU de fondo.
- **Copiar uso** copia una entrada lista para pegar dentro de `ents`; **Ver en Kits** salta al catálogo filtrado.
- Los props se encuadran solos con `Box3` (tamaño real); los entornos usan un plano general fijo a escala humana (cámara a ~11 m, mira a y≈1,45).

**Crear kit** (`#p3D → #vGen`):
1. Elige **Entorno** o **Prop**.
2. Escribe nombre, descripción y detalles (paleta, hora, objetos, escala…).
3. Elige **Destino**: archivo (`kits/kit_env.js` / `kits/kit_props.js`) o Studio (**Nuevos**).
4. **Generar prompt** → aparece un prompt completo con: reglas del motor, firma `register(...)`, lista de helpers `H.*`, reglas de cielo/suelo/luz, un ejemplo de referencia y el formato de salida.
5. **Copiar** o **Descargar .md** y pásalo a la IA. El prompt pide un único bloque `register(...)`, sin imports.

El prompt se guarda en `localStorage` (`sk_kitgen`) para no perder la descripción. Al añadir el kit, la galería y el catálogo se refrescan solos. Recuerda que el prompt maestro de la pestaña **Prompt** solo cambia al pulsar **Generar prompt**.

**Qué ve la IA del kit:** `register` guarda `desc`, `params`, `opts`, `actions`, `chans`, `doc`. `engine/catalog.js` lo convierte en texto compacto y `engine/prompt.js` lo inyecta. Por eso, si añades una pose o un parámetro y quieres que la IA lo use, **documenta en `doc.lists` / `doc.note`**.

---

## 13. Recetas concretas paso a paso

### Receta 1 — "Quiero que el personaje sea azul con gafas"
1. Abre tu escena JSON.
2. En el `ents` del personaje añade:
   ```json
   "color": "#2f6fd6", "skin": "#dce6ff", "glasses": "round"
   ```
3. **Aplicar (Ctrl+Enter)**.
4. Si no cambia, revisa que no haya un `preset` pisando el valor (ver 5.1).

### Receta 2 — "Quiero otro estilo de sombrero"
1. `kits/kit_bean.js` → `HATS` (≈L70): añade `'sombreroMexicano'`.
2. `drawHat` (≈L144): añade `case 'sombreroMexicano': …`.
3. Recarga con Ctrl+F5.
4. Úsalo: `"hat": "sombreroMexicano"`.
5. Si quieres que la IA lo sepa, ya sale solo del array `HATS` en el catálogo.

### Receta 3 — "Quiero un pueblo al atardecer más rojizo"
1. `kits/kit_env.js` → `TOWN.sunset` (≈L44): ajusta `sky`, `sand`, `shade`, `mesa`, `tint`.
2. Opcional: `engine/lights.js` → `LOOKS.golden` (sol, niebla, tinte de tarjetas).
3. En la escena: `"mundo": { "kit": "env.town", "look": "sunset" }`.
4. Si el cielo no cambia, comprueba que no haya `meta.bg`.

### Receta 4 — "Quiero una tinta más gruesa y negra"
1. `engine/post.js` ≈L15: `ink: new T.Color('#0a0a10')`.
2. ≈L25: cambia `mix(6.0, 3.0, …)` por `mix(8.0, 4.0, …)`.
3. `kits/kit_bean.js` ≈L93-94: iguala `INK` y sube `LW`.
4. Prueba en `close` y `wide`: la tinta escala con la distancia a propósito.

### Receta 5 — "Quiero un fondo nuevo (oficina moderna)"
1. `kits/kit_env.js`: añade un `ENV('oficina', …)` como en 6.4.
2. Usa primitivas `H.box/pln/cyl` y `textTex` para carteles.
3. Si quieres luz propia, llama a `e.eng.setLook('day')` o `setBg(e, '#e8edf2', [25,70])`.
4. Recarga y usa `"kit": "env.oficina"`.

### Receta 6 — "Quiero un prop nuevo (micrófono)"
1. `kits/kit_props.js`:
   ```js
   P('micro', 'Micrófono de mano', { color: '#222', r: 0.06 }, (H, p) => ({
     obj: H.grp([
       H.cyl(p.r, p.r, 0.28, p.color, { y: 0.14 }),
       H.sph(p.r * 1.6, '#444', { y: 0.32 }),
       H.cyl(0.02, 0.02, 0.12, '#888', { y: 0.4 }),
     ]),
   }));
   ```
2. Recarga, aparece en **Kits**.
3. `attach` a `handR`.

---

## 14. Pruebas y depuración

| Comando | Qué hace |
|---|---|
| `node tests/run.mjs` | Smoke test por defecto (`examples/scene_dios.json`): issues + barrido 30 fps buscando NaN |
| `node tests/run.mjs examples/scene_bean.json examples/transcript.json` | Prueba `char.bean` + `env.town`; el stub ya soporta texturas con `repeat`/`offset`, así que este ejemplo también da 0 issues |
| `node tests/anim.mjs` | Poses escalonadas, ciclo de caminar/correr y squash del salto (`examples/scene_anim.json`) |
| `node tests/props.mjs` | Sombras de contacto, cajas redondeadas, veta de madera e idle (`examples/scene_props.json`) |
| `node tests/envs.mjs` | Varios `env` en una escena y cambio de atmósfera con `cam.env` |
| `node tests/poses.mjs` / `motion.mjs` / `solve.mjs` | Pruebas específicas de poses/movimiento/anclas |
| `node tools/make_prompt.mjs examples/transcript.json notas.txt` | Genera el prompt sin abrir el navegador |
| `node tools/preview_cards.mjs cards.png` | Hoja de personajes (requiere `npm i canvas`) |

En el navegador:
- Consola (F12) → errores de módulos/kits.
- Pestaña **Escena** → panel de `issues` (errores rojos, warnings amarillos, sugerencias "¿quisiste decir…?").
- Pestaña **Kits** → lista viva de `REG`; si tu kit no aparece, no se importó o falló el `register`.
- Pestaña **3D → Ver modelados** → comprueba que el kit se construye y se ve; si el visor queda vacío, mira la ficha (`#ginfo`) y la consola.
- Pestaña **3D → Crear kit** → genera un prompt y revísalo antes de copiarlo.
- Pestaña **Prompt** → comprueba que tu kit/pose nueva sale en el catálogo.

---

## 15. Trampas comunes y checklist

### Antes de tocar `engine/core.js`
- [ ] ¿Seguro que no basta con un kit? El motor es compartido por todo.
- [ ] ¿Estás cambiando una acción genérica (`GEN`) que usan todos los kits?
- [ ] ¿Afecta a la determinismo? Nada de `Math.random()` ni `Date.now()` en `update()`.

### Antes de tocar un kit
- [ ] ¿El nombre del kit ya existe? `REG` es global.
- [ ] ¿Mantienes el alias `char.stick` si renombras el personaje?
- [ ] ¿Añadiste el `import` en los 4 archivos?
- [ ] ¿Documentaste params/acciones en `doc` para que la IA los use?
- [ ] ¿El kit nuevo tiene `build()` que devuelve un `Object3D` y, si aplica, `joints`?
- [ ] ¿La base está en `y=0`?
- [ ] ¿Usas `H.rng()` para cualquier aleatoriedad?

### Antes de tocar personajes
- [ ] ¿Estás cambiando el estilo **global** (`INK`, `LW`, `U`) o solo un preset?
- [ ] Si añades un canal visual, ¿lo metiste en la `key` de caché de `apply()`?
- [ ] ¿La tarjeta conserva `userData.noink = true`?
- [ ] ¿Probaste `ry` 0, 90 y 180 (frente, perfil, espaldas)?
- [ ] ¿Probaste un plano `close` y un `wide` (resolución dinámica)?

### Antes de tocar fondos
- [ ] Si hay varios `env`, ¿están separados ≥400 m y sus personajes/props en la misma zona?
- [ ] ¿El `cam.cut` cae en la zona correcta (o hace falta `cam.env`)?
- [ ] ¿`meta.bg` está anulando tu cielo sin querer?
- [ ] ¿El `look` del `env` pisa el `meta.look`? (es intencional en `town`/`field`)
- [ ] ¿La niebla y el `fogFar` de la tinta siguen casando?
- [ ] ¿Los planos decorativos llevan `noink` si no quieres contorno?

### Errores típicos
| Síntoma | Causa probable |
|---|---|
| "kit X no existe" | Falta el `import` del archivo o el `register` falló |
| El personaje sale rosa/cuadrado | `build()` lanzó una excepción; mira issues |
| Cambio un parámetro y no pasa nada | El preset lo pisa, o el parámetro no se usa (p. ej. `shoes`) |
| El canvas del personaje no se actualiza | Falta el canal en la `key` de caché |
| La tinta rodea al personaje | Falta `userData.noink = true` en la tarjeta |
| Todo negro o sin tinta | `meta.post:false` o el navegador no soporta el postproceso |
| El fondo no cambia | `meta.bg` manda; o el `env` llama a `setBg`/`setLook` después |
| Emojis/textos del mundo (`prop.emoji`, `bubble`, `label`) salen borrosos como el fondo | El pase de profundidad los ignoraba por ser transparentes; el plano necesita `userData.noink = true` (H.label ya lo hace) |
| Al rebobinar “bailan” cosas | `Math.random()` en un kit (rompe el determinismo) |
| El kit nuevo no sale en el catálogo | Se instaló pero hay que recargar, o el nombre está duplicado |
| El visor 3D sale vacío o con error | El `build()` del kit lanza una excepción; mira `#ginfo` y la consola. También puede faltar el contexto WebGL (cierra pestañas) |

---

## 16. Anexo — Catálogo actual (resumen)

**Personaje** `char.bean` (alias oculto `char.stick`)
- Poses: `stand, relaxed, cheer, victory, armsOut, hips, point, pointUp, shrug, think, arms_crossed, facepalm, hands_head, scared, sad, angry, flex, sit, sit_type, crouch, run, slump, proud, salute, hold, hold2, carry, sleep, reach, lookup, tpose`
- Emotes: `neutral, happy, laugh, sad, cry, angry, surprised, scared, smug, sleepy, think, love, confused, wink, deadpan, panic, malice, calm, tense, gag, excited`
- Acciones: `pose, emote, talk, walk, run, jump, wave, nod, nope, clap, laugh, cry, dance, tremble, look, pointAt, reset` + genéricas
- Estilos de baile: `bounce, disco, robot, floss`

**Acciones genéricas (cualquier entidad):** `show, hide, move, at, face, turn, scale, squash, rot, fade, set, spin, bob, pulse, wobble, shake, pop, attach, detach`

**Cámara:** `shot, cut, pan, zoom, orbit, tilt, roll, fov, follow, unfollow, shake, punch, kick, dof`

**FX:** `shake, punch, kick, flash, fade, bars, speed, vignette, burst`

**Entornos:** `field, room, city, town, saloon, telegraph, stage, space, void`

**HUD:** `flash, vignette, speed, bars, title, card, stamp, emoji, counter, progress, arrow`

**SFX:** `pop, whoosh, ding, boom, buzz, cash, click, tada, sad, zap, knock, tick, alarm, swipe, laugh, bell`

**Partículas:** `confetti, sparks, smoke, rain, snow, hearts, stars`

---

## 17. Orden recomendado para evolucionar el proyecto

1. **Semana 1 — personaje:** cambia colores/presets desde la escena; luego añade un sombrero y una pose nuevas. No toques el motor.
2. **Semana 2 — fondo:** clona `env.town` en un `env.town2` y cambia paleta + fachadas. Compara con el original.
3. **Semana 3 — props:** añade 3–5 props propios con `H.*`. Aprende `attach`.
4. **Semana 4 — estilo:** ajusta tinta (`post.js`), look (`lights.js`) y DOF. Haz comparativas en `close`/`wide`.
5. **Después:** personaje nuevo completo (archivo aparte), o un look nuevo (`noche`), o exportación/audio.

> Consejo: haz **un cambio pequeño, recarga, mira issues, prueba `node tests/run.mjs`**. Este proyecto está diseñado para que cada cambio sea reversible y verificable. Evita refactors grandes de `core.js` hasta dominar los kits.

---

*Documento generado tras analizar `engine/`, `kits/`, `studio.js`, `examples/` y `tests/`. Los números de línea son orientativos ("hoy"); usa los nombres de funciones/constantes para localizarlos si el archivo cambia.*
