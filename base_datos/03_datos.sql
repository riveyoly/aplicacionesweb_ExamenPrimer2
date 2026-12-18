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
