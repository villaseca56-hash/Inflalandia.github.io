# Guía de Instalación del Sistema de Reservas en Google Calendar

Esta guía te guiará paso a paso para configurar tu Google Apps Script, conectar tu sitio web "Inflalandia Party" a tu Google Calendar personal (sincronizado con tu celular Android) y habilitar la generación de cotizaciones automáticas dirigidas a tu WhatsApp.

---

## 1. Configuración de Google Calendar
Por defecto, el script de Apps Script utilizará tu calendario principal ("primary") de la cuenta con la que inicies sesión. Si deseas utilizar un calendario separado para separar tus actividades personales de los arriendos:
1. Entra a [Google Calendar](https://calendar.google.com/).
2. A la izquierda, junto a "Otros calendarios", haz clic en el botón **+** y selecciona **Crear un calendario**.
3. Nómbralo (ej. *Reservas Inflalandia Party*) y haz clic en **Crear calendario**.
4. En la configuración de este nuevo calendario, busca el apartado **Integrar el calendario** y copia la **ID del calendario** (suele tener el formato `xxxx@group.calendar.google.com`).
5. Abre el archivo `google_apps_script.js` en tu editor de código y reemplaza `'primary'` en la línea `var CALENDAR_ID = 'primary';` por tu ID de calendario copiado:
   ```javascript
   var CALENDAR_ID = 'tu_id_de_calendario_aqui@group.calendar.google.com';
   ```

---

## 2. Configuración en Google Apps Script
1. Ingresa a [Google Apps Script](https://script.google.com/).
2. Haz clic en el botón **Nuevo proyecto** (arriba a la izquierda).
3. Nombra tu proyecto haciendo clic sobre "Proyecto sin título" (ej. *API Reservas Inflalandia Party*).
4. Borra todo el código que aparece por defecto en el editor.
5. Abre tu archivo local `google_apps_script.js`, copia todo su contenido y pégalo en el editor de Apps Script.
6. Guarda el proyecto haciendo clic en el icono de **Guardar** (el disquete).

---

## 3. Despliegue de la Aplicación Web (Webhook Endpoint)
Para que el sitio web de Inflalandia Party pueda comunicarse con tu script, debes publicarlo como una Aplicación Web:
1. Arriba a la derecha del editor de Apps Script, haz clic en el botón azul **Implementar** (Deploy) y selecciona **Nueva implementación**.
2. Haz clic en el icono de engranaje (junto a "Seleccionar tipo") y elige **Aplicación web**.
3. Configura los siguientes campos:
   - **Descripción**: *API v2*
   - **Ejecutar como (Execute as)**: **Yo** (tu cuenta de correo de Google). Esto le dará permisos al script para editar tu calendario.
   - **Quién tiene acceso (Who has access)**: **Cualquiera** (Anyone). *Es necesario configurar esta opción como "Cualquiera" para que los clientes que visiten la web puedan enviar y verificar reservas sin tener que iniciar sesión en Google.*
4. Haz clic en el botón **Implementar** (Deploy).
5. Si es la primera vez que lo haces, Google te pedirá que des **Autorización de acceso**. Haz clic en **Autorizar acceso**, selecciona tu cuenta de Google y luego, si te aparece un aviso de seguridad, haz clic en "Configuración avanzada" y selecciona **Ir a API Reservas Inflalandia Party (no seguro)**.
6. Permite los permisos solicitados.
7. Una vez completado el despliegue, verás una ventana que contiene la **URL de la aplicación web** (la cual termina en `/exec`). **Copia esa URL**.

---

## 4. Vincular la URL con tu sitio web (`index.js`)
1. Abre el archivo `index.js` en tu carpeta del proyecto.
2. Busca la línea número **8** (al inicio del archivo, dentro de la configuración del estado):
   ```javascript
   const APPS_SCRIPT_URL = ""; 
   ```
3. Pega la URL de tu Aplicación Web que copiaste en el paso anterior entre las comillas dobles:
   ```javascript
   const APPS_SCRIPT_URL = "https://script.google.com/macros/s/EL_ID_DE_TU_SCRIPT/exec";
   ```
4. Guarda el archivo `index.js`.
5. ¡Listo! Tu sitio web ya está sincronizado con tu Google Calendar en tiempo real.

---

## 5. Funcionamiento del Sistema de Reservas y Sincronización Android

### A. Flujo del Cliente desde la Web:
1. El cliente entra a la web y selecciona una fecha en el **Calendario**.
2. Al seleccionar la fecha:
   - El sistema realiza una llamada al backend (Apps Script) para obtener las reservas del día.
   - El listado de **Productos** se actualiza de inmediato. Si algún juego ya no está disponible (debido a reservas confirmadas o pendientes que consumen su stock), se muestra con la etiqueta **❌ No Disponible** y su casilla de selección se deshabilita automáticamente.
3. El cliente ingresa su **Nombre**, **Teléfono**, **Correo** (opcional) y **Dirección**.
4. Debajo de la dirección, el cliente verá un aviso elegante y claro: **⚠️ IMPORTANTE: No se realizan instalaciones de juegos inflables en plazas, parques ni espacios públicos.**
5. El cliente marca uno o más productos. El **Resumen de Cotización** se genera automáticamente en tiempo real:
   - Si selecciona juegos de la categoría *Electrónicos*, el sistema aplica de forma automática la escala de precios del **Pack Electrónicos** (1 juego = $30.000, 2 juegos = $55.000, ..., hasta 8 juegos).
   - Muestra el mensaje: *"Traslado se cotiza por separado."*
6. Al presionar **Enviar Cotización**:
   - Se realiza una petición a Google Apps Script, validando nuevamente el stock por componentes en el servidor para evitar reservas duplicadas en esa fecha.
   - Se crea un evento de todo el día en tu Google Calendar en estado `[PENDIENTE]`.
   - Se abre automáticamente WhatsApp Web o la aplicación móvil de WhatsApp pre-configurada para enviar el siguiente mensaje al número oficial **+56963743358**:
     ```text
     Hola Inflalandia Party.
     Solicito cotización para la siguiente reserva.
     
     Nombre: {nombre}
     Teléfono: {telefono}
     Correo: {correo}
     Dirección: {direccion}
     Fecha: {fecha}
     
     Productos seleccionados:
     - {producto 1}
     - {producto 2}
     
     Total estimado:
     {total}
     
     Quedo atento a la confirmación.
     ```
   - En la página web del cliente se despliega un modal animado de confirmación con confeti.

### B. Gestión del Propietario desde su celular Android:
Dado que tienes sincronizada tu cuenta de Google en tu celular Android, todas las solicitudes aparecerán automáticamente en tu aplicación de **Google Calendar**:
* **Límite de Stock:** El sistema permite hasta **2 arriendos simultáneos del Tobogán Kid** para una misma fecha. Para todos los demás productos, el stock máximo es de **1 unidad** por fecha.
* **Confirmar una Reserva (R):** Edita el título del evento en tu celular y **elimina el prefijo `[PENDIENTE]`** (ej. cámbialo de `[PENDIENTE] Reserva: Castillo - Juan` a `Reserva: Castillo - Juan`). Al hacer esto, la fecha se marcará automáticamente como **Reservado (Rojo)** para ese producto específico en la web.
* **Reserva Pendiente (P):** Si dejas el evento en tu Google Calendar con el prefijo `[PENDIENTE]`, se mantendrá visible en la web para ese producto como **Pre-reserva/Pendiente (Amarillo)**.
* **Rechazar/Cancelar:** Si rechazas el arriendo, simplemente **elimina el evento** de tu Google Calendar o agrégale la palabra **`CANCELADO`** al título. En segundos, el producto volverá a mostrarse como **Disponible (Verde)** en el sitio web para esa fecha.
