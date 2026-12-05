# Christmas Camp POVOA · Inscripciones

## Publicar en Vercel

1. Copia la misma URL de Apps Script que ya usaste en Live Server y pégala en `public/js/config.js`. La carpeta de fotos ahora es `public/carrusel/`. Copia allí tus archivos `camp-1.jpg`, `camp-2.jpg` y `camp-3.jpg` si ya los tenías en tu versión anterior.
2. En el mismo proyecto de Apps Script que ya vinculaste a tu hoja, reemplaza el código del editor con `google/Code.gs`. Guarda y abre **Implementar → Administrar implementaciones → Editar → Nueva versión → Implementar**. Así conservas tu URL `/exec`. Si Google te entrega una URL distinta, actualiza `public/js/config.js`. Mantén **Ejecutar como Yo** y acceso **Cualquier persona**.
3. Sube el contenido de esta carpeta a GitHub. Al importar el repositorio a Vercel, selecciona **Other**. Si los archivos están en la raíz, deja **Root Directory** en `./`. Si reutilizas un proyecto anterior, elimina los ajustes de compilación de Vite y `dist`. El archivo `vercel.json` publica `public`. Para esta versión directa no se usan variables de entorno en Vercel.
4. Abre la URL `https://…vercel.app` y haz un último envío con datos ficticios. Debe verse **¡Nos vemos en el camp!**, aparecer una fila con estado **Enviado** en **Inscripciones** y llegar el correo **Christmas Camp POVOA | Nueva inscripción** con el PDF a **growthmarketinghn@gmail.com**.

La pestaña **Pruebas Live Server** conserva tus registros anteriores. Este paquete está configurado para el dominio `.vercel.app`. Si usas un dominio propio, agrega ese origen exacto en `google/Code.gs` y actualiza la implementación de Apps Script. La confirmación de envío depende de que la cuenta de Google tenga cuota de correo disponible.
