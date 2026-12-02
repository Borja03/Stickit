# StickKit Studio

Animaciones de stickmans en Three.js para TikTok (9:16). La IA solo escribe una **escena JSON**; el motor la reproduce, sincroniza con tu guion y la exporta.

## Arrancar
1. Windows: doble clic en `iniciar.bat` · Mac/Linux: `iniciar.command` (o `python3 start.py`). Se abre http://localhost:8765
2. Necesita internet la primera vez (carga three.js). Para trabajar sin conexión, guarda `three.module.js` (r160) en `vendor/`.
3. Pulsa **Cargar ejemplo** para ver un vídeo de prueba.

## Flujo de trabajo
1. Carga tu `transcript.json` (botón *Guion*). También sirve arrastrar archivos a la ventana. Opcional: carga el **audio** de la locución.
2. Pestaña **Prompt** → *Generar prompt* → *Copiar*. Pégalo en un chat nuevo (ya lleva catálogo + guion compacto).
3. La IA responde con un bloque ```json (escena) y, solo si hace falta, bloques ```js (kits nuevos).
4. Kits nuevos → pestaña **Kits nuevos** → pegar → *Añadir kit*. Escena → pestaña **Escena** → pegar → *Aplicar* (Ctrl+Enter).
5. Los errores salen en rojo con sugerencias (`¿quisiste decir…?`): copia el mensaje a la IA para que lo corrija.
6. **Exportar vídeo**: graba en tiempo real a 1080×1920 con audio (MP4 si tu Chrome lo permite, si no WebM).

## Estructura
- `engine/` motor (core, cámara, subtítulos, partículas, sfx, catálogo, prompt)
- `kits/` stickman, props, entornos y pantalla (HUD)
- `examples/` escena + transcript de ejemplo
- `tools/make_prompt.mjs` genera el prompt desde la terminal
- `tests/` pruebas con THREE simulado (`node tests/run.mjs`)

## Reglas del motor
- Todo es función pura del tiempo → puedes saltar y rebobinar sin errores.
- Tiempos con anclas a palabras: `"@dios"`, `"@dios>"` (fin), `"@cuatro#2"`, `"w12"`, `"s3"`, `+0.3`.
- Ids reservados: `cam fx sfx subs meta`.
