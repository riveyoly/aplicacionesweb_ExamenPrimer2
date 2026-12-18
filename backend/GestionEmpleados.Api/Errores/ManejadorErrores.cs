using System.Net.Sockets;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace GestionEmpleados.Api.Errores;

/// <summary>
/// Convierte las excepciones en respuestas ProblemDetails (RFC 9457):
///   ErrorNegocioException      -> 400 / 404 / 409 segun el caso
///   errores de PostgreSQL      -> 400 / 404 / 409 (ver TraducirPostgres)
///   PostgreSQL no disponible   -> 503
///   cualquier otro error       -> 500 (sin detalles internos)
/// </summary>
public sealed class ManejadorErrores(IProblemDetailsService problemas, ILogger<ManejadorErrores> logger)
    : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext contexto, Exception excepcion, CancellationToken ct)
    {
        var negocio = excepcion switch
        {
            ErrorNegocioException e => e,
            PostgresException e => TraducirPostgres(e),
            _ => null
        };

        ProblemDetails problema;
        if (negocio is not null)
        {
            problema = Crear(negocio);
        }
        else if (excepcion is NpgsqlException or SocketException or TimeoutException)
        {
            logger.LogError(excepcion, "Error de PostgreSQL");
            problema = new ProblemDetails
            {
                Status = StatusCodes.Status503ServiceUnavailable,
                Title = "Base de datos no disponible",
                Detail = "No se pudo completar la operación en PostgreSQL. Verifique que el servicio esté iniciado, que se ejecutaron los scripts y los datos del archivo .env."
            };
        }
        else
        {
            logger.LogError(excepcion, "Error no controlado");
            problema = new ProblemDetails
            {
                Status = StatusCodes.Status500InternalServerError,
                Title = "Error interno",
                Detail = "Ocurrió un error inesperado. Intente de nuevo."
            };
        }

        contexto.Response.StatusCode = problema.Status!.Value;
        return await problemas.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = contexto,
            ProblemDetails = problema,
            Exception = excepcion
        });
    }

    private static ProblemDetails Crear(ErrorNegocioException e)
    {
        if (e.Campo is null)
        {
            return new ProblemDetails { Status = e.Estado, Title = e.Titulo, Detail = e.Message };
        }

        // Con campo: formato ValidationProblemDetails para marcarlo en el formulario
        return new ValidationProblemDetails(new Dictionary<string, string[]> { [e.Campo] = [e.Message] })
        {
            Status = e.Estado,
            Title = e.Titulo,
            Detail = e.Message
        };
    }

    /// <summary>Traduce los errores de restricciones de la base a mensajes claros.</summary>
    private static ErrorNegocioException? TraducirPostgres(PostgresException e) => (e.SqlState, e.ConstraintName) switch
    {
        // RAISE EXCEPTION ... ERRCODE = 'P0002' en los procedimientos almacenados
        (PostgresErrorCodes.NoDataFound, _) => ErrorNegocioException.NoEncontrado(e.MessageText),

        (PostgresErrorCodes.UniqueViolation, "uq_departamentos_nombre") =>
            ErrorNegocioException.Duplicado("nombre", "Ya existe un departamento con ese nombre."),
        (PostgresErrorCodes.UniqueViolation, "uq_departamentos_extension") =>
            ErrorNegocioException.Duplicado("extension", "Esa extensión ya pertenece a otro departamento."),
        (PostgresErrorCodes.UniqueViolation, "uq_empleados_email") =>
            ErrorNegocioException.Duplicado("email", "Ya existe un empleado con ese email."),
        (PostgresErrorCodes.UniqueViolation, "uq_asignaciones_empleado_departamento") =>
            ErrorNegocioException.Duplicado("departamentoId", "El empleado ya está asignado a ese departamento."),

        (PostgresErrorCodes.ForeignKeyViolation, "fk_asignaciones_empleado") =>
            ErrorNegocioException.Invalido("empleadoId", "El empleado seleccionado no existe."),
        (PostgresErrorCodes.ForeignKeyViolation, "fk_asignaciones_departamento") =>
            ErrorNegocioException.Invalido("departamentoId", "El departamento seleccionado no existe."),

        (PostgresErrorCodes.CheckViolation, "ck_departamentos_nombre") =>
            ErrorNegocioException.Invalido("nombre", "El nombre debe tener al menos 2 caracteres."),
        (PostgresErrorCodes.CheckViolation, "ck_departamentos_extension") =>
            ErrorNegocioException.Invalido("extension", "La extensión debe tener de 2 a 6 dígitos."),
        (PostgresErrorCodes.CheckViolation, "ck_empleados_email") =>
            ErrorNegocioException.Invalido("email", "El email no tiene un formato válido."),
        (PostgresErrorCodes.CheckViolation, "ck_empleados_telefono") =>
            ErrorNegocioException.Invalido("telefono", "El teléfono no tiene un formato válido."),

        _ => null
    };
}
