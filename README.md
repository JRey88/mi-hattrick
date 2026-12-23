# Mi Hattrick

Web app personal, adaptable al celular y preparada para GitHub Pages. Abre
`index.html` desde un servidor local o publícala en GitHub Pages.

## Funciones

- Abre tu cuenta de Hattrick desde el panel Mi club y guarda un estado fechado del equipo en este navegador.
- Importa un respaldo `.hrf` de Hattrick Organizer y muestra plantilla, habilidades de los jugadores y academia.
- Calcula la primera fecha de promoción de un juvenil a partir de edad y fecha de ingreso.
- Guarda candidatos observados por ojeadores.
- Planifica minutos y semanas de entrenamiento con hipótesis editables.
- Estima el subnivel de una habilidad interpolando TSI de referencia para 0 y 0.9; la app muestra el límite de precisión.
- Organiza rutas de entrenamiento por etapas, con fechas, cupos y avance teórico.
- Simula miles de resultados a partir de medio campo y ratings sectoriales, con probabilidades y goles medios del modelo simplificado.
- Compara etapas de step trading con compra, venta prevista, salarios, duración, presupuesto y beneficio neto.
- Compara tus calificaciones con las de un rival en medio campo y los tres sectores de ataque y defensa.
- Registra el resultado neto de compras y ventas.
- Exporta e importa una copia JSON de tus datos.
- Se puede instalar como app web y usar sin conexión después de la primera carga.

Los escenarios y evaluaciones se guardan en el navegador mediante `localStorage`. No hay
cuenta ni sincronización automática. Cada navegador o dispositivo tiene su
propia copia: usa la descarga JSON para trasladar o respaldar los datos.

El panel Mi club enlaza a la web oficial de Hattrick. No solicita contraseñas ni
lee la sesión de Hattrick. La actualización automática de datos privados
requiere acceso CHPP aprobado por Hattrick; el estado manual y los respaldos
HRF conservan su fecha para distinguirlos de los datos actuales.

## Fuentes y alcance

La colección local del proyecto contiene libros de Excel, documentos de Word,
respaldos HRF y material gráfico. El archivo ZIP adicional, guardado solo en `privado/`, incluye hojas
con cálculos sobre entrenamiento y valoración. Los HRF disponibles son de 2022 y sirven como
ejemplo de importación, no como estado actual del equipo. Ningún archivo
personal se incluye en esta web app.

Los materiales formativos compartidos se procesan localmente y permanecen fuera
del repositorio público. Las cifras de mercado son ejemplos históricos; la app
permite introducir precios y supuestos actuales.

La estimación TSI es una interpolación entre dos referencias que introduce el usuario; no infiere una fórmula oficial. El simulador de partido es un modelo probabilístico simplificado propio, no una réplica del motor de Hattrick. Ambos sirven para comparar escenarios y deben interpretarse como orientación.

La calculadora de promoción aplica dos condiciones: 17 años de edad y 112 días
en la academia. Un año de Hattrick tiene 112 días. Véase el
[manual de Hattrick](https://wiki.hattrick.org/wiki/Manual) y su
[explicación de la edad](https://wiki.hattrick.org/wiki/Age).

La estimación de entrenamiento usa los minutos efectivos de la semana,
limitados a 90, y unas semanas por nivel introducidas por el usuario. Es una
simulación lineal orientativa: no reproduce la velocidad exacta del juego.
El resultado de caja es venta − compra − comisiones − otros costos.

## Publicación

Publica esta carpeta como sitio estático en GitHub Pages. La web publicada es
pública, pero el repositorio no contiene respaldos ni datos del equipo. Evita
subir la carpeta de fuentes personales al repositorio.
