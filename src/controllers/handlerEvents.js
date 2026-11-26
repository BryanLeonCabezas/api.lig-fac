import path from "node:path";

const getWaitingURL = (req, res) => {
    res.sendFile(path.resolve("public/views/loading_certificado.html"));
}

const pageInDeveloper = (req, res) => {
    res.sendFile(path.resolve("public/views/nextPage.html"));
}

module.exports = {getWaitingURL, pageInDeveloper}