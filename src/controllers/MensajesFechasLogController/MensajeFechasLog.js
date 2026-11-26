// dateFormatter.js

// Función para obtener y formatear la fecha y hora actual
function getFormattedDate() {
    const currentDate = new Date();
    // Restar una hora para ajustar a tu zona horaria
    //currentDate.setHours(currentDate.getHours() - 1);
  
    // Formatear la fecha y hora
    const formattedDate = `${currentDate.getFullYear()}-${(
      currentDate.getMonth() + 1
    )
      .toString()
      .padStart(2, "0")}-${currentDate
      .getDate()
      .toString()
      .padStart(2, "0")} ${currentDate
      .getHours()
      .toString()
      .padStart(2, "0")}:${currentDate
      .getMinutes()
      .toString()
      .padStart(2, "0")}:${currentDate.getSeconds().toString().padStart(2, "0")}`;
  
    return formattedDate;
  }
  
  function getHoraActual() {
    // Obtén la hora local actual
    var fechaActual = new Date();
  
    // Extrae las partes de la fecha (hora, minutos, segundos)
    var horas = fechaActual.getHours();
    var minutos = fechaActual.getMinutes();
    var segundos = fechaActual.getSeconds();
  
    // Formatea la salida para asegurarte de que siempre tenga dos dígitos
    horas = horas < 10 ? "0" + horas : horas;
    minutos = minutos < 10 ? "0" + minutos : minutos;
    segundos = segundos < 10 ? "0" + segundos : segundos;
  
    // Crea una cadena que representa la hora local
    var horaLocal = horas + ":" + minutos + ":" + segundos;
  
    return horaLocal;
  }
  // Exportar la función
  module.exports = {
    getFormattedDate,
    getHoraActual,
  };
  