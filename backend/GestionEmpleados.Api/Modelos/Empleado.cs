using System.ComponentModel.DataAnnotations;

namespace GestionEmpleados.Api.Modelos;

/// <summary>Empleado con los nombres de los departamentos a los que esta asignado.</summary>
public sealed record Empleado(
    int EmpleadoId,
    string Nombre,
    string Apellido,
    string Email,
    string Telefono,
    IReadOnlyList<string> Departamentos);

/// <summary>Datos que se reciben para crear o actualizar un empleado.</summary>
public sealed class EmpleadoDatos
{
    [Required(ErrorMessage = "El nombre es obligatorio.")]
    [StringLength(80, MinimumLength = 2, ErrorMessage = "El nombre debe tener entre 2 y 80 caracteres.")]
    [RegularExpression(@"^[\p{L} .'-]+$", ErrorMessage = "El nombre solo admite letras y espacios.")]
    public string Nombre { get; init; } = "";

    [Required(ErrorMessage = "El apellido es obligatorio.")]
    [StringLength(80, MinimumLength = 2, ErrorMessage = "El apellido debe tener entre 2 y 80 caracteres.")]
    [RegularExpression(@"^[\p{L} .'-]+$", ErrorMessage = "El apellido solo admite letras y espacios.")]
    public string Apellido { get; init; } = "";

    [Required(ErrorMessage = "El email es obligatorio.")]
    [StringLength(150, ErrorMessage = "El email admite hasta 150 caracteres.")]
    [RegularExpression(@"^\s*[^@\s]+@[^@\s]+\.[^@\s]+\s*$", ErrorMessage = "El email no tiene un formato válido.")]
    public string Email { get; init; } = "";

    [Required(ErrorMessage = "El teléfono es obligatorio.")]
    [RegularExpression(@"^\s*\+?[0-9][0-9 -]{5,17}[0-9]\s*$",
        ErrorMessage = "El teléfono debe tener entre 7 y 19 dígitos (se permiten espacios, guiones y + al inicio).")]
    public string Telefono { get; init; } = "";

    /// <summary>Copia sin espacios sobrantes y con el email en minusculas.</summary>
    public EmpleadoDatos Normalizado() => new()
    {
        Nombre = Nombre.Trim(),
        Apellido = Apellido.Trim(),
        Email = Email.Trim().ToLowerInvariant(),
        Telefono = Telefono.Trim()
    };
}
