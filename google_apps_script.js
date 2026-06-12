/**
 * INFLALANDIA PARTY - GOOGLE APPS SCRIPT BACKEND (PRODUCCIÓN)
 * 
 * Este script actúa como API (REST Endpoint) para la página web de Inflalandia Party.
 * Permite leer las reservas actuales desde Google Calendar y registrar nuevas reservas
 * de forma automática en estado "[PENDIENTE]".
 * 
 * Sincroniza con el calendario de Google en tiempo real y realiza validación de stock
 * basada en componentes de producto (límite de 2 para Tobogán Kid y 1 para los demás).
 * 
 * Instrucciones de instalación en: INSTRUCCIONES_INSTALACION.md
 */

// CONFIGURACIÓN: Reemplaza con tu ID de calendario si no quieres usar el principal.
// Por defecto 'primary' es el calendario asociado a la cuenta de Google activa.
var CALENDAR_ID = 'primary';

// Lista oficial de productos actualizados de Inflalandia Party
var PRODUCTOS = [
  "Castillo",
  "Tobogán Doble",
  "Tobogán Kid",
  "Tobogán Sol",
  "Arcade Grande",
  "Taca Taca",
  "Disparo Arcade",
  "Avión Arcade",
  "Golpeador Arcade",
  "Dulcera Peluchera",
  "Basquetball Arcade",
  "Carpa 3x6",
  "Mobiliario",
  "Tobogán Sol + Tobogán Kid",
  "Tobogán Sol + Castillo",
  "Castillo + Tobogán Kid",
  "Tobogán Doble + Tobogán Kid",
  "Tobogán Doble + Castillo",
  "Tobogán Sol + Tobogán Doble"
];

// Componentes que consume cada producto (para validación de inventario en combos)
var PRODUCT_COMPONENTS = {
  "Castillo": ["Castillo"],
  "Tobogán Doble": ["Tobogán Doble"],
  "Tobogán Kid": ["Tobogán Kid"],
  "Tobogán Sol": ["Tobogán Sol"],
  "Arcade Grande": ["Arcade Grande"],
  "Taca Taca": ["Taca Taca"],
  "Disparo Arcade": ["Disparo Arcade"],
  "Avión Arcade": ["Avión Arcade"],
  "Golpeador Arcade": ["Golpeador Arcade"],
  "Dulcera Peluchera": ["Dulcera Peluchera"],
  "Basquetball Arcade": ["Basquetball Arcade"],
  "Carpa 3x6": ["Carpa 3x6"],
  "Mobiliario": ["Mobiliario"],
  "Tobogán Sol + Tobogán Kid": ["Tobogán Sol", "Tobogán Kid"],
  "Tobogán Sol + Castillo": ["Tobogán Sol", "Castillo"],
  "Castillo + Tobogán Kid": ["Castillo", "Tobogán Kid"],
  "Tobogán Doble + Tobogán Kid": ["Tobogán Doble", "Tobogán Kid"],
  "Tobogán Doble + Castillo": ["Tobogán Doble", "Castillo"],
  "Tobogán Sol + Tobogán Doble": ["Tobogán Sol", "Tobogán Doble"]
};

// Stock máximo disponible por cada componente base
var BASE_LIMITS = {
  "Castillo": 1,
  "Tobogán Doble": 1,
  "Tobogán Sol": 1,
  "Tobogán Kid": 2, // Tobogán Kid tiene 2 unidades disponibles
  "Arcade Grande": 1,
  "Taca Taca": 1,
  "Disparo Arcade": 1,
  "Avión Arcade": 1,
  "Golpeador Arcade": 1,
  "Dulcera Peluchera": 1,
  "Basquetball Arcade": 1,
  "Carpa 3x6": 1,
  "Mobiliario": 1
};

/**
 * Maneja las peticiones HTTP GET (Consulta de disponibilidad en tiempo real)
 */
function doGet(e) {
  try {
    var calendar = CalendarApp.getCalendarById(CALENDAR_ID);
    if (!calendar) {
      calendar = CalendarApp.getDefaultCalendar();
    }
    
    // Rango de consulta: Desde hace 3 meses hasta 2 años en el futuro
    var ahora = new Date();
    var fechaInicio = new Date(ahora.getFullYear(), ahora.getMonth() - 3, 1);
    var fechaFin = new Date(ahora.getFullYear() + 2, 11, 31);
    
    var eventos = calendar.getEvents(fechaInicio, fechaFin);
    var reservas = [];
    
    // Ordenar productos por longitud descendente para evitar colisiones de coincidencia (substring matching)
    var sortedProducts = PRODUCTOS.slice().sort(function(a, b) {
      return b.length - a.length;
    });

    for (var i = 0; i < eventos.length; i++) {
      var evento = eventos[i];
      var titulo = evento.getTitle() || '';
      var descripcion = evento.getDescription() || '';
      
      var tituloUpper = titulo.toUpperCase();
      var descUpper = descripcion.toUpperCase();
      
      if (tituloUpper.indexOf("CANCELADO") !== -1 || descUpper.indexOf("CANCELADO") !== -1) {
        continue; // Omitir cancelados
      }

      var inicio = evento.getStartTime();
      var fechaStr = Utilities.formatDate(inicio, Session.getScriptTimeZone(), "yyyy-MM-dd");
      
      // Determinar estado de la reserva (P = Pendiente, R = Reservado/Confirmado)
      var estado = "R";
      if (tituloUpper.indexOf("PENDIENTE") !== -1 || descUpper.indexOf("PENDIENTE") !== -1) {
        estado = "P";
      }

      // Buscar qué productos están en este evento sin colisiones
      var tempTitle = titulo;
      var tempDesc = descripcion;
      var matchedProducts = [];

      for (var j = 0; j < sortedProducts.length; j++) {
        var prod = sortedProducts[j];
        if (tempTitle.indexOf(prod) !== -1 || tempDesc.indexOf(prod) !== -1) {
          matchedProducts.push(prod);
          // Remover la coincidencia para evitar falsos positivos
          tempTitle = tempTitle.split(prod).join("");
          tempDesc = tempDesc.split(prod).join("");
        }
      }

      // Agregar registros individuales de reservas
      for (var k = 0; k < matchedProducts.length; k++) {
        reservas.push({
          date: fechaStr,
          product: matchedProducts[k],
          status: estado
        });
      }
    }
    
    // Crear respuesta JSON con cabeceras CORS
    return ContentService.createTextOutput(JSON.stringify({
      success: true,
      data: reservas
    })).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      error: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Maneja las peticiones HTTP POST (Creación de nuevas reservas)
 */
function doPost(e) {
  try {
    var datos;
    if (e.postData && e.postData.contents) {
      datos = JSON.parse(e.postData.contents);
    } else {
      datos = e.parameter;
    }
    
    // Extraer campos obligatorios y opcionales
    var nombre = datos.name || 'Cliente sin nombre';
    var telefono = datos.phone || 'Sin teléfono';
    var correo = datos.email || 'No especificado';
    var direccion = datos.address || 'Sin dirección';
    var fechaStr = datos.date; // Esperado DD/MM/YYYY o YYYY-MM-DD
    var total = datos.total || 'No calculado';
    
    var productosReservar = [];
    if (Array.isArray(datos.products)) {
      productosReservar = datos.products;
    } else if (datos.product) {
      productosReservar = [datos.product];
    } else {
      throw new Error("Debe seleccionar al menos un producto.");
    }
    
    if (!fechaStr) {
      throw new Error("La fecha de reserva es requerida.");
    }
    
    // Parsear fecha
    var partes;
    var fechaReserva;
    if (fechaStr.indexOf('-') !== -1) {
      partes = fechaStr.split('-');
      fechaReserva = new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]));
    } else if (fechaStr.indexOf('/') !== -1) {
      partes = fechaStr.split('/');
      fechaReserva = new Date(Number(partes[2]), Number(partes[1]) - 1, Number(partes[0]));
    } else {
      fechaReserva = new Date(fechaStr);
    }
    
    var calendar = CalendarApp.getCalendarById(CALENDAR_ID);
    if (!calendar) {
      calendar = CalendarApp.getDefaultCalendar();
    }
    
    // Obtener todos los eventos para este día específico
    var fechaInicioDia = new Date(fechaReserva.getFullYear(), fechaReserva.getMonth(), fechaReserva.getDate(), 0, 0, 0);
    var fechaFinDia = new Date(fechaReserva.getFullYear(), fechaReserva.getMonth(), fechaReserva.getDate(), 23, 59, 59);
    var eventosExistentes = calendar.getEvents(fechaInicioDia, fechaFinDia);
    
    // Calcular uso de componentes base actuales para este día en el calendario
    var baseUsage = {
      "Castillo": 0,
      "Tobogán Doble": 0,
      "Tobogán Kid": 0,
      "Tobogán Sol": 0,
      "Arcade Grande": 0,
      "Taca Taca": 0,
      "Disparo Arcade": 0,
      "Avión Arcade": 0,
      "Golpeador Arcade": 0,
      "Dulcera Peluchera": 0,
      "Basquetball Arcade": 0,
      "Carpa 3x6": 0,
      "Mobiliario": 0
    };

    var sortedProducts = PRODUCTOS.slice().sort(function(a, b) {
      return b.length - a.length;
    });

    for (var i = 0; i < eventosExistentes.length; i++) {
      var ev = eventosExistentes[i];
      var tit = ev.getTitle() || '';
      var des = ev.getDescription() || '';
      
      if (tit.toUpperCase().indexOf("CANCELADO") !== -1 || des.toUpperCase().indexOf("CANCELADO") !== -1) {
        continue; // Omitir cancelados
      }
      
      var tempTitle = tit;
      var tempDesc = des;
      var matched = [];

      for (var j = 0; j < sortedProducts.length; j++) {
        var prod = sortedProducts[j];
        if (tempTitle.indexOf(prod) !== -1 || tempDesc.indexOf(prod) !== -1) {
          matched.push(prod);
          tempTitle = tempTitle.split(prod).join("");
          tempDesc = tempDesc.split(prod).join("");
        }
      }

      // Sumar componentes al uso
      for (var m = 0; m < matched.length; m++) {
        var p = matched[m];
        var comps = PRODUCT_COMPONENTS[p] || [p];
        for (var cIdx = 0; cIdx < comps.length; cIdx++) {
          var c = comps[cIdx];
          if (baseUsage[c] !== undefined) {
            baseUsage[c]++;
          }
        }
      }
    }
    
    // Validar disponibilidad de stock para cada producto solicitado en la nueva reserva
    for (var k = 0; k < productosReservar.length; k++) {
      var prod = productosReservar[k];
      var comps = PRODUCT_COMPONENTS[prod] || [prod];
      
      for (var cIdx = 0; cIdx < comps.length; cIdx++) {
        var c = comps[cIdx];
        var limit = BASE_LIMITS[c] !== undefined ? BASE_LIMITS[c] : 1;
        var currentUsage = baseUsage[c] || 0;
        
        // Comprobar si al sumar este producto sobrepasamos el stock
        if (currentUsage + 1 > limit) {
          throw new Error("El producto o componente '" + c + "' ya no tiene disponibilidad para la fecha " + fechaStr + ".");
        }
      }
    }
    
    // Crear el título del evento
    var prodTitleList = productosReservar.join(", ");
    var tituloEvento = "[PENDIENTE] Reserva: " + (prodTitleList.length > 50 ? prodTitleList.substring(0, 47) + "..." : prodTitleList) + " - " + nombre;
    
    // Crear descripción del evento
    var descripcionEvento = 
      "=== DATOS DE RESERVA INFLALANDIA PARTY ===\n\n" +
      "Cliente: " + nombre + "\n" +
      "Teléfono: " + telefono + "\n" +
      "Correo: " + correo + "\n" +
      "Dirección: " + direccion + "\n" +
      "Fecha: " + fechaStr + "\n\n" +
      "Productos Reservados:\n";
      
    for (var m = 0; m < productosReservar.length; m++) {
      descripcionEvento += "- " + productosReservar[m] + "\n";
    }
    
    descripcionEvento += 
      "\nTotal Cotizado: $" + total + "\n" +
      "\n===========================================\n" +
      "Instrucciones: Si apruebas esta reserva, edita este evento y quita el prefijo '[PENDIENTE]' del título para confirmarla como RESERVADO (R). Si la rechazas, agrega 'CANCELADO' al título o elimina el evento.";
      
    var eventoCreado = calendar.createAllDayEvent(tituloEvento, fechaReserva, {
      description: descripcionEvento
    });
    
    return ContentService.createTextOutput(JSON.stringify({
      success: true,
      eventId: eventoCreado.getId()
    })).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      error: error.message || error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}
