using GestionEmpleados.Api.Modelos;
using Npgsql;
using NpgsqlTypes;

namespace GestionEmpleados.Api.Repositorios;

public interface IEmpleadoRepositorio
{
    Task<IReadOnlyList<Empleado>> ListarAsync(string? buscar, CancellationToken ct);
    Task<Empleado?> ObtenerAsync(int id, CancellationToken ct);
    Task<int> InsertarAsync(EmpleadoDatos datos, CancellationToken ct);
    Task ActualizarAsync(int id, EmpleadoDatos datos, CancellationToken ct);
    Task EliminarAsync(int id, CancellationToken ct);
}

/// <summary>Acceso a la tabla empleados SOLO mediante funciones y procedimientos almacenados.</summary>
public sealed class EmpleadoRepositorio(NpgsqlDataSource baseDatos) : IEmpleadoRepositorio
{
    private const string Columnas = "empleado_id, nombre, apellido, email, telefono, departamentos";

    public async Task<IReadOnlyList<Empleado>> ListarAsync(string? buscar, CancellationToken ct)
    {
        await using var cmd = baseDatos.CreateCommand($"SELECT {Columnas} FROM fn_listar_empleados($1)")
            .Con(ComandoExtensiones.Busqueda(buscar), NpgsqlDbType.Varchar);

        var lista = new List<Empleado>();
        await using var lector = await cmd.ExecuteReaderAsync(ct);
        while (await lector.ReadAsync(ct)) lista.Add(Leer(lector));
        return lista;
    }

    public async Task<Empleado?> ObtenerAsync(int id, CancellationToken ct)
    {
        await using var cmd = baseDatos.CreateCommand($"SELECT {Columnas} FROM fn_obtener_empleado($1)")
            .Con(id, NpgsqlDbType.Integer);

        await using var lector = await cmd.ExecuteReaderAsync(ct);
        return await lector.ReadAsync(ct) ? Leer(lector) : null;
    }

    public async Task<int> InsertarAsync(EmpleadoDatos e, CancellationToken ct)
    {
        // El ultimo argumento es el parametro de salida p_empleado_id
        await using var cmd = baseDatos.CreateCommand("CALL sp_insertar_empleado($1, $2, $3, $4, NULL)")
            .Con(e.Nombre, NpgsqlDbType.Varchar)
            .Con(e.Apellido, NpgsqlDbType.Varchar)
            .Con(e.Email, NpgsqlDbType.Varchar)
            .Con(e.Telefono, NpgsqlDbType.Varchar);
        return (int)(await cmd.ExecuteScalarAsync(ct))!;
    }

    public async Task ActualizarAsync(int id, EmpleadoDatos e, CancellationToken ct)
    {
        await using var cmd = baseDatos.CreateCommand("CALL sp_actualizar_empleado($1, $2, $3, $4, $5)")
            .Con(id, NpgsqlDbType.Integer)
            .Con(e.Nombre, NpgsqlDbType.Varchar)
            .Con(e.Apellido, NpgsqlDbType.Varchar)
            .Con(e.Email, NpgsqlDbType.Varchar)
            .Con(e.Telefono, NpgsqlDbType.Varchar);
        await cmd.ExecuteNonQueryAsync(ct);
    }

    public async Task EliminarAsync(int id, CancellationToken ct)
    {
        await using var cmd = baseDatos.CreateCommand("CALL sp_eliminar_empleado($1)")
            .Con(id, NpgsqlDbType.Integer);
        await cmd.ExecuteNonQueryAsync(ct);
    }

    private static Empleado Leer(NpgsqlDataReader r) => new(
        EmpleadoId: r.GetInt32(0),
        Nombre: r.GetString(1),
        Apellido: r.GetString(2),
        Email: r.GetString(3),
        Telefono: r.GetString(4),
        Departamentos: r.GetFieldValue<string[]>(5));
}
