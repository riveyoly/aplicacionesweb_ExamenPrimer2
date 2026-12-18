using GestionEmpleados.Api.Modelos;
using Npgsql;

namespace GestionEmpleados.Api.Repositorios;

public interface IResumenRepositorio
{
    Task<ResumenGeneral> ObtenerAsync(CancellationToken ct);
}

public sealed class ResumenRepositorio(NpgsqlDataSource baseDatos) : IResumenRepositorio
{
    public async Task<ResumenGeneral> ObtenerAsync(CancellationToken ct)
    {
        await using var cmd = baseDatos.CreateCommand(
            "SELECT total_departamentos, total_empleados, total_asignaciones, empleados_sin_departamento " +
            "FROM fn_resumen_general()");
        await using var r = await cmd.ExecuteReaderAsync(ct);
        await r.ReadAsync(ct);
        return new ResumenGeneral(r.GetInt64(0), r.GetInt64(1), r.GetInt64(2), r.GetInt64(3));
    }
}
