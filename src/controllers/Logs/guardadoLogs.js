const fs = require('fs');
const path = require('path');
const logFilePath = path.join(__dirname, 'log.txt'); // Ruta al archivo de registro
let lastLoggedDate = ''; // Variable para almacenar la última fecha registrada

// Función para redirigir la salida a un archivo con fecha
function logToTxtFile(data) {
  const currentDate = new Date().toLocaleDateString(); // Obtiene la fecha actual en formato legible
  if (currentDate !== lastLoggedDate) {
    // Si la fecha es diferente, agrega la nueva fecha al archivo
    fs.appendFileSync(logFilePath, `\n${currentDate}\n`);
    lastLoggedDate = currentDate; // Actualiza la última fecha registrada
  }
  fs.appendFileSync(logFilePath, data + '\n'); // Agrega la salida al archivo de registro
}

module.exports = { logToTxtFile };
