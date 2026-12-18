using GestionEmpleados.Api.Modelos;
using Npgsql;
using NpgsqlTypes;

namespace GestionEmpleados.Api.Repositorios;

public interface IDepartamentoRepositorio
{
    Task<IReadOnlyList<Departamento>> ListarAsync(string? buscar, CancellationToken ct);
    Task<Departamento?> ObtenerAsync(int id, CancellationToken ct);
    Task<int> InsertarAsync(DepartamentoDatos datos, CancellationToken ct);
    Task ActualizarAsync(int id, DepartamentoDatos datos, CancellationToken ct);
    Task EliminarAsync(int id, CancellationToken ct);
}

/// <summary>Acceso a la tabla departamentos SOLO mediante funciones y procedimientos almacenados.</summary>
public sealed class DepartamentoRepositorio(NpgsqlDataSource baseDatos) : IDepartamentoRepositorio
{
    private const string Columnas = "departamento_id, nombre, ubicacion, jefe_departamento, extension, total_empleados";

    public async Task<IReadOnlyList<Departamento>> ListarAsync(string? buscar, CancellationToken ct)
    {
        await using var cmd = baseDatos.CreateCommand($"SELECT {Columnas} FROM fn_listar_departamentos($1)")
            .Con(ComandoExtensiones.Busqueda(buscar), NpgsqlDbType.Varchar);

        var lista = new List<Departamento>();
        await using var lector = await cmd.ExecuteReaderAsync(ct);
        while (await lector.ReadAsync(ct)) lista.Add(Leer(lector));
        return lista;
    }

    public async Task<Departamento?> ObtenerAsync(int id, CancellationToken ct)
    {
        await using var cmd = baseDatos.CreateCommand($"SELECT {Columnas} FROM fn_obtener_departamento($1)")
            .Con(id, NpgsqlDbType.Integer);

        await using var lector = await cmd.ExecuteReaderAsync(ct);
        return await lector.ReadAsync(ct) ? Leer(lector) : null;
    }

    public async Task<int> InsertarAsync(DepartamentoDatos d, CancellationToken ct)
    {
        // El ultimo argumento es el parametro de salida p_departamento_id
        await using var cmd = baseDatos.CreateCommand("CALL sp_insertar_departamento($1, $2, $3, $4, NULL)")
            .Con(d.Nombre, NpgsqlDbType.Varchar)
            .Con(d.Ubicacion, NpgsqlDbType.Varchar)
            .Con(d.JefeDepartamento, NpgsqlDbType.Varchar)
            .Con(d.Extension, NpgsqlDbType.Varchar);
        return (int)(await cmd.ExecuteScalarAsync(ct))!;
    }

    public async Task ActualizarAsync(int id, DepartamentoDatos d, CancellationToken ct)
    {
        await using var cmd = baseDatos.CreateCommand("CALL sp_actualizar_departamento($1, $2, $3, $4, $5)")
            .Con(id, NpgsqlDbType.Integer)
            .Con(d.Nombre, NpgsqlDbType.Varchar)
            .Con(d.Ubicacion, NpgsqlDbType.Varchar)
            .Con(d.JefeDepartamento, NpgsqlDbType.Varchar)
            .Con(d.Extension, NpgsqlDbType.Varchar);
        await cmd.ExecuteNonQueryAsync(ct);
    }

    public async Task EliminarAsync(int id, CancellationToken ct)
    {
        await using var cmd = baseDatos.CreateCommand("CALL sp_eliminar_departamento($1)")
            .Con(id, NpgsqlDbType.Integer);
        await cmd.ExecuteNonQueryAsync(ct);
    }

    private static Departamento Leer(NpgsqlDataReader r) => new(
        DepartamentoId: r.GetInt32(0),
        Nombre: r.GetString(1),
        Ubicacion: r.GetString(2),
        JefeDepartamento: r.GetString(3),
        Extension: r.GetString(4),
        TotalEmpleados: r.GetInt64(5));
}
