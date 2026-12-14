# Bitácora de implementación

## Plan y decisiones iniciales · 14 de diciembre de 2026

0. Diagnóstico realizado. Repositorio Git vacío, rama master sin commits ni remoto. Windows NT 10.0.26300, PowerShell 5.1, Git 2.55, Python 3.13.5, Node 24.14, npm 11.9, VS Code, Chrome y Edge. Sin gh, uv ni actionlint en PATH.
1. Verificar primero WDI del Banco Mundial, condiciones por indicador, revisiones y API.
2. Configurar dependencias bloqueadas, VS Code y base de publicación.
3–6. Recorrer una serie de México y países comparables desde el JSON inmutable hasta Parquet con DuckDB. Mantener una estrella común por año, país e indicador. Validar antes de activar una edición.
7–8. Probar visualización y SQL con un Worker local. Ampliar por dominios tras la primera comprobación. Generar cortes pequeños para la navegación sin Wasm.
9. Separar CI, actualización y publicación en Actions.
10. Auditar con pruebas de calidad, reconciliación y navegación a través de HTTP estático.
11. Documentar resultados, decisiones, reproducción y limitaciones.
12. Ensayar despliegue local en subdirectorio. El despliegue remoto requiere autorización y un destino GitHub.

## Ejecución de las fases 1 a 6 y piloto de 7–8

- Fase 1. API V2 WDI verificada sin token. Fichas CC BY 4.0 revisadas. INEGI y Banxico se evalúan por separado por sus requisitos de acceso.
- Fase 2. Entorno con uv y npm, configuración versionada en JSON. Instalación limpia tras un conflicto entre instalaciones simultáneas. Se fijó css-what 8.1.0 y se repitió npm audit.
- Fase 3. Descarga piloto del PIB, 43,127 bytes de observaciones. SHA-256 a7d45711e5c5487a7429f7e457ca621f8754ee1e724b5a08b14f0f24ac746775.
- Fases 4–6. La primera carga verificó 208 filas, ocho países y 26 periodos. DuckDB con siete dimensiones, una tabla de hechos y tres vistas de servicio. Salida cotejada con PyArrow.
- Piloto 7–8. Chromium consultó desde /data-warehouse/ la serie mexicana ordenada por año. 26 filas, un SVG de ECharts. La primera ejecución pidió la extensión Parquet al servidor de DuckDB. Se incorporó la extensión firmada con hash fijo y se verificó la carga desde el mismo origen.
- Ampliación. Descarga real de 20 respuestas en 57.039 s incluyendo carga y validación. 2,080 celdas, 1,899 valores presentes y 181 ausencias. Revisión WDI 2026-11-11. Se conserva el lote de referencia en snapshots/wdi.

## Fases 7 a 12

- Fase 7. Se generaron doce páginas Astro con layout compartido, indicadores por dominio, acceso por teclado, tema persistente y filtros. Se revisaron capturas de 1440 × 960 y 390 × 844. Se corrigió el recorte del selector móvil de país.
- Fase 8. El laboratorio importa once tablas verificadas y ejecuta ejemplos, consultas personalizadas y cancelación. Se comprobó el explorador cuando falta Wasm. El sitio incluye la extensión Parquet, el motor, banderas, fuentes y créditos. Se eligió CSS nativo por el tamaño del sistema de estilos y la ausencia de un segundo framework de componentes.
- Fase 9. Tres workflows con una acción local compartida. Las versiones de las acciones se fijaron por SHA de sus lanzamientos. actionlint 1.7.12 terminó sin diagnósticos. No se ejecutó GitHub Actions.
- Fase 10. Se corrigieron la precisión temporal de Silver, la zona horaria de PyArrow para Windows y la cola de conexiones del servidor de prueba. Se aisló la bitácora de los casos de prueba. Resultado de la última suite ampliada con 21 pruebas de datos y 8 de navegador aprobadas. Sin omisiones dentro de ambas suites.
- Fase 11. Guías, diagramas Mermaid, registro de fuentes, informe académico con referencias y auditoría en docs. Evidencia de ejecución en docs/evidencia.
- Fase 12. Reconstrucción desde copia sin dependencias ni datos derivados, pruebas sobre / y /data-warehouse/, validación de archivos y arranque de Astro en modo de desarrollo. La publicación y comprobación pública se mantienen bloqueadas por falta de destino y autorización.

