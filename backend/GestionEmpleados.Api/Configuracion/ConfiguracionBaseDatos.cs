using Npgsql;

namespace GestionEmpleados.Api.Configuracion;

public static class ConfiguracionBaseDatos
{
    /// <summary>
    /// Arma la cadena de conexion con las variables del archivo .env (o de
    /// variables de entorno). La contrasena nunca se escribe en el codigo.
    /// Si existe ConnectionStrings:GestionEmpleados, se usa esa.
    /// </summary>
    public static string CadenaConexion(IConfiguration config)
    {
        var explicita = config.GetConnectionString("GestionEmpleados");
        if (!string.IsNullOrWhiteSpace(explicita)) return explicita;

        var builder = new NpgsqlConnectionStringBuilder
        {
            Host = config["DB_HOST"] ?? "localhost",
            Port = int.TryParse(config["DB_PORT"], out var puerto) ? puerto : 5432,
            Database = config["POSTGRES_DB"] ?? "gestion_empleados",
            Username = config["POSTGRES_USER"] ?? "postgres",
            Password = config["POSTGRES_PASSWORD"]
        };
        return builder.ConnectionString;
    }
}
