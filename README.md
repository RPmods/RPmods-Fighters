# RPmods Fighters · Arcade

**Android 0.2.0** · [Descargar el APK de prueba](https://github.com/RPmods/RPmods-Fighters/releases/download/v0.2.0/RPmods-Fighters-0.2.0.apk) · [Todas las versiones](https://github.com/RPmods/RPmods-Fighters/releases)

![Selección de Ladyfuyu y Wizz](docs/seleccion.jpg)

Juego de lucha 2D para Android 8 o superior con Android System WebView actualizado. Funciona en horizontal y sin conexión. La versión 0.1.1 se firmó con una clave temporal. Esta prueba usa otro identificador, `games.rpmods.fighters.arcade`, para poder instalarla al lado de la anterior. Cada aplicación conserva su propia partida. La versión Arcade empieza con 300 monedas.

**Jugar** simula una búsqueda y enfrenta al jugador con la CPU. Toca las miniaturas de ambos lados para elegir a las dos luchadoras, confirma y elige el escenario. Gana quien se lleve dos rondas de 60 segundos. Hay tres dificultades en Ajustes, donde también puedes silenciar la narradora japonesa sin quitar los efectos ni la música.

**Práctica** permite probar golpes sin límite de tiempo contra una rival inmóvil. Recuperas energía automáticamente y la rival se cura al terminar el combo. No se entregan monedas ni victorias. Reiniciar devuelve a ambas al centro.

## Controles táctiles

Abre **Controles** en el menú, Ajustes o la pausa. Arrastra cada botón o la palanca. Usa los signos menos y más para ajustar tamaño y opacidad por separado. Selecciona un botón, toca **Asignar** y elige un ataque, una combinación simultánea o una técnica. **Guardar** aplica los cambios en el dispositivo. La flecha descarta la edición. **Restablecer** recupera el diseño predeterminado y permite revisarlo antes de guardar.

![Editor de posición y tamaño](docs/controles.jpg)

| Entrada | Acción |
| --- | --- |
| Palanca | Arriba salta, abajo agacha. Dos toques hacia delante para correr. |
| Atrás / abajo y atrás | Guardia de pie / baja. La barra fina muestra la resistencia de la guardia. |
| A / B | Puño rápido / patada rápida |
| C / D | Puño fuerte / patada fuerte. Abajo + D barre. |
| Adelante + C | Agarre de cerca |
| A+B | Rodar. Durante la guardia gasta una barra para escapar. |
| B+C | Activa MAX con una barra. Dura 480 pasos de simulación y aumenta el daño de los golpes normales y especiales en un 12 %. |
| C+D | Golpe de derribo en tierra o aire |
| S o A+C | Especial principal. También abajo, adelante y ataque. |
| R o B+D | Especial secundario. También abajo, atrás y ataque. |
| U o A+D | Súper con una barra. También dos cuartos de círculo hacia delante y ataque. |

Prueba A, B, C y S en cuanto conecte cada golpe. Los combos largos aplican reducción de daño. Golpear durante la preparación del rival da bonificación de contraataque. Se pueden acumular tres barras.

## Técnicas

| Luchadora | S | R | U |
| --- | --- | --- | --- |
| Wizz | Impacto carmesí avanza y golpea | Ascenso ígneo intercepta saltos | Sol escarlata empuja y derriba |
| Gizz | Prisma lunar ataca a distancia | Paso espectral cruza al rival cercano | Eclipse gemelo dispara un prisma mayor |
| Ladyfuyu | Abanico de glicina lanza un proyectil. En el aire ataca en picada | Flor ascendente lanza al rival | Vendaval de seda carga con el abanico |

![Ladyfuyu lanza el abanico](docs/duelo.jpg)

### Oculto de Ladyfuyu · Lluvia de glicinas

1. Elige **Práctica** y toca la tercera miniatura del lado izquierdo. Ladyfuyu empieza con 25 % de vida y tres barras. En un duelo necesitas tener como máximo 25 % de vida y dos barras antes de activar MAX.
2. Pulsa **B+C** para activar MAX. Conserva otra barra para el oculto.
3. Cerca de la rival pulsa **D, B, C, C, ↑** en menos de 39 pasos de simulación. Suelta C entre pulsaciones. También puedes tocar el botón contextual **MAX 2** o asignar **H** a un botón en Controles.

Ladyfuyu salta hacia la posición que tenía su rival al iniciar el ataque. La caída atraviesa la guardia. Rodar a tiempo evita el golpe. Si alcanza a la rival en el aire, la expulsa con menos daño. Si falla, Ladyfuyu queda expuesta durante la recuperación.

## Auras

Cada victoria concede 100 monedas y cada derrota 50. Una invocación cuesta 100 y devuelve 35 por un duplicado. Las seis auras son cosméticas. Las probabilidades por categoría son 70 % rara, 25 % épica y 5 % legendaria. No hay cuentas, compras ni servidores.

## Compilación y verificación

Se necesita JDK 17, Android SDK Platform 35, Build Tools 35.0.0, Bash, OpenSSL y zip. Define ANDROID_HOME y ejecuta desde la raíz del proyecto.

```sh
node --test tests/engine.test.js
npm install --no-save --ignore-scripts --no-audit --no-fund playwright-core@1.56.1
CHROME_BIN="$(command -v google-chrome)" node tests/browser.cjs
bash tools/android.sh
```

El APK y SHA256SUMS se escriben en dist. GitHub Actions comprueba las propuestas y publica una versión preliminar cuando cambia VERSION en main. Al preparar otra entrega, incrementa también versionCode y versionName en el manifiesto y actualiza las notas y la versión visible.

Para firmar futuras versiones con una clave estable, configura los secretos SIGN_STORE_B64 (almacén PKCS12 en base64 con alias fighters) y SIGN_PASS (contraseña común de la clave y del almacén). No guardes la clave en Git. Sin esos valores cada compilación genera una firma efímera. Una firma distinta impide instalar una actualización encima de otra con el mismo identificador. Desinstalar borra los datos locales.

- game/engine.js simula el combate a 60 pasos por segundo. game/controls.js comparte coordenadas entre la pantalla y el editor. game/app.js y game/battle.js dibujan la interfaz y los combates en Canvas.
- La actividad de Android usa WebView con recursos locales y sin permiso de Internet. Los 14 anuncios en game/voice se reproducen sin conexión.
- game/intro.mp4 conserva la presentación de RPmods Games. tools/render.js genera fotogramas con Node y @napi-rs/canvas. tests/screens.js usa la misma biblioteca para capturas y pruebas de entrada simultánea.
- La [ilustración de Ladyfuyu en RPMods Beat](https://github.com/RPmods/RPmodsBeat/blob/7d1f1012b74806ab074f89a52299cd94ddbfff2c/assets/ui/loading/ladyfuyu.webp) sirvió de referencia para el retrato, el vestuario y las poses. Se incluyen los avisos de licencia de Barlow Condensed y DM Sans junto a sus fuentes.
