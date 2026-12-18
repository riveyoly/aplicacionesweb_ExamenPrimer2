using GestionEmpleados.Api.Modelos;
using GestionEmpleados.Api.Servicios;
using Microsoft.AspNetCore.Mvc;

namespace GestionEmpleados.Api.Controllers;

[ApiController]
[Route("api/departamentos")]
[Produces("application/json")]
public sealed class DepartamentosController(IDepartamentoServicio servicio) : ControllerBase
{
    /// <summary>Lista los departamentos. ?buscar= filtra por nombre, ubicacion o jefe.</summary>
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<Departamento>>> Listar([FromQuery] string? buscar, CancellationToken ct) =>
        Ok(await servicio.ListarAsync(buscar, ct));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<Departamento>> Obtener(int id, CancellationToken ct) =>
        Ok(await servicio.ObtenerAsync(id, ct));

    [HttpPost]
    public async Task<ActionResult<Departamento>> Crear(DepartamentoDatos datos, CancellationToken ct)
    {
        var departamento = await servicio.CrearAsync(datos, ct);
        return CreatedAtAction(nameof(Obtener), new { id = departamento.DepartamentoId }, departamento);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<Departamento>> Actualizar(int id, DepartamentoDatos datos, CancellationToken ct) =>
        Ok(await servicio.ActualizarAsync(id, datos, ct));

    /// <summary>Elimina el departamento y sus asignaciones.</summary>
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Eliminar(int id, CancellationToken ct)
    {
        await servicio.EliminarAsync(id, ct);
        return NoContent();
    }
}
