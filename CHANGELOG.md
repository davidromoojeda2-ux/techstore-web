# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/); versiones con [SemVer](https://semver.org/lang/es/). Los cambios de la web anteriores al 2026-12-28 están en el `CHANGELOG.md` del repositorio base `techstore`.

## [Sin publicar]

### Agregado

- Perfiles y permisos (CU-19, historia 2, T060 y T061): lista con los módulos de cada perfil y cuántos lo usan, crear uno vacío o copiado, y cambiar un módulo a la vez con su nivel, sus acciones y sus límites. Antes de guardar se ve qué se gana, qué se pierde y a quién afecta, y se pide el motivo. Apagar un perfil nombra a quienes lo usan.
- Selector de nivel, aviso y secciones en `libs/ui`, con su catálogo en Storybook.
- Choques al guardar (CU-19, historia 4, T067): si otra persona cambió antes el perfil o la cuenta, se dice quién y a qué hora, con «Cargar su versión». Perfiles avisa cuando una misma persona podría crear y aprobar lo mismo, y Usuarios avisa antes de guardar si nadie quedaría para administrar o si alguien se quita su propio perfil Administrador.
- Aviso de resultado (RNF-30): `Toasts.show` cuenta desde cualquier pantalla lo que ya se hizo, abajo y al centro, uno a la vez y con «Deshacer» donde se pueda. Se va solo, espera al mouse y al teclado, y sale al cerrar la sesión. Ya avisa al guardar los datos o los perfiles de una persona y al guardar un perfil.
- Ficha completa en Usuarios (CU-19, historia 6, T077): hora del bloqueo y «Desbloquear ahora», sesiones abiertas y «Cerrar todas», dar una contraseña, cambio de celular, dar de baja con motivo y reactivar. Solo se ve lo que se puede hacer con esa persona.
- Formulario del motivo en `libs/ui`, compartido por Perfiles y Usuarios. Un interruptor puede decir qué falta, y una ventana ya no se pierde al insistir con Esc.
- Dispositivos (CU-08, historia 1, T034 a T036): lista de equipos con los que esperan aprobación primero, ficha de cada uno y «Registrar equipo», que entrega un código de 15 minutos con su cuadro para la cámara. Cuando el equipo lo usa, la misma ventana muestra sus tres palabras para aprobarlo o rechazarlo.
- Cuadro QR en `libs/ui` y código grande en el cuadro de secretos, con su catálogo en Storybook.
- Mi cuenta (CU-08, historia 5, T111 a T113): lo que cada quien puede hacer, cambiar la contraseña, cambiar de celular y encender o apagar su código. Al volver dice lo que confirmó el servidor.
- Sesiones abiertas y aviso de equipo nuevo (CU-08, historia 7, T129 y T130): en Mi cuenta cada quien ve dónde tiene su cuenta abierta y cierra las otras. Si alguien entra desde un navegador nuevo, una franja lo dice en todas las páginas y Mi cuenta pregunta «¿Entraste tú?»; solo se responde desde un equipo que ya se usaba. «No fui yo» lleva a cambiar la contraseña.
- Campo de código de seis números en `libs/ui`, y un interruptor puede llevar una nota.

### Cambiado

- Jerarquía de color en el ERP web (dirección visual v2.8): menú lateral amarillo con el módulo abierto en grafito profundo, encabezado grafito con la acción principal en amarillo, estados en rojo o ámbar siempre con su palabra y lo normal en gris, fila elegida en amarillo suave, botón que cobra en verde y avisos de error en rojo lleno. No cambian los pasos, los permisos ni los textos.
- La lista de usuarios se lee en pantallas angostas y con mucho zoom: cada persona pasa a una ficha con su nombre y su estado arriba, y sus perfiles y sucursales debajo.
- Los desplegables de toda la web abren una lista con la forma y los colores de la marca, con la opción elegida marcada. Firefox todavía muestra la suya.

### Corregido

- La ventana de perfiles de una persona ya no guarda a medias lo que se canceló, y los avisos no se recortan en el celular.
- Dispositivos sin equipos ya no pierde el teclado si la lista llega tarde: el foco pasa al botón «Registrar equipo» que se ve, también al cerrar la ventana con Esc (CU-08, SC-010).
