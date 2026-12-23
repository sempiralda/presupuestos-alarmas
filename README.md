# Presupuestos de alarmas

Generador de presupuestos de seguridad para viviendas y negocios. Permite preparar una propuesta desde un móvil o un ordenador y descargarla en PDF con un diseño moderno o clásico.

[Abrir la aplicación](https://sempiralda.github.io/presupuestos-alarmas/)

## Acceso

Introduce tu PIN de seis cifras la primera vez. Si el navegador admite almacenamiento persistente, se conserva una clave local y la próxima apertura pasa directamente al editor. En **Mis datos de asesor** puedes pulsar **Bloquear app** para retirar el acceso de este navegador sin eliminar presupuestos. Bloquea la aplicación antes de dejar el dispositivo a otra persona.

La clave se deriva del PIN con PBKDF2-SHA-256 y 600 000 iteraciones. El navegador comprueba el PIN al descifrar el catálogo con AES-256-GCM. Guarda una clave no exportable en IndexedDB. El PIN se procesa localmente y no se envía al servidor.

Es un bloqueo local para una web estática pública. Un PIN corto ofrece protección limitada. El historial de versiones de GitHub conserva las tarifas que se publicaron anteriormente. Evita guardar datos sensibles en un dispositivo compartido.

## Instalar la aplicación

1. Abre el enlace en Chrome para Android, Safari para iPhone o un navegador de escritorio compatible.
2. Pulsa **Instalar app** en la pantalla de acceso o **Instalar** en la barra superior. Si el navegador no ofrece el aviso automático, sigue las indicaciones que aparecen en la pantalla.
3. Abre la aplicación con conexión la primera vez. A partir de entonces puedes crear presupuestos y descargar PDF sin cobertura mientras el dispositivo conserve los recursos.

Los datos se guardan en el navegador o aplicación que uses. En algunos dispositivos, la aplicación instalada y el navegador tienen almacenamientos independientes. Guarda una copia de los PDF importantes antes de borrar los datos del sitio.

## Oferta PreSense

Al crear un presupuesto, **Vivienda** selecciona el Kit PreSense con IVA incluido y 24 meses de permanencia. **Negocio** selecciona la Alarma PreSense sin IVA y 36 meses. Ambas opciones incorporan el sistema anti-inhibición Full PreSense. El resumen muestra los importes de equipo y cuota mensual, con los extras que tengan precio.

Pulsa el resumen para abrir **Oferta económica**. Puedes modificar los importes por producto, introducir un precio global con descuento o recuperar los valores originales con **Restablecer PreSense**. Los cambios de cada tipo se mantienen al alternar entre vivienda y negocio. El historial conserva las condiciones económicas de los presupuestos anteriores.

### Ofertas por producto

En **Oferta económica** elige **Por producto**. Para cada componente puedes escribir el importe final del equipo en **Precio de oferta** y el importe mensual en **Cuota de oferta**. Un campo vacío mantiene la tarifa habitual y un cero aplica el concepto sin coste. **Quitar oferta** recupera los importes habituales de ese producto y conserva los del otro.

**Instalación** permite editar el coste del servicio. Se cobra una vez y se suma al equipo después de aplicar las ofertas. Si el servicio está incluido, escribe cero. Deja el importe en blanco para omitir la línea. El total base ya incluye la instalación.

El PDF con desglose tacha el importe habitual cuando el nuevo es inferior. **Solo totales** muestra el resultado con los extras y **Sin precios** oculta los importes automáticos.

## Uso

1. Selecciona **Vivienda** o **Negocio** y rellena los datos del cliente.
2. En **Extras y packs**, añade productos con el desplegable o abre **Tabla de precios**. Hay 17 extras y 17 packs.
3. Selecciona las cantidades y la tarifa de cada producto. **Sin precio** incluye ese producto sin sumar equipo ni cuota. Los guiones indican que la tarifa no está disponible.
4. En **Condiciones de negocio**, elige los packs exclusivos y la cuota del pulsador SOS. Verifica los importes base, el IVA y los datos del asesor antes de enviar el presupuesto.
5. Elige si quieres ver el desglose, solo los totales o ningún precio en el PDF. La tabla completa es un anexo opcional. Al ocultar los precios también se ocultan los importes automáticos del anexo.
6. Revisa la vista previa y pulsa **Descargar PDF**. Los importes escritos manualmente en las observaciones siguen siendo visibles.

## Datos

El historial y los borradores se conservan en el navegador del dispositivo. El PDF se genera localmente. Los borradores, el perfil y el historial de este navegador se guardan en localStorage sin cifrar. Comparte con cada cliente su PDF y evita subir documentos o datos de clientes al repositorio.

## Publicación

La aplicación es estática y no requiere compilación. Para usar GitHub Pages, selecciona la rama `main` y la carpeta raíz `/ (root)` como origen de publicación. Para las pruebas locales utiliza un servidor en localhost, con la carpeta `assets` junto a `index.html`.

Al cambiar recursos, actualiza la lista y la revisión de caché en `sw.js`. Utiliza HTTPS en producción. Si publicas en otra ruta, ajusta el campo `id` en `manifest.webmanifest`.

## Archivos

- `acceso.js` gestiona el acceso y el bloqueo manual.
- `contenido.js` contiene el catálogo, las tarifas y los datos de ejemplo cifrados.
- `tarifas.js` contiene las reglas de cálculo.
- `manifest.webmanifest`, `instalar.js` y `sw.js` permiten instalar la web y trabajar sin conexión.
- `model.js` contiene las plantillas y el equipo base.
- `app.js` gestiona los formularios y el historial.
- `document.js` crea la vista previa y el PDF.
- `assets/` incluye los recursos gráficos, fuentes y avisos de licencia de terceros.
