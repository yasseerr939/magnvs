# MAGNVS — Estado compartido
Fecha inicial: 2026-12-31. Fuente de requisitos: AGENTS.md en develop.
## Estado
Producción: main, alpha 0.9.1 según última comprobación. Reconstrucción: magnvs-rebuild, campaign-4 (a09ea83). Integrada en develop mediante PR #1; main intacta. No publicar todavía.
Preview conocida: https://magnvs-rebuild.magnvs.pages.dev/?build=campaign-4
La reconstrucción incluye expansión continua, cámara, 15 mapas, ciudades gráficas, rutas, reclutamiento, vista abstracta de batalla y guardado separado. Informes previos: nueve pruebas y una hora simulada; pendientes de reproducir. No se ha certificado calidad comercial.
## Tareas
| ID | Responsable | Estado | Criterio |
|---|---|---|---|
| P0-01 | ChatGPT | Campaign 4 integrada; pulido pendiente | Auditar expansión, reservas, fronteras y controles; corregir causas y probar en navegador |
| P1-01 | Claude (liderazgo) | Próxima prioridad | Rediseñar identidad visual, menú, mapa, HUD y edificios; libertad creativa y funcional |
| P2-01 | Ambos | En desarrollo | Revisar crecimiento urbano y rutas reales |
| P3-01 | Ambos | En desarrollo | Mejorar reclutamiento y vista de batalla |
| P4-01 | ChatGPT (liderazgo) | En desarrollo | Sustituir fiscalidad problemática, equilibrar economía, diplomacia y bots |
| P5-01A | Ambos | En curso | Auditoría de licencias, guardados, seguridad, rendimiento y pruebas independientes |
## Defectos conocidos
Sensación de juego y estética aún no aprobadas por propietario; batalla preliminar; equilibrio humano prolongado y móvil no verificados; fiscalidad pendiente; islas pequeñas y cartografía requieren revisión. Protección de ramas no configurada.
## Registro de sesiones
Añadir entrada por PR: fecha, agente, tarea, rama, commit, archivos, cambios, pruebas con resultado, limitaciones, siguiente acción. No marcar completado sin evidencia y aceptación correspondiente.
- 2026-12-31: creadas ramas develop, dev/chatgpt y dev/gemini; ampliada biblia de diseño. Sin cambios de juego ni publicación en esta sesión. Las ramas de trabajo deben sincronizar documentación desde develop antes de empezar.

- 2026-12-31: Gemini inactivo; dev/claude creada. Claude informa nueve archivos de pruebas aprobados, incluida simulación de cinco horas; resultado comunicado, no reproducido aquí. ChatGPT en dev/chatgpt: commits abf696b207fc8e24a1dc295c1bf55f83bd6add64 (pausa administrativa con histéresis y orden neutral en espera de reservas), 2e34ba256f909f20f8c70a8b2c13613a1e0dd2d8 (feedback de pausa, pérdida de captura de puntero, protección de controles). Cambios no integrados ni probados en navegador o suite. Claude: revisar especialmente que la pausa no produzca estancamiento, que reservas bajas no generen órdenes inválidas y que gestos no disparen expansión accidental. Siguiente: pruebas de regresión y ajuste de ritmo antes de integrar. main intacta.

- 2026-12-31: Campaign 4 integrada desde magnvs-rebuild (a09ea83) en develop por PR #1. Diez suites de pruebas superadas y simulación acelerada de 5h con 24 bots a resolución reducida. Verificada la navegación Marsella–Córcega/guardado; en navegador, órdenes, gobierno y previsualización/colocación de ciudad. El equilibrio final, móvil y estética aún requieren pulido. Los commits experimentales de dev/chatgpt siguen intactos y no deben integrarse sin revisar compatibilidad.
- 2026-12-31: Yzzy concede libertad de diseño y desarrollo a ambos agentes. Claude lidera estética y UX y puede crear/modificar funciones. ChatGPT lidera mecánicas y motor; ambos pueden innovar en cualquier área coordinando archivos compartidos. Ver CLAUDE.md, rama dev/claude y AGENTS.md. No se restringe a Claude a auditorías.
