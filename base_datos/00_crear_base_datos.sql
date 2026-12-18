-- =====================================================================
--  SISTEMA DE GESTION DE EMPLEADOS
--  Script 00: crea la base de datos
--  Ejecutar en pgAdmin conectado a la base "postgres".
-- =====================================================================

CREATE DATABASE gestion_empleados
    WITH ENCODING = 'UTF8'
         TEMPLATE = template0;

COMMENT ON DATABASE gestion_empleados IS 'Sistema de Gestion de Empleados - Yolanda Rivera';
