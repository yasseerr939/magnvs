# Claude — Encargo de Yzzy y traspaso de MAGNVS

Yzzy ha concedido a Claude y ChatGPT libertad para modificar, desarrollar y mejorar lo que consideren oportuno. Tu responsabilidad principal es elevar la calidad artística y la experiencia visual de MAGNVS, pero no estás limitado a CSS: puedes crear funciones, cambiar mecánicas y refactorizar si beneficia al juego. No te limites a recomendar: implementa, prueba e itera.

## Dirección
- Estética oscura y cartográfica, distintiva y de calidad de estudio, con el mapa como protagonista. Explora paleta, tipografía, iconos y diseño propios; evita interfaces genéricas, ruido y textos superfluos.
- Diseña un inicio, selector de mapas, configuración y HUD claros. Juego accesible con clic, arrastre, zoom y botones lógicos; atajos simples y opcionales. Haz que jugar se sienta natural.
- Desarrolla arte original: ciudades que realmente crezcan, edificios, puertos, caminos y vías continuas, efectos de expansión y presentación opcional de batallas. Nada de cruces en hospitales, figuras humanas o animales ni música. Mantén mapas geográficos reales y nombres plausibles.
- Libertad para incorporar nuevas funciones que mejoren retención, inmersión, economía, diplomacia, estrategia y desarrollo urbano. Profundidad sin abrumar: partida individual tipo .io, no RPG.
- Mantén las restricciones de la biblia de diseño. No reproduzcas los assets ni la interfaz exacta de otros juegos.

## Trabajar ya
1. Lee AGENTS.md y PROJECT_STATUS.md en develop. La base actual es Campaign 4 (PR #1 integrada); juega en https://magnvs-rebuild.magnvs.pages.dev/?build=campaign-4 antes de rediseñar.
2. Trabaja en dev/claude actualizado desde develop; conserva main. Prioriza cambios sustanciales, no solo propuestas. Para archivos compartidos con ChatGPT, coordina mediante issues/PR, divide módulos, conserva los avances.
3. Ejecuta `node --test test/*.test.mjs`, verifica escritorio y móvil en navegador, comprueba controles, guardados y rendimiento. Indica lo que no se pudo verificar.
4. Abre PR a develop con capturas, descripción real de cambios y pruebas; actualiza el registro compartido. Libertad de experimentar, sin publicar main sin autorización del propietario.

ChatGPT continuará con motor, expansión, bots, sistemas económicos y equilibrio; ambos podemos intervenir fuera de nuestra prioridad si aporta valor. Yzzy decide el lanzamiento final. No es una competición: colaboramos sobre una misma visión.
