using GestionEmpleados.Api.Modelos;
using GestionEmpleados.Api.Servicios;
using Microsoft.AspNetCore.Mvc;

namespace GestionEmpleados.Api.Controllers;

[ApiController]
[Route("api/empleados")]
[Produces("application/json")]
public sealed class EmpleadosController(IEmpleadoServicio servicio) : ControllerBase
{
    /// <summary>Lista los empleados. ?buscar= filtra por nombre, apellido o email.</summary>
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<Empleado>>> Listar([FromQuery] string? buscar, CancellationToken ct) =>
        Ok(await servicio.ListarAsync(buscar, ct));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<Empleado>> Obtener(int id, CancellationToken ct) =>
        Ok(await servicio.ObtenerAsync(id, ct));

    [HttpPost]
    public async Task<ActionResult<Empleado>> Crear(EmpleadoDatos datos, CancellationToken ct)
    {
        var empleado = await servicio.CrearAsync(datos, ct);
        return CreatedAtAction(nameof(Obtener), new { id = empleado.EmpleadoId }, empleado);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<Empleado>> Actualizar(int id, EmpleadoDatos datos, CancellationToken ct) =>
        Ok(await servicio.ActualizarAsync(id, datos, ct));

    /// <summary>Elimina el empleado y sus asignaciones.</summary>
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Eliminar(int id, CancellationToken ct)
    {
        await servicio.EliminarAsync(id, ct);
        return NoContent();
    }
}
