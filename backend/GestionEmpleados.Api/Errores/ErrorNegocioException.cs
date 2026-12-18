namespace GestionEmpleados.Api.Errores;

/// <summary>
/// Error esperado de la aplicacion (dato duplicado, dato invalido, registro
/// inexistente). El ManejadorErrores lo convierte en una respuesta ProblemDetails.
/// </summary>
public sealed class ErrorNegocioException(int estado, string titulo, string mensaje, string? campo = null)
    : Exception(mensaje)
{
    public int Estado { get; } = estado;
    public string Titulo { get; } = titulo;

    /// <summary>Campo del formulario al que pertenece el error (opcional).</summary>
    public string? Campo { get; } = campo;

    public static ErrorNegocioException NoEncontrado(string mensaje) =>
        new(StatusCodes.Status404NotFound, "Registro no encontrado", mensaje);

    public static ErrorNegocioException Duplicado(string campo, string mensaje) =>
        new(StatusCodes.Status409Conflict, "Registro duplicado", mensaje, campo);

    public static ErrorNegocioException Invalido(string campo, string mensaje) =>
        new(StatusCodes.Status400BadRequest, "Datos inválidos", mensaje, campo);
}
