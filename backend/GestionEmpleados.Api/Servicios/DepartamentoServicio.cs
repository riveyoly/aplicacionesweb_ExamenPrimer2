using GestionEmpleados.Api.Errores;
using GestionEmpleados.Api.Modelos;
using GestionEmpleados.Api.Repositorios;

namespace GestionEmpleados.Api.Servicios;

public interface IDepartamentoServicio
{
    Task<IReadOnlyList<Departamento>> ListarAsync(string? buscar, CancellationToken ct);
    Task<Departamento> ObtenerAsync(int id, CancellationToken ct);
    Task<Departamento> CrearAsync(DepartamentoDatos datos, CancellationToken ct);
    Task<Departamento> ActualizarAsync(int id, DepartamentoDatos datos, CancellationToken ct);
    Task EliminarAsync(int id, CancellationToken ct);
}

public sealed class DepartamentoServicio(IDepartamentoRepositorio repositorio) : IDepartamentoServicio
{
    public Task<IReadOnlyList<Departamento>> ListarAsync(string? buscar, CancellationToken ct) =>
        repositorio.ListarAsync(buscar, ct);

    public async Task<Departamento> ObtenerAsync(int id, CancellationToken ct) =>
        await repositorio.ObtenerAsync(id, ct)
        ?? throw ErrorNegocioException.NoEncontrado("El departamento no existe.");

    public async Task<Departamento> CrearAsync(DepartamentoDatos datos, CancellationToken ct)
    {
        var id = await repositorio.InsertarAsync(datos.Normalizado(), ct);
        return await ObtenerAsync(id, ct);
    }

    public async Task<Departamento> ActualizarAsync(int id, DepartamentoDatos datos, CancellationToken ct)
    {
        await repositorio.ActualizarAsync(id, datos.Normalizado(), ct);
        return await ObtenerAsync(id, ct);
    }

    public Task EliminarAsync(int id, CancellationToken ct) => repositorio.EliminarAsync(id, ct);
}
