# Presupuestos de alarmas

Generador de presupuestos de seguridad para viviendas y negocios. Permite preparar una propuesta desde un móvil o un ordenador y descargarla en PDF con un diseño moderno o clásico.

## Uso

1. Selecciona **Vivienda** o **Negocio** y rellena los datos del cliente.
2. En **Extras y packs**, añade productos con el desplegable o abre **Tabla de precios**. Hay 17 extras y 17 packs.
3. Selecciona las cantidades y la tarifa de cada producto. **Sin precio** incluye ese producto sin sumar equipo ni cuota. Los guiones indican que la tarifa no está disponible.
4. En **Condiciones de negocio**, elige los packs exclusivos y la cuota del pulsador SOS. Verifica los importes base, el IVA y los datos del asesor antes de enviar el presupuesto.
5. Elige si quieres ver el desglose, solo los totales o ningún precio en el PDF. La tabla completa es un anexo opcional. Al ocultar los precios también se ocultan los importes automáticos del anexo.
6. Revisa la vista previa y pulsa **Descargar PDF**. Los importes escritos manualmente en las observaciones siguen siendo visibles.

## Datos

El historial y los borradores se conservan en el navegador del dispositivo. El PDF se genera localmente. Las tarifas se incluyen en el código de la web y son accesibles para quienes la visitan. Comparte con cada cliente su PDF y evita subir documentos o datos de clientes al repositorio.

## Publicación

La aplicación es estática y no requiere compilación. Para usar GitHub Pages, selecciona la rama `main` y la carpeta raíz `/ (root)` como origen de publicación. Para abrir la aplicación en local, conserva la carpeta `assets` junto a `index.html`.

## Archivos

- `tarifas.js` contiene las tarifas y las reglas de cálculo.
- `model.js` contiene las plantillas y el equipo base.
- `app.js` gestiona los formularios y el historial.
- `document.js` crea la vista previa y el PDF.
- `assets/` incluye los recursos gráficos, fuentes y avisos de licencia de terceros.
