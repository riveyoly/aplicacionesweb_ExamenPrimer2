using GestionEmpleados.Api.Modelos;
using GestionEmpleados.Api.Repositorios;
using GestionEmpleados.Api.Servicios;
using Microsoft.AspNetCore.Mvc;

namespace GestionEmpleados.Api.Controllers;

[ApiController]
[Route("api/asignaciones")]
[Produces("application/json")]
public sealed class AsignacionesController(IAsignacionServicio servicio) : ControllerBase
{
    /// <summary>Lista las asignaciones. Filtros opcionales: ?departamentoId= y ?empleadoId=</summary>
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<Asignacion>>> Listar(
        [FromQuery] int? departamentoId, [FromQuery] int? empleadoId, CancellationToken ct) =>
        Ok(await servicio.ListarAsync(departamentoId, empleadoId, ct));

    /// <summary>Asigna un empleado a un departamento.</summary>
    [HttpPost]
    public async Task<ActionResult<Asignacion>> Asignar(AsignacionDatos datos, CancellationToken ct)
    {
        var asignacion = await servicio.AsignarAsync(datos, ct);
        return Created($"/api/asignaciones?empleadoId={asignacion.EmpleadoId}", asignacion);
    }

    /// <summary>Quita la asignacion (el empleado y el departamento se mantienen).</summary>
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Eliminar(int id, CancellationToken ct)
    {
        await servicio.EliminarAsync(id, ct);
        return NoContent();
    }
}

[ApiController]
[Route("api/resumen")]
[Produces("application/json")]
public sealed class ResumenController(IResumenRepositorio repositorio) : ControllerBase
{
    /// <summary>Totales para la pagina de inicio.</summary>
    [HttpGet]
    public async Task<ActionResult<ResumenGeneral>> Obtener(CancellationToken ct) =>
        Ok(await repositorio.ObtenerAsync(ct));
}
