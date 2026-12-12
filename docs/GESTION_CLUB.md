# Gestión de Armentia FC

## Datos y publicaciones

La fuente publicada es `data/site.json`. Cada partido guarda sus goles, asistencias, MVP y enlace a la publicación. `playerStats` conserva el resumen de temporada; al editar un partido se deben recalcular los totales y ejecutar `npm test`.

No asignar dorsales por suposición. Sarri es el nombre público de Martxel. Los dorsales confirmados son 5 DJ (Iván), 6 García (Erlantz), 7 Lier (Chubi), 8 Areitio (Julen), 10 Zubi (Eki, también escrito Ekhi) y 69 A. Ugalde (Aner). Usar el dorsal en playerStats y el nombre de plantilla o un alias confirmado en mvp. Las fichas muestran los totales guardados y cuentan los MVP de matches, sin duplicar lastMatch. Las fotos deben estar etiquetadas por el club; no identificar personas comparando caras.

## Correcciones de resultados

Cuando el club confirma un resultado erróneo en FAF, guardar `scoreOverride` con `goalsFor`, `goalsAgainst`, `source` y `confirmedAt`. La sincronización conserva la corrección, copia el marcador FAF a `officialScore` y activa `scoreDisputed` cuando no coincide. El aviso desaparece cuando la FAF coincide. Para aceptar una rectificación oficial diferente, retirar expresamente el override tras confirmación del club.

La clasificación se muestra tal como la publica la FAF; no se modifica artificialmente para ajustarla al marcador del club. Se avisa de la discrepancia.

## Calendario y vídeos

Los archivos ICS incluyen solo encuentros con fecha, hora y zona horaria confirmadas. No se inventa hora de fin. La descarga es una copia, no una suscripción: si cambia el horario hay que volver a añadir el partido.

El botón de vídeos abre el canal del club. No indica que exista un directo activo. Solo incorporar enlaces a retransmisiones concretas cuando estén verificados.

## Diseño y aprobación

Previa 9:16. Carrusel de resultado 4:5, 1080×1350: portada con foto real rotativa, estadísticas completas y MVP. Euskara como idioma principal. Negro y naranja. No retocar caras. Logos reales de Garoka, Dalvez y Abaienea con tamaño visual equilibrado y sin cajas desiguales.

Las bases de Canva convertidas desde PNG requieren revisión: la conversión puede modificar texto y elementos. Sustituir los datos históricos antes de exportar. El resultado 0–10 histórico no es correcto: fue 0–9, Sarri 1 gol y 1 asistencia.

La previa en historias de Instagram está autorizada para publicación automática. Se prepara con los datos del club y se programa en Metricool exactamente 24 horas antes del inicio, calculando el instante en UTC y mostrando la hora de Madrid. Usar BIHAR o GAUR según el día de difusión. Revisar visualmente el arte final, el orden local/visitante, los patrocinadores y la hora. Comprobar el estado del envío antes de volver a intentarlo. Una programación pendiente no acredita la publicación.

Para resultados, MVP y otras piezas se mantiene la revisión y el OK de Eneko antes de publicar. Contrastar el marcador en orden local/visitante con los goles por jugador. Usar Berdinketa en los empates. Añadir reportUrl al partido tras comprobar el enlace y su contenido.

Registrar en privado el original de cada portada, la jornada, el tipo de pieza y el estado. Comprobar todas las portadas publicadas y programadas, también del mismo partido. Un recorte cuenta como la misma foto. Solo se permite repetir en la diapositiva del MVP. Si falta el nombre del archivo, cotejar la imagen con el histórico antes de elegir.

## Seguimiento

Consultar alcance, visualizaciones, interacciones y compartidos en Metricool. Sumar alcance de publicaciones no equivale a personas únicas. Guardar fecha de consulta y enlaces. El informe para patrocinadores debe describir exposición observada, sin inventar ventas ni atribución.
