using System.ComponentModel.DataAnnotations;

namespace GestionEmpleados.Api.Modelos;

/// <summary>Departamento tal como lo devuelve la API.</summary>
public sealed record Departamento(
    int DepartamentoId,
    string Nombre,
    string Ubicacion,
    string JefeDepartamento,
    string Extension,
    long TotalEmpleados);

/// <summary>Datos que se reciben para crear o actualizar un departamento.</summary>
public sealed class DepartamentoDatos
{
    [Required(ErrorMessage = "El nombre es obligatorio.")]
    [StringLength(100, MinimumLength = 2, ErrorMessage = "El nombre debe tener entre 2 y 100 caracteres.")]
    public string Nombre { get; init; } = "";

    [Required(ErrorMessage = "La ubicación es obligatoria.")]
    [StringLength(150, MinimumLength = 3, ErrorMessage = "La ubicación debe tener entre 3 y 150 caracteres.")]
    public string Ubicacion { get; init; } = "";

    [Required(ErrorMessage = "El jefe de departamento es obligatorio.")]
    [StringLength(150, MinimumLength = 3, ErrorMessage = "El jefe de departamento debe tener entre 3 y 150 caracteres.")]
    [RegularExpression(@"^[\p{L} .'-]+$", ErrorMessage = "El jefe de departamento solo admite letras y espacios.")]
    public string JefeDepartamento { get; init; } = "";

    [Required(ErrorMessage = "La extensión es obligatoria.")]
    [RegularExpression(@"^\s*[0-9]{2,6}\s*$", ErrorMessage = "La extensión debe tener de 2 a 6 dígitos.")]
    public string Extension { get; init; } = "";

    /// <summary>Copia sin espacios sobrantes al inicio o al final.</summary>
    public DepartamentoDatos Normalizado() => new()
    {
        Nombre = Nombre.Trim(),
        Ubicacion = Ubicacion.Trim(),
        JefeDepartamento = JefeDepartamento.Trim(),
        Extension = Extension.Trim()
    };
}
