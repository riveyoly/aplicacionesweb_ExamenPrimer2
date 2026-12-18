using GestionEmpleados.Api.Errores;
using GestionEmpleados.Api.Modelos;
using GestionEmpleados.Api.Repositorios;

namespace GestionEmpleados.Api.Servicios;

public interface IAsignacionServicio
{
    Task<IReadOnlyList<Asignacion>> ListarAsync(int? departamentoId, int? empleadoId, CancellationToken ct);
    Task<Asignacion> AsignarAsync(AsignacionDatos datos, CancellationToken ct);
    Task EliminarAsync(int id, CancellationToken ct);
}

public sealed class AsignacionServicio(IAsignacionRepositorio repositorio, TimeProvider reloj) : IAsignacionServicio
{
    public Task<IReadOnlyList<Asignacion>> ListarAsync(int? departamentoId, int? empleadoId, CancellationToken ct) =>
        repositorio.ListarAsync(departamentoId, empleadoId, ct);

    public async Task<Asignacion> AsignarAsync(AsignacionDatos datos, CancellationToken ct)
    {
        var hoy = DateOnly.FromDateTime(reloj.GetLocalNow().DateTime);
        var fecha = datos.FechaAsignacion ?? hoy;
        if (fecha > hoy)
        {
            throw ErrorNegocioException.Invalido("fechaAsignacion", "La fecha de asignación no puede ser futura.");
        }

        var empleadoId = datos.EmpleadoId!.Value;
        var departamentoId = datos.DepartamentoId!.Value;
        var id = await repositorio.InsertarAsync(empleadoId, departamentoId, datos.Cargo.Trim(), fecha, ct);

        var asignaciones = await repositorio.ListarAsync(departamentoId, empleadoId, ct);
        return asignaciones.Single(a => a.AsignacionId == id);
    }

    public Task EliminarAsync(int id, CancellationToken ct) => repositorio.EliminarAsync(id, ct);
}
