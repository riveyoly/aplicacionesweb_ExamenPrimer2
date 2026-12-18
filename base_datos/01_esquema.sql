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
