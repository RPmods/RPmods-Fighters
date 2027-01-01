# RPmods-Fighters
Mi juego de peleas

**Android · 0.1.1 · Versión de prueba**

[Descargar APK](https://github.com/RPmods/RPmods-Fighters/releases/download/v0.1.1/RPmods-Fighters-0.1.1.apk) · [Versiones](https://github.com/RPmods/RPmods-Fighters/releases)

![Selección de Wizz y Gizz](docs/seleccion.jpg)

Juego de pelea 2D para un jugador, en horizontal y sin conexión. La partida enfrenta a una persona con la CPU. La búsqueda de rival es una simulación. En la selección, toca las miniaturas izquierda y derecha para elegir a las dos peleadoras, confirma y elige un escenario. La primera en ganar dos rondas de 60 segundos gana el duelo.

## Combate

| Control | Acción |
| --- | --- |
| Palanca izquierda | Caminar, agacharse o saltar en diagonal. Dos toques hacia delante para correr. |
| Atrás / abajo y atrás | Guardia de pie / guardia baja. La barra fina indica la resistencia de la guardia. |
| A / B | Puño / patada rápidos |
| C / D | Puño / patada fuertes. Abajo + D ejecuta un barrido. |
| Adelante + C | Agarre de cerca |
| EV o A + B | Esquiva con invulnerabilidad inicial |
| S / R | Especial principal / secundario. También se puede pulsar abajo, adelante o atrás, y un ataque. |
| U | Súper con una barra completa. Se pueden acumular tres. |

Prueba A, B, C y S seguidos al conectar cada golpe. Los impactos de un combo largo hacen menos daño. Las técnicas también están en el menú de pausa.

| Peleadora | S | R | U |
| --- | --- | --- | --- |
| Wizz | Impacto carmesí avanza a corta distancia. | Ascenso ígneo lanza al rival al aire. | Sol escarlata empuja y derriba. |
| Gizz | Prisma lunar cubre distancia. | Paso espectral permite cruzar a la espalda del rival cercano. | Eclipse gemelo dispara un prisma de mayor tamaño. |

![Duelo en el jardín](docs/duelo.jpg)

## Auras

Se empieza con 300 monedas. Cada victoria concede 100 y una derrota concede 50. La invocación cuesta 100 y devuelve 35 por duplicado. Las seis auras son cosméticas y se guardan localmente. Las probabilidades por categoría son 70 % rara, 25 % épica y 5 % legendaria. No hay cuentas, compras ni servidores.

## Compilar para Android

Se necesita JDK 17, Android SDK Platform 35, Build Tools 35.0.0, Bash, OpenSSL y zip. Define ANDROID_HOME y ejecuta desde la raíz del proyecto.

```sh
node --test tests/engine.test.js
bash tools/android.sh
```

El paquete de pruebas se escribe en dist. Para firmar versiones actualizables configura SIGN_STORE_B64 con un almacén PKCS12 codificado en base64 cuyo alias sea fighters y SIGN_PASS con la contraseña común de la clave y del almacén. Guarda ambos como secretos. En ausencia de esos valores, cada compilación genera una firma de prueba temporal. Cambiar de firma requiere desinstalar la versión anterior y puede borrar los datos locales.

GitHub Actions compila, verifica y publica una versión preliminar al actualizar VERSION en main. Para una nueva entrega también se deben subir el versionCode y versionName del manifiesto, actualizar la versión visible y preparar RELEASE.md. El proceso no sobrescribe etiquetas existentes.

## Estructura

- android contiene la actividad Android y los recursos de instalación. La actividad carga archivos locales en WebView sin permiso de Internet. Se recomienda tener Android System WebView actualizado.
- game/engine.js simula 60 pasos por segundo. game/app.js y game/battle.js contienen navegación, entrada y renderizado en Canvas. El motor está separado de la actividad para futuros puertos.
- game/intro.mp4 contiene la presentación de RPmods Games a 1080p y 30 fps. tools/render.js genera los fotogramas con Node y @napi-rs/canvas.
- tests/screens.js comprueba la navegación y entrada simultánea y genera imágenes de control en build/screens con @napi-rs/canvas. Las pruebas del motor solo requieren Node.
- Se incluyen los avisos de licencia de Barlow Condensed y DM Sans junto a sus fuentes.

La versión inicial incluye dos peleadoras y dos escenarios. Los anuncios de ronda son visuales. La voz japonesa y la variante con capa quedan pendientes.
