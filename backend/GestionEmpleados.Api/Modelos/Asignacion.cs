using System.ComponentModel.DataAnnotations;

namespace GestionEmpleados.Api.Modelos;

/// <summary>Asignacion de un empleado a un departamento.</summary>
public sealed record Asignacion(
    int AsignacionId,
    int EmpleadoId,
    string Empleado,
    string Email,
    int DepartamentoId,
    string Departamento,
    string Cargo,
    DateOnly FechaAsignacion);

/// <summary>Datos que se reciben para asignar un empleado a un departamento.</summary>
public sealed class AsignacionDatos
{
    [Required(ErrorMessage = "Seleccione un empleado.")]
    [Range(1, int.MaxValue, ErrorMessage = "Seleccione un empleado.")]
    public int? EmpleadoId { get; init; }

    [Required(ErrorMessage = "Seleccione un departamento.")]
    [Range(1, int.MaxValue, ErrorMessage = "Seleccione un departamento.")]
    public int? DepartamentoId { get; init; }

    [Required(ErrorMessage = "El cargo es obligatorio.")]
    [StringLength(100, MinimumLength = 2, ErrorMessage = "El cargo debe tener entre 2 y 100 caracteres.")]
    public string Cargo { get; init; } = "";

    /// <summary>Opcional: si no se envia, se usa la fecha de hoy.</summary>
    public DateOnly? FechaAsignacion { get; init; }
}

/// <summary>Totales que se muestran en la pagina de inicio.</summary>
public sealed record ResumenGeneral(
    long TotalDepartamentos,
    long TotalEmpleados,
    long TotalAsignaciones,
    long EmpleadosSinDepartamento);
