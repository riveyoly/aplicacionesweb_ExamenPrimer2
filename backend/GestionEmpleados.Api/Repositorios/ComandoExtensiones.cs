using Npgsql;
using NpgsqlTypes;

namespace GestionEmpleados.Api.Repositorios;

internal static class ComandoExtensiones
{
    /// <summary>Agrega un parametro posicional ($1, $2, ...) con su tipo. null se envia como NULL.</summary>
    public static NpgsqlCommand Con(this NpgsqlCommand comando, object? valor, NpgsqlDbType tipo)
    {
        comando.Parameters.Add(new NpgsqlParameter { NpgsqlDbType = tipo, Value = valor ?? DBNull.Value });
        return comando;
    }

    /// <summary>Texto de busqueda: vacio o solo espacios se trata como "sin filtro".</summary>
    public static string? Busqueda(string? texto) =>
        string.IsNullOrWhiteSpace(texto) ? null : texto.Trim();
}
