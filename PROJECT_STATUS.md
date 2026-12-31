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
| P4-01 | ChatGPT (liderazgo) | Campaign 5: pruebas superadas | Producción y servicios, mercado automático, comercio, pactos explícitos, prosperidad; pulido humano pendiente |
| P5-01A | Ambos | En curso | Auditoría de licencias, guardados, seguridad, rendimiento y pruebas independientes |
## Defectos conocidos
Sensación de juego y estética aún no aprobadas por propietario; batalla preliminar; equilibrio humano prolongado y móvil no verificados; fiscalidad sustituida en reconstrucción; falta validación humana; islas pequeñas y cartografía requieren revisión. Protección de ramas no configurada.
## Registro de sesiones
Añadir entrada por PR: fecha, agente, tarea, rama, commit, archivos, cambios, pruebas con resultado, limitaciones, siguiente acción. No marcar completado sin evidencia y aceptación correspondiente.
- 2026-12-31: creadas ramas develop, dev/chatgpt y dev/gemini; ampliada biblia de diseño. Sin cambios de juego ni publicación en esta sesión. Las ramas de trabajo deben sincronizar documentación desde develop antes de empezar.

- 2026-12-31: Gemini inactivo; dev/claude creada. Claude informa nueve archivos de pruebas aprobados, incluida simulación de cinco horas; resultado comunicado, no reproducido aquí. ChatGPT en dev/chatgpt: commits abf696b207fc8e24a1dc295c1bf55f83bd6add64 (pausa administrativa con histéresis y orden neutral en espera de reservas), 2e34ba256f909f20f8c70a8b2c13613a1e0dd2d8 (feedback de pausa, pérdida de captura de puntero, protección de controles). Cambios no integrados ni probados en navegador o suite. Claude: revisar especialmente que la pausa no produzca estancamiento, que reservas bajas no generen órdenes inválidas y que gestos no disparen expansión accidental. Siguiente: pruebas de regresión y ajuste de ritmo antes de integrar. main intacta.

- 2026-12-31: Campaign 4 integrada desde magnvs-rebuild (a09ea83) en develop por PR #1. Diez suites de pruebas superadas y simulación acelerada de 5h con 24 bots a resolución reducida. Verificada la navegación Marsella–Córcega/guardado; en navegador, órdenes, gobierno y previsualización/colocación de ciudad. El equilibrio final, móvil y estética aún requieren pulido. Los commits experimentales de dev/chatgpt siguen intactos y no deben integrarse sin revisar compatibilidad.
- 2026-12-31: Yzzy concede libertad de diseño y desarrollo a ambos agentes. Claude lidera estética y UX y puede crear/modificar funciones. ChatGPT lidera mecánicas y motor; ambos pueden innovar en cualquier área coordinando archivos compartidos. Ver CLAUDE.md, rama dev/claude y AGENTS.md. No se restringe a Claude a auditorías.

- 2026-12-31: Campaign 5, rama dev/chatgpt-campaign5 desde develop fd9d756. Economía de empresas y servicios públicos más comercio voluntario (sin efecto del antiguo slider fiscal), cuatro enfoques productivos, mercado con precios que recuperan equilibrio y transacciones sin arbitraje inmediato, opción de comprar escasez/vender excedentes automáticamente; tratados explícitos, treguas mínimas, regalos con espera y reembolso múltiple sin interés. Victoria de prosperidad sostenida, pausa voluntaria de época, industria desde Industrial, exportación/importación JSON validada, controles y operaciones en directo. 11 suites Node aprobadas; prueba de Estado pequeño, área 210 celdas, 180 s sin conquista y balance positivo; 5 horas aceleradas con 24 rivales escala 1 y 5 minutos con 100 rivales escala 3 (98 supervivientes incluyendo jugador), pruebas reproducibles con test/campaign-stress.mjs. Verificación navegador en dev-chatgpt-campaign5: fundación, prosperidad, política productiva, comercio automático, comercio y no agresión, descarga JSON, arrastre sin conquistas y avance/órdenes. Ajustados indicadores de prosperidad y temporizador de pacto, mercado manual plegado. Pendiente validación estética/móvil y equilibrio humano en campañas largas. La antigua rama dev/chatgpt se conserva; no se ha sobrescrito. El motor y la UI de campaña cambiaron: Claude debe sincronizar develop antes de editar.
