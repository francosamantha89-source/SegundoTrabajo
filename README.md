# Reto Técnico: CRUD de Productos con DOM Dinámico

Aplicación web construida con HTML5, CSS3 y JavaScript vanilla para gestionar productos de forma visual.

## Funcionalidades implementadas

- Crear productos desde un formulario con:
  - URL de imagen
  - Título
  - Descripción
  - Valor numérico
  - Cupón de descuento
- Aplicar descuento automático del **50%** cuando el cupón es `DESC50`.
- Renderizar tarjetas dinámicamente en pantalla con precio final.
- Editar productos existentes.
- Eliminar productos con confirmación.
- Confirmaciones y notificaciones visuales mediante pop-ups (modal + toast).
- Diseño limpio en tonos pastel, responsivo y fácil de usar.
- Disposición de tarjetas con **CSS Grid** y distribución de formulario/acciones con **Flexbox**.

## Estructura del proyecto

index.html
styles.css
app.js
README.md


## Ejecutar en local

Abrir el archivo index.html

## Flujo de uso

1. Completa el formulario y presiona **Guardar producto**.
2. Confirma la acción en el modal.
3. Verás la tarjeta en la lista con su precio final.
4. Usa **Editar** para modificar una tarjeta existente.
5. Usa **Eliminar** para borrar una tarjeta con confirmación previa.

## Checklist de pruebas manuales

- Crear producto sin cupón y validar precio final normal.
- Crear producto con `DESC50` y validar descuento del 50%.
- Ingresar URL inválida y validar mensaje visual de error.
- Ingresar valor no válido (vacío, 0, texto) y validar bloqueo.
- Editar un producto y confirmar actualización de la tarjeta.
- Eliminar un producto y confirmar que desaparece del DOM.
- Validar diseño en escritorio y móvil.



