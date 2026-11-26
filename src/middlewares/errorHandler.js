// middlewares/errorHandler.js
const errorHandler = (err, req, res, next) => {

  // Si es un error personalizado
  if (err.statusCode) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  // Si es un error de validación u otro tipo
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  // Si no es un error conocido
  res.status(500).json({
    success: false,
    message: 'Ha ocurrido un error.',
    error: err.message,
  });
};

export default errorHandler;