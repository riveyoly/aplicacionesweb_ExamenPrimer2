-- =====================================================================
--  SISTEMA DE GESTION DE EMPLEADOS - SCRIPT UNICO
--  Contiene, en orden: 01_esquema.sql, 02_procedimientos.sql y 03_datos.sql
--  Ejecutar sobre la base "gestion_empleados" (creada con 00_crear_base_datos.sql).
--  ATENCION: borra las tablas si ya existen y vuelve a cargar los datos de ejemplo.
-- =====================================================================

-- =====================================================================
--  SISTEMA DE GESTION DE EMPLEADOS
--  Script 01: tablas, claves, indices y restricciones
--  Ejecutar sobre la base "gestion_empleados".
--  ATENCION: borra las tablas si ya existen (deja la base limpia).
-- =====================================================================

DROP TABLE IF EXISTS asignaciones;
DROP TABLE IF EXISTS empleados;
DROP TABLE IF EXISTS departamentos;

-- ---------------------------------------------------------------------
--  Departamentos
-- ---------------------------------------------------------------------
CREATE TABLE departamentos (
    departamento_id   SERIAL        PRIMARY KEY,
    nombre            VARCHAR(100)  NOT NULL,
    ubicacion         VARCHAR(150)  NOT NULL,
    jefe_departamento VARCHAR(150)  NOT NULL,
    extension         VARCHAR(6)    NOT NULL,
    CONSTRAINT ck_departamentos_nombre    CHECK (LENGTH(TRIM(nombre)) >= 2),
    CONSTRAINT ck_departamentos_extension CHECK (extension ~ '^[0-9]{2,6}$')
);

-- Nombre y extension no se repiten (el nombre sin importar mayusculas)
CREATE UNIQUE INDEX uq_departamentos_nombre    ON departamentos (LOWER(nombre));
CREATE UNIQUE INDEX uq_departamentos_extension ON departamentos (extension);

COMMENT ON TABLE  departamentos                   IS 'Departamentos de la empresa';
COMMENT ON COLUMN departamentos.jefe_departamento IS 'Nombre de la persona a cargo del departamento';
COMMENT ON COLUMN departamentos.extension         IS 'Extension telefonica interna (2 a 6 digitos)';

-- ---------------------------------------------------------------------
--  Empleados
-- ---------------------------------------------------------------------
CREATE TABLE empleados (
    empleado_id SERIAL        PRIMARY KEY,
    nombre      VARCHAR(80)   NOT NULL,
    apellido    VARCHAR(80)   NOT NULL,
    email       VARCHAR(150)  NOT NULL,
    telefono    VARCHAR(20)   NOT NULL,
    CONSTRAINT ck_empleados_email    CHECK (email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
    CONSTRAINT ck_empleados_telefono CHECK (telefono ~ '^\+?[0-9][0-9 -]{5,17}[0-9]$')
);

CREATE UNIQUE INDEX uq_empleados_email ON empleados (LOWER(email));

COMMENT ON TABLE empleados IS 'Empleados de la empresa';

-- ---------------------------------------------------------------------
--  Asignaciones: relacion entre empleados y departamentos.
--  Un empleado puede estar en varios departamentos, pero solo una vez
--  en cada uno. Al eliminar un empleado o un departamento se eliminan
--  sus asignaciones.
-- ---------------------------------------------------------------------
CREATE TABLE asignaciones (
    asignacion_id    SERIAL        PRIMARY KEY,
    empleado_id      INT           NOT NULL,
    departamento_id  INT           NOT NULL,
    cargo            VARCHAR(100)  NOT NULL,
    fecha_asignacion DATE          NOT NULL DEFAULT CURRENT_DATE,
    CONSTRAINT fk_asignaciones_empleado
        FOREIGN KEY (empleado_id) REFERENCES empleados (empleado_id) ON DELETE CASCADE,
    CONSTRAINT fk_asignaciones_departamento
        FOREIGN KEY (departamento_id) REFERENCES departamentos (departamento_id) ON DELETE CASCADE,
    CONSTRAINT uq_asignaciones_empleado_departamento UNIQUE (empleado_id, departamento_id)
);

CREATE INDEX ix_asignaciones_departamento ON asignaciones (departamento_id);

COMMENT ON TABLE asignaciones IS 'Asignacion de empleados a departamentos';


-- =====================================================================
--  SISTEMA DE GESTION DE EMPLEADOS
--  Script 02: funciones (consultas) y procedimientos almacenados
--  (insertar, actualizar, eliminar).
--  Ejecutar sobre la base "gestion_empleados" despues del script 01.
--
--  Los procedimientos lanzan el error P0002 (no_data_found) cuando el
--  registro no existe; la API lo convierte en una respuesta 404.
-- =====================================================================

-- =====================================================================
--  DEPARTAMENTOS
-- =====================================================================

-- Lista los departamentos con el numero de empleados asignados.
-- p_buscar filtra por nombre, ubicacion o jefe (NULL = todos).
CREATE OR REPLACE FUNCTION fn_listar_departamentos(p_buscar VARCHAR DEFAULT NULL)
RETURNS TABLE (
    departamento_id   INT,
    nombre            VARCHAR,
    ubicacion         VARCHAR,
    jefe_departamento VARCHAR,
    extension         VARCHAR,
    total_empleados   BIGINT
)
LANGUAGE sql STABLE
AS $$
    SELECT d.departamento_id, d.nombre, d.ubicacion, d.jefe_departamento, d.extension,
           COUNT(a.asignacion_id)
      FROM departamentos d
      LEFT JOIN asignaciones a ON a.departamento_id = d.departamento_id
     WHERE p_buscar IS NULL
        OR d.nombre ILIKE '%' || p_buscar || '%'
        OR d.ubicacion ILIKE '%' || p_buscar || '%'
        OR d.jefe_departamento ILIKE '%' || p_buscar || '%'
     GROUP BY d.departamento_id
     ORDER BY d.nombre;
$$;

-- Un departamento por su id (sin filas si no existe).
CREATE OR REPLACE FUNCTION fn_obtener_departamento(p_departamento_id INT)
RETURNS TABLE (
    departamento_id   INT,
    nombre            VARCHAR,
    ubicacion         VARCHAR,
    jefe_departamento VARCHAR,
    extension         VARCHAR,
    total_empleados   BIGINT
)
LANGUAGE sql STABLE
AS $$
    SELECT d.departamento_id, d.nombre, d.ubicacion, d.jefe_departamento, d.extension,
           (SELECT COUNT(*) FROM asignaciones a WHERE a.departamento_id = d.departamento_id)
      FROM departamentos d
     WHERE d.departamento_id = p_departamento_id;
$$;

CREATE OR REPLACE PROCEDURE sp_insertar_departamento(
    p_nombre            VARCHAR,
    p_ubicacion         VARCHAR,
    p_jefe_departamento VARCHAR,
    p_extension         VARCHAR,
    OUT p_departamento_id INT
)
LANGUAGE plpgsql
AS $$
BEGIN
    INSERT INTO departamentos (nombre, ubicacion, jefe_departamento, extension)
    VALUES (TRIM(p_nombre), TRIM(p_ubicacion), TRIM(p_jefe_departamento), TRIM(p_extension))
    RETURNING departamento_id INTO p_departamento_id;
END;
$$;

CREATE OR REPLACE PROCEDURE sp_actualizar_departamento(
    p_departamento_id   INT,
    p_nombre            VARCHAR,
    p_ubicacion         VARCHAR,
    p_jefe_departamento VARCHAR,
    p_extension         VARCHAR
)
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE departamentos
       SET nombre            = TRIM(p_nombre),
           ubicacion         = TRIM(p_ubicacion),
           jefe_departamento = TRIM(p_jefe_departamento),
           extension         = TRIM(p_extension)
     WHERE departamento_id = p_departamento_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'El departamento no existe.';
    END IF;
END;
$$;

-- Elimina el departamento y sus asignaciones (ON DELETE CASCADE).
CREATE OR REPLACE PROCEDURE sp_eliminar_departamento(p_departamento_id INT)
LANGUAGE plpgsql
AS $$
BEGIN
    DELETE FROM departamentos WHERE departamento_id = p_departamento_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'El departamento no existe.';
    END IF;
END;
$$;

-- =====================================================================
--  EMPLEADOS
-- =====================================================================

-- Lista los empleados con los departamentos a los que estan asignados.
-- p_buscar filtra por nombre, apellido o email (NULL = todos).
CREATE OR REPLACE FUNCTION fn_listar_empleados(p_buscar VARCHAR DEFAULT NULL)
RETURNS TABLE (
    empleado_id   INT,
    nombre        VARCHAR,
    apellido      VARCHAR,
    email         VARCHAR,
    telefono      VARCHAR,
    departamentos VARCHAR[]
)
LANGUAGE sql STABLE
AS $$
    SELECT e.empleado_id, e.nombre, e.apellido, e.email, e.telefono,
           COALESCE(ARRAY_AGG(d.nombre ORDER BY d.nombre) FILTER (WHERE d.nombre IS NOT NULL),
                    ARRAY[]::VARCHAR[])
      FROM empleados e
      LEFT JOIN asignaciones a  ON a.empleado_id = e.empleado_id
      LEFT JOIN departamentos d ON d.departamento_id = a.departamento_id
     WHERE p_buscar IS NULL
        OR e.nombre ILIKE '%' || p_buscar || '%'
        OR e.apellido ILIKE '%' || p_buscar || '%'
        OR (e.nombre || ' ' || e.apellido) ILIKE '%' || p_buscar || '%'
        OR e.email ILIKE '%' || p_buscar || '%'
     GROUP BY e.empleado_id
     ORDER BY e.apellido, e.nombre;
$$;

CREATE OR REPLACE FUNCTION fn_obtener_empleado(p_empleado_id INT)
RETURNS TABLE (
    empleado_id   INT,
    nombre        VARCHAR,
    apellido      VARCHAR,
    email         VARCHAR,
    telefono      VARCHAR,
    departamentos VARCHAR[]
)
LANGUAGE sql STABLE
AS $$
    SELECT e.empleado_id, e.nombre, e.apellido, e.email, e.telefono,
           COALESCE((SELECT ARRAY_AGG(d.nombre ORDER BY d.nombre)
                       FROM asignaciones a
                       JOIN departamentos d ON d.departamento_id = a.departamento_id
                      WHERE a.empleado_id = e.empleado_id),
                    ARRAY[]::VARCHAR[])
      FROM empleados e
     WHERE e.empleado_id = p_empleado_id;
$$;

CREATE OR REPLACE PROCEDURE sp_insertar_empleado(
    p_nombre   VARCHAR,
    p_apellido VARCHAR,
    p_email    VARCHAR,
    p_telefono VARCHAR,
    OUT p_empleado_id INT
)
LANGUAGE plpgsql
AS $$
BEGIN
    INSERT INTO empleados (nombre, apellido, email, telefono)
    VALUES (TRIM(p_nombre), TRIM(p_apellido), LOWER(TRIM(p_email)), TRIM(p_telefono))
    RETURNING empleado_id INTO p_empleado_id;
END;
$$;

CREATE OR REPLACE PROCEDURE sp_actualizar_empleado(
    p_empleado_id INT,
    p_nombre      VARCHAR,
    p_apellido    VARCHAR,
    p_email       VARCHAR,
    p_telefono    VARCHAR
)
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE empleados
       SET nombre   = TRIM(p_nombre),
           apellido = TRIM(p_apellido),
           email    = LOWER(TRIM(p_email)),
           telefono = TRIM(p_telefono)
     WHERE empleado_id = p_empleado_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'El empleado no existe.';
    END IF;
END;
$$;

-- Elimina el empleado y sus asignaciones (ON DELETE CASCADE).
CREATE OR REPLACE PROCEDURE sp_eliminar_empleado(p_empleado_id INT)
LANGUAGE plpgsql
AS $$
BEGIN
    DELETE FROM empleados WHERE empleado_id = p_empleado_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'El empleado no existe.';
    END IF;
END;
$$;

-- =====================================================================
--  ASIGNACIONES
-- =====================================================================

-- Lista las asignaciones. Los dos filtros son opcionales (NULL = todos).
CREATE OR REPLACE FUNCTION fn_listar_asignaciones(
    p_departamento_id INT DEFAULT NULL,
    p_empleado_id     INT DEFAULT NULL
)
RETURNS TABLE (
    asignacion_id    INT,
    empleado_id      INT,
    empleado         VARCHAR,
    email            VARCHAR,
    departamento_id  INT,
    departamento     VARCHAR,
    cargo            VARCHAR,
    fecha_asignacion DATE
)
LANGUAGE sql STABLE
AS $$
    SELECT a.asignacion_id,
           e.empleado_id, (e.nombre || ' ' || e.apellido)::VARCHAR, e.email,
           d.departamento_id, d.nombre,
           a.cargo, a.fecha_asignacion
      FROM asignaciones a
      JOIN empleados e     ON e.empleado_id = a.empleado_id
      JOIN departamentos d ON d.departamento_id = a.departamento_id
     WHERE (p_departamento_id IS NULL OR a.departamento_id = p_departamento_id)
       AND (p_empleado_id IS NULL OR a.empleado_id = p_empleado_id)
     ORDER BY d.nombre, e.apellido, e.nombre;
$$;

CREATE OR REPLACE PROCEDURE sp_asignar_empleado(
    p_empleado_id      INT,
    p_departamento_id  INT,
    p_cargo            VARCHAR,
    p_fecha_asignacion DATE,
    OUT p_asignacion_id INT
)
LANGUAGE plpgsql
AS $$
BEGIN
    INSERT INTO asignaciones (empleado_id, departamento_id, cargo, fecha_asignacion)
    VALUES (p_empleado_id, p_departamento_id, TRIM(p_cargo), COALESCE(p_fecha_asignacion, CURRENT_DATE))
    RETURNING asignacion_id INTO p_asignacion_id;
END;
$$;

CREATE OR REPLACE PROCEDURE sp_eliminar_asignacion(p_asignacion_id INT)
LANGUAGE plpgsql
AS $$
BEGIN
    DELETE FROM asignaciones WHERE asignacion_id = p_asignacion_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'La asignacion no existe.';
    END IF;
END;
$$;

-- =====================================================================
--  RESUMEN (pagina de inicio)
-- =====================================================================
CREATE OR REPLACE FUNCTION fn_resumen_general()
RETURNS TABLE (
    total_departamentos        BIGINT,
    total_empleados            BIGINT,
    total_asignaciones         BIGINT,
    empleados_sin_departamento BIGINT
)
LANGUAGE sql STABLE
AS $$
    SELECT (SELECT COUNT(*) FROM departamentos),
           (SELECT COUNT(*) FROM empleados),
           (SELECT COUNT(*) FROM asignaciones),
           (SELECT COUNT(*) FROM empleados e
             WHERE NOT EXISTS (SELECT 1 FROM asignaciones a WHERE a.empleado_id = e.empleado_id));
$$;


-- =====================================================================
--  SISTEMA DE GESTION DE EMPLEADOS
--  Script 03: datos de ejemplo
--  Ejecutar sobre la base "gestion_empleados" despues del script 02.
-- =====================================================================

INSERT INTO departamentos (nombre, ubicacion, jefe_departamento, extension) VALUES
    ('Gerencia General',       'Edificio Central, piso 5',  'Yolanda Rivera',   '100'),
    ('Recursos Humanos',       'Edificio Central, piso 3',  'Patricia Andrade', '210'),
    ('Tecnología',             'Edificio Norte, piso 2',    'Carlos Mendoza',   '320'),
    ('Contabilidad y Finanzas','Edificio Central, piso 4',  'Lucía Paredes',    '415'),
    ('Ventas y Marketing',     'Edificio Sur, planta baja', 'Diego Salazar',    '530');

INSERT INTO empleados (nombre, apellido, email, telefono) VALUES
    ('Yolanda',  'Rivera',   'yolanda.rivera@empresa.com',   '0991234567'),
    ('Patricia', 'Andrade',  'patricia.andrade@empresa.com', '0987654321'),
    ('Carlos',   'Mendoza',  'carlos.mendoza@empresa.com',   '0998765432'),
    ('Lucía',    'Paredes',  'lucia.paredes@empresa.com',    '0976543210'),
    ('Diego',    'Salazar',  'diego.salazar@empresa.com',    '0965432109'),
    ('Andrea',   'Vásquez',  'andrea.vasquez@empresa.com',   '0954321098'),
    ('Jorge',    'Cevallos', 'jorge.cevallos@empresa.com',   '022345678'),
    ('María',    'Zambrano', 'maria.zambrano@empresa.com',   '0943210987');

-- Las asignaciones se buscan por email y nombre del departamento para no
-- depender de los numeros de id generados.
INSERT INTO asignaciones (empleado_id, departamento_id, cargo, fecha_asignacion)
SELECT e.empleado_id, d.departamento_id, v.cargo, v.fecha::DATE
  FROM (VALUES
        ('yolanda.rivera@empresa.com',   'Gerencia General',        'Gerente General',          '2024-01-15'),
        ('patricia.andrade@empresa.com', 'Recursos Humanos',        'Jefa de Talento Humano',   '2024-03-01'),
        ('carlos.mendoza@empresa.com',   'Tecnología',              'Jefe de Tecnología',       '2024-02-10'),
        ('andrea.vasquez@empresa.com',   'Tecnología',              'Desarrolladora Full Stack','2025-06-02'),
        ('jorge.cevallos@empresa.com',   'Tecnología',              'Analista de Soporte',      '2025-09-15'),
        ('lucia.paredes@empresa.com',    'Contabilidad y Finanzas', 'Contadora General',        '2024-04-20'),
        ('diego.salazar@empresa.com',    'Ventas y Marketing',      'Jefe de Ventas',           '2024-05-05'),
        ('yolanda.rivera@empresa.com',   'Recursos Humanos',        'Asesora de Dirección',     '2025-01-10')
       ) AS v (email, departamento, cargo, fecha)
  JOIN empleados e     ON e.email = v.email
  JOIN departamentos d ON d.nombre = v.departamento;

-- Comprobacion rapida
-- SELECT * FROM fn_listar_departamentos(NULL);      -> 5 departamentos
-- SELECT * FROM fn_listar_empleados(NULL);          -> 8 empleados
-- SELECT * FROM fn_listar_asignaciones(NULL, NULL); -> 8 asignaciones


