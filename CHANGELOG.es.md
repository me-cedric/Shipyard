# Registro de cambios

## [0.3.8]
- Estimaciones: un aviso nombra las tareas de más de 5 días, y un filtro muestra solo esas.
- Una página que no puede leer sus datos tiene un botón Reintentar junto al problema.
- Los paneles de rol del inicio, Desde tu ausencia y En curso nombran el problema cuando no se puede leer una lista. Antes mostraban un contador en cero o nada.
- Ajustes: un ajuste que no se puede guardar vuelve a su valor anterior y muestra un aviso. Aspecto tiene un botón Restablecer el aspecto.
- Paneles: un mosaico tiene Mover arriba y Mover abajo. Un panel sin mosaicos dice Sin mosaicos.
- El gráfico de líneas de un mosaico muestra su primera y su última etiqueta y su rango, y da a los lectores de pantalla la lista de valores.
- Paneles: un mosaico mantiene palabras enteras en las etiquetas de su gráfico, y los botones de un mosaico estrecho en edición pasan a otra línea en vez de cortarse.
- El gráfico de gasto de un mosaico da a cada parte su propio color, con un punto igual junto a su nombre.
- Configuración / Inicio: un paso que no te corresponde se puede marcar como No hace falta, y Reabrir lo trae de vuelta.
- Paneles: Eliminar el panel, en la página de edición, quita el archivo tras una pregunta. Un archivo que cambió desde que lo abriste se queda.
- Paneles: un mosaico tiene Filas mostradas en sus ajustes (3, 5, 10, 20 o Todas). El gráfico conserva las filas más grandes e indica que se cortaron filas.
- La etiqueta Archivos modificados, arriba, es azul y no naranja. El naranja es para lo que te espera.
- Una decisión propuesta sin responsable no muestra autor, ya no un corchete suelto. La edición en bloque de Estimaciones dice Tareas seleccionadas: 1.
- La línea Qué escribe, en el aviso de confianza de Codex, muestra una flecha: se lee como una línea que se abre.
- Configuración / Yo tiene un botón Restablecer el aspecto. Devuelve el tema, la densidad, el contraste, el tamaño del texto y el acento. Solo aparece cuando uno de ellos es distinto.

## [0.3.7]
- El asistente pide iniciar sesión, con un botón Iniciar sesión, cuando su herramienta de IA está desconectada. Antes el mensaje fallaba después de enviarlo.
- El menú de un documento, una especificación, una decisión o un archivo modificado tiene Abrir en el editor. Las filas de la lista de especificaciones tienen ahora un menú.
- Equipo / Gasto nombra el problema cuando no se puede leer el uso. Antes la página decía Aún sin uso.
- Hoy, Flujo, Biblioteca y Equipo nombran el problema cuando no se pueden leer los datos. Antes estas páginas mostraban una página vacía, un contador en cero o un Ninguno en verde.

## [0.3.6]
- El análisis de secretos, el registro y el pegado de un servidor MCP reconocen cada tipo de token de GitHub (también los de usuario, de instalación y de actualización), sea cual sea su longitud. GitHub alarga los tokens de instalación.
- Configuración / Modelos y reglas: la lista del nivel de un escalón de modelo es lo bastante ancha para leer Predeterminado.

## [0.3.5]
- Novedades muestra cada nota larga entera y la lista se desplaza. Antes las notas largas se montaban unas sobre otras.
- Equipo: el nombre de una receta de dos palabras se queda en una línea.
- Novedades está ahora en español y en alemán, desde la versión 0.3.4. Las versiones anteriores siguen ahí en inglés.

## [0.3.4]
- La descarga de macOS es un solo archivo que funciona en los chips de Apple y en los chips de Intel. Antes había dos archivos, y el de Intel en un chip de Apple hacía que macOS avisara de que la aplicación no se abrirá en el próximo macOS.
- Novedades muestra los cambios de la versión después de una actualización. Antes mostraba las notas de instalación de la página de la versión.
- El panel de la barra de menús tiene espacios regulares: 16 px alrededor del contenido, 12 px entre la cabecera, las tarjetas y los botones, y el botón Registrar queda a 8 px del borde de su tarjeta.
- Cada paso del recorrido muestra una imagen hecha con los iconos y los colores de la aplicación, no solo el primero. Un ticket que un agente tomó dice Tomada y uno que ningún agente tomó dice Sin tomar, para que no se lea como Sin responsable.
