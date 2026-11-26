import fs from "node:fs";
import errorHandler from "./middlewares/errorHandler";
const express = require('express')
const cors = require('cors')
const app = express()
const https = require("https");
const http = require("http");
const bodyParser = require('body-parser');
const path = require('node:path');

/**
 * Codigo que inicializa el servidor y concede todos los permisos, ssl, cors y conexiones 
 * NO TOCAR
 */

/* const { swaggerDocs } = require('../src/swagger') */

const options = {
    key: fs.readFileSync(
      "C:\\ssl\\private.key"
    ),
    cert: fs.readFileSync(
      "C:\\ssl\\certificate.crt"
    ),
    ca: fs.readFileSync(
      "c:\\ssl\\ca_bundle.crt"
    ),
  };
console.log(options)
app.use(express.static("public"));
app.use("/css", express.static("public/css"));
app.use("/views", express.static("public/views"));
app.use(cors());
app.use(express.json());
app.use(bodyParser.text({ type: 'application/xml' }));

// 52530 para pruebas [desarrollo]  80
const port = 443; //443 para HTTPS [produccion]  o 8443 

let server = https.createServer(options, app); // https
var io = require("socket.io")(server, {
  cors: {
    origin: ["https://torneomunicipaldefutbolinfantojuvenil.ec","https://ligaprocorp.ec", "https://notaria27gye.oracleapexservices.com"], /* "http://150.136.72.42", ["https://portal.uees.edu.ec", "https://erp.uees.edu.ec"] */
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Access-Control-Allow-Credentials"],
    credentials: true,
  },
});

io.on("connection", (client) => {
    client.emit("enviarMensaje", "usuario conectado.");
  });

//app.use('/api/1.0', require('./routes'))
app.use('/api', require('./routes'))

app.use(errorHandler)

app.get('/', (req, res) => {
  res.status(404)
  res.sendFile(path.resolve('public/views/page_not_found.html'))
})

/* app.use('/api', require('./routes/handlerEvents')) */

server.listen(port, () => {
/* server.listen(() => { */
  const address = server.address();
  const port = address.port;
  const host = address.address;

    /* console.log(address); */
    /* console.log(`Servidor corriendo en el puerto --> ${port}`); */
    console.log(`Servidor inicializado en la ruta principal: https://ligaprokids.ec:${port}/api/workRouters/`);
    /* swaggerDocs(app,port) */
  });
  