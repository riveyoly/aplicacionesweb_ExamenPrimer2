using GestionEmpleados.Api.Modelos;
using Npgsql;
using NpgsqlTypes;

namespace GestionEmpleados.Api.Repositorios;

public interface IAsignacionRepositorio
{
    Task<IReadOnlyList<Asignacion>> ListarAsync(int? departamentoId, int? empleadoId, CancellationToken ct);
    Task<int> InsertarAsync(int empleadoId, int departamentoId, string cargo, DateOnly fecha, CancellationToken ct);
    Task EliminarAsync(int id, CancellationToken ct);
}

/// <summary>Acceso a la tabla asignaciones SOLO mediante funciones y procedimientos almacenados.</summary>
public sealed class AsignacionRepositorio(NpgsqlDataSource baseDatos) : IAsignacionRepositorio
{
    public async Task<IReadOnlyList<Asignacion>> ListarAsync(int? departamentoId, int? empleadoId, CancellationToken ct)
    {
        await using var cmd = baseDatos.CreateCommand(
                "SELECT asignacion_id, empleado_id, empleado, email, departamento_id, departamento, cargo, fecha_asignacion " +
                "FROM fn_listar_asignaciones($1, $2)")
            .Con(departamentoId, NpgsqlDbType.Integer)
            .Con(empleadoId, NpgsqlDbType.Integer);

        var lista = new List<Asignacion>();
        await using var r = await cmd.ExecuteReaderAsync(ct);
        while (await r.ReadAsync(ct))
        {
            lista.Add(new Asignacion(
                AsignacionId: r.GetInt32(0),
                EmpleadoId: r.GetInt32(1),
                Empleado: r.GetString(2),
                Email: r.GetString(3),
                DepartamentoId: r.GetInt32(4),
                Departamento: r.GetString(5),
                Cargo: r.GetString(6),
                FechaAsignacion: r.GetFieldValue<DateOnly>(7)));
        }
        return lista;
    }

    public async Task<int> InsertarAsync(int empleadoId, int departamentoId, string cargo, DateOnly fecha, CancellationToken ct)
    {
        // El ultimo argumento es el parametro de salida p_asignacion_id
        await using var cmd = baseDatos.CreateCommand("CALL sp_asignar_empleado($1, $2, $3, $4, NULL)")
            .Con(empleadoId, NpgsqlDbType.Integer)
            .Con(departamentoId, NpgsqlDbType.Integer)
            .Con(cargo, NpgsqlDbType.Varchar)
            .Con(fecha, NpgsqlDbType.Date);
        return (int)(await cmd.ExecuteScalarAsync(ct))!;
    }

    public async Task EliminarAsync(int id, CancellationToken ct)
    {
        await using var cmd = baseDatos.CreateCommand("CALL sp_eliminar_asignacion($1)")
            .Con(id, NpgsqlDbType.Integer);
        await cmd.ExecuteNonQueryAsync(ct);
    }
}
