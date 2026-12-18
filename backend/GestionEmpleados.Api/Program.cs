using DotNetEnv;
using GestionEmpleados.Api.Configuracion;
using GestionEmpleados.Api.Errores;
using GestionEmpleados.Api.Repositorios;
using GestionEmpleados.Api.Servicios;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

// Carga el archivo .env (si existe) sin pisar variables de entorno ya definidas.
// Asi ninguna contrasena queda escrita en el codigo.
Env.NoClobber().TraversePath().Load();

var builder = WebApplication.CreateBuilder(args);

// ---------- Capa de datos: PostgreSQL con procedimientos almacenados ----------
builder.Services.AddSingleton(sp =>
    NpgsqlDataSource.Create(ConfiguracionBaseDatos.CadenaConexion(sp.GetRequiredService<IConfiguration>())));
builder.Services.AddScoped<IDepartamentoRepositorio, DepartamentoRepositorio>();
builder.Services.AddScoped<IEmpleadoRepositorio, EmpleadoRepositorio>();
builder.Services.AddScoped<IAsignacionRepositorio, AsignacionRepositorio>();
builder.Services.AddScoped<IResumenRepositorio, ResumenRepositorio>();

// ---------- Capa de negocio ----------
builder.Services.AddScoped<IDepartamentoServicio, DepartamentoServicio>();
builder.Services.AddScoped<IEmpleadoServicio, EmpleadoServicio>();
builder.Services.AddScoped<IAsignacionServicio, AsignacionServicio>();
builder.Services.AddSingleton(TimeProvider.System);

// ---------- Errores con formato ProblemDetails ----------
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<ManejadorErrores>();

// CORS solo si Angular se publica en otro origen sin proxy (CORS_ORIGENES en .env).
var origenes = (builder.Configuration["CORS_ORIGENES"] ?? "")
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
builder.Services.AddCors(opciones => opciones.AddDefaultPolicy(politica =>
    politica.WithOrigins(origenes).AllowAnyHeader().WithMethods("GET", "POST", "PUT", "DELETE")));

builder.Services.AddControllers(opciones =>
        // Los campos obligatorios se marcan con [Required] y mensajes en espanol
        opciones.SuppressImplicitRequiredAttributeForNonNullableReferenceTypes = true)
    .ConfigureApiBehaviorOptions(opciones =>
    {
        // 400 con formato ValidationProblemDetails y titulo en espanol
        opciones.InvalidModelStateResponseFactory = contexto =>
        {
            var problema = new ValidationProblemDetails(contexto.ModelState)
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Datos inválidos",
                Detail = "Revise los campos marcados."
            };
            var resultado = new BadRequestObjectResult(problema);
            resultado.ContentTypes.Add("application/problem+json");
            return resultado;
        };
    });

builder.Services.AddOpenApi();

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();

if (origenes.Length > 0) app.UseCors();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi(); // documento de la API en /openapi/v1.json
}

// Estado de la API y de la base de datos
app.MapGet("/api/salud", async (NpgsqlDataSource baseDatos, CancellationToken ct) =>
{
    await using var conexion = await baseDatos.OpenConnectionAsync(ct);
    return Results.Ok(new { estado = "Saludable", baseDatos = "Conectada" });
});

app.MapControllers();

app.Run();
