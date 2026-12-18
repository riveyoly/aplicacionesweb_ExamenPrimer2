using GestionEmpleados.Api.Errores;
using GestionEmpleados.Api.Modelos;
using GestionEmpleados.Api.Repositorios;

namespace GestionEmpleados.Api.Servicios;

public interface IEmpleadoServicio
{
    Task<IReadOnlyList<Empleado>> ListarAsync(string? buscar, CancellationToken ct);
    Task<Empleado> ObtenerAsync(int id, CancellationToken ct);
    Task<Empleado> CrearAsync(EmpleadoDatos datos, CancellationToken ct);
    Task<Empleado> ActualizarAsync(int id, EmpleadoDatos datos, CancellationToken ct);
    Task EliminarAsync(int id, CancellationToken ct);
}

public sealed class EmpleadoServicio(IEmpleadoRepositorio repositorio) : IEmpleadoServicio
{
    public Task<IReadOnlyList<Empleado>> ListarAsync(string? buscar, CancellationToken ct) =>
        repositorio.ListarAsync(buscar, ct);

    public async Task<Empleado> ObtenerAsync(int id, CancellationToken ct) =>
        await repositorio.ObtenerAsync(id, ct)
        ?? throw ErrorNegocioException.NoEncontrado("El empleado no existe.");

    public async Task<Empleado> CrearAsync(EmpleadoDatos datos, CancellationToken ct)
    {
        var id = await repositorio.InsertarAsync(datos.Normalizado(), ct);
        return await ObtenerAsync(id, ct);
    }

    public async Task<Empleado> ActualizarAsync(int id, EmpleadoDatos datos, CancellationToken ct)
    {
        await repositorio.ActualizarAsync(id, datos.Normalizado(), ct);
        return await ObtenerAsync(id, ct);
    }

    public Task EliminarAsync(int id, CancellationToken ct) => repositorio.EliminarAsync(id, ct);
}
