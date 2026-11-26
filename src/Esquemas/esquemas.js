function obtenerExtension(contentType) {
  const mapeoExtensiones = {
    "application/pdf": "pdf",
    "application/xml": "xml",
    "image/jpg": "jpg",
    "image/jpeg": "jpeg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "application/msword": "doc",
    "application/octet-stream": "bin",
    "image/bmp": "bmp",
    "image/tiff": "tiff",
    "image/heic": "heic",
    "image/DNG": "dng",
    "application/x-rar-compressed": "rar",
    "application/zip": "zip",
    "text/x-c": "c",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
    "text/html": "html",
    "application/xhtml+xml": "xhtml",
    "application/vnd.ms-xpsdocument": "xps",
    "video/mp4": "mp4",
    "application/x-iwork-pages-sffpages": "pages",
  };
  
    return mapeoExtensiones[contentType] || ".txt";
  }

  module.exports = {
    obtenerExtension,
  };