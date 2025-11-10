"use strict";
import { AppDataSource } from "../config/configDb.js";

// Función para crear espacios automáticamente
function crearEspacios(cantidad = 15) {
  const espacios = [];
  for (let i = 1; i <= cantidad; i++) {
    espacios.push({
      numero: i,
      estado: "libre",
      bicicletaId: null,
      usuarioId: null,
      horaEntrada: null,
    });
  }
  return espacios;
}

// Verificar y crear tabla manualmente SI NO EXISTE
async function verificarTablaRacks() {
  try {
    console.log("Verificando existencia de tabla 'racks'...");
    
    const tableExists = await AppDataSource.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'racks'
      );
    `);
    
    if (!tableExists[0].exists) {
      console.log("Creando tabla 'racks' manualmente...");
      
      await AppDataSource.query(`
        CREATE TABLE racks (
          id SERIAL PRIMARY KEY,
          nombre VARCHAR(255) NOT NULL DEFAULT 'Bicicletero UBB',
          "capacidadTotal" INTEGER NOT NULL DEFAULT 15,
          "capacidadActualOcupada" INTEGER DEFAULT 0,
          ubicacion VARCHAR(255) NOT NULL DEFAULT 'Universidad del Bío-Bío',
          estado VARCHAR(50) DEFAULT 'activo',
          espacios JSON,
          "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
      `);
      
      console.log("Tabla 'racks' creada manualmente");
    } else {
      console.log("Tabla 'racks' ya existe");
    }
    
    return true;
  } catch (error) {
    console.error("Error verificando/creando tabla:", error);
    return false;
  }
}

export async function getRackService() {
  try {
    console.log("Iniciando getRackService...");
    
    const tablaLista = await verificarTablaRacks();
    if (!tablaLista) {
      return [null, "Error con la tabla de bicicletero"];
    }
    
    console.log("Buscando bicicletero con query nativa...");
    const racks = await AppDataSource.query('SELECT * FROM racks LIMIT 1');
    
    if (racks.length === 0) {
      console.log("No existe bicicletero, creando uno inicial...");
      
      const espaciosJSON = JSON.stringify(crearEspacios(15));
      
      await AppDataSource.query(`
        INSERT INTO racks (nombre, "capacidadTotal", "capacidadActualOcupada", ubicacion, estado, espacios)
        VALUES ('Bicicletero UBB', 15, 0, 'Universidad del Bío-Bío', 'activo', $1)
        RETURNING *
      `, [espaciosJSON]);
      
      console.log("Bicicletero inicial creado");
      
      const nuevoRack = await AppDataSource.query('SELECT * FROM racks LIMIT 1');
      return [nuevoRack[0], null];
    }
    
    console.log("Bicicletero encontrado");
    return [racks[0], null];
    
  } catch (error) {
    console.error("Error al obtener el bicicletero:", error);
    return [null, "Error interno del servidor"];
  }
}

export async function ocuparEspacioService(numeroEspacio, bicicletaId, usuarioId) {
  try {
    const espacioNum = parseInt(numeroEspacio);
    console.log(`Ocupando espacio ${espacioNum}...`);
    
    if (isNaN(espacioNum) || espacioNum < 1 || espacioNum > 15) {
      console.log(`Numero de espacio invalido: ${numeroEspacio}`);
      return [null, "Numero de espacio invalido. Debe ser entre 1 y 15"];
    }
    
    if (!bicicletaId || !usuarioId) {
      console.log(`Datos incompletos: bicicletaId=${bicicletaId}, usuarioId=${usuarioId}`);
      return [null, "Se requieren bicicletaId y usuarioId"];
    }
    
    const racks = await AppDataSource.query('SELECT * FROM racks LIMIT 1');
    console.log(`Bicicletero encontrado: ${racks.length > 0 ? 'Si' : 'No'}`);
    
    if (racks.length === 0) {
      console.log("Bicicletero no encontrado");
      return [null, "Bicicletero no encontrado"];
    }
    
    const rack = racks[0];
    const espacios = rack.espacios;
    
    const espacioIndex = espacios.findIndex(esp => esp.numero === espacioNum);
    
    if (espacioIndex === -1) {
      console.log(`Espacio ${espacioNum} no encontrado`);
      return [null, "Espacio no encontrado"];
    }
    
    if (espacios[espacioIndex].estado === "ocupado") {
      console.log(`Espacio ${espacioNum} ya esta ocupado`);
      return [null, "Espacio ya ocupado"];
    }
    
    espacios[espacioIndex] = {
      ...espacios[espacioIndex],
      estado: "ocupado",
      bicicletaId: bicicletaId,
      usuarioId: parseInt(usuarioId),
      horaEntrada: new Date()
    };
    
    const nuevaCapacidad = espacios.filter(esp => esp.estado === "ocupado").length;
    console.log(`Nueva capacidad: ${nuevaCapacidad}/${rack.capacidadTotal}`);
    
    if (nuevaCapacidad > rack.capacidadTotal) {
      console.log(`Capacidad excedida: ${nuevaCapacidad} > ${rack.capacidadTotal}`);
      return [null, "Capacidad del bicicletero excedida"];
    }
    
    await AppDataSource.query(`
      UPDATE racks 
      SET espacios = $1, "capacidadActualOcupada" = $2, "updatedAt" = CURRENT_TIMESTAMP 
      WHERE id = $3
    `, [JSON.stringify(espacios), nuevaCapacidad, rack.id]);
    
    const rackActualizado = await AppDataSource.query('SELECT * FROM racks LIMIT 1');
    console.log("Espacio ocupado exitosamente");
    return [rackActualizado[0], null];
    
  } catch (error) {
    console.error("Error al ocupar espacio:", error);
    return [null, "Error interno del servidor"];
  }
}

export async function liberarEspacioService(numeroEspacio) {
  try {
    const espacioNum = parseInt(numeroEspacio);
    console.log(`Liberando espacio ${espacioNum}...`);
    
    if (isNaN(espacioNum) || espacioNum < 1 || espacioNum > 15) {
      console.log(`Numero de espacio invalido: ${numeroEspacio}`);
      return [null, "Numero de espacio invalido. Debe ser entre 1 y 15"];
    }
    
    const racks = await AppDataSource.query('SELECT * FROM racks LIMIT 1');
    console.log(`Bicicletero encontrado: ${racks.length > 0 ? 'Si' : 'No'}`);
    
    if (racks.length === 0) {
      console.log("Bicicletero no encontrado");
      return [null, "Bicicletero no encontrado"];
    }
    
    const rack = racks[0];
    const espacios = rack.espacios;
    
    const espacioIndex = espacios.findIndex(esp => esp.numero === espacioNum);
    
    if (espacioIndex === -1) {
      console.log(`Espacio ${espacioNum} no encontrado`);
      return [null, "Espacio no encontrado"];
    }
    
    if (espacios[espacioIndex].estado === "libre") {
      console.log(`Espacio ${espacioNum} ya esta libre`);
      return [null, "Espacio ya esta libre"];
    }
    
    espacios[espacioIndex] = {
      numero: espacioNum,
      estado: "libre",
      bicicletaId: null,
      usuarioId: null,
      horaEntrada: null
    };
    
    const nuevaCapacidad = espacios.filter(esp => esp.estado === "ocupado").length;
    console.log(`Nueva capacidad: ${nuevaCapacidad}`);
    
    await AppDataSource.query(`
      UPDATE racks 
      SET espacios = $1, "capacidadActualOcupada" = $2, "updatedAt" = CURRENT_TIMESTAMP 
      WHERE id = $3
    `, [JSON.stringify(espacios), nuevaCapacidad, rack.id]);
    
    const rackActualizado = await AppDataSource.query('SELECT * FROM racks LIMIT 1');
    console.log("Espacio liberado exitosamente");
    return [rackActualizado[0], null];
    
  } catch (error) {
    console.error("Error al liberar espacio:", error);
    return [null, "Error interno del servidor"];
  }
}

export async function getEspaciosLibresService() {
  try {
    console.log("Obteniendo espacios libres...");
    
    const racks = await AppDataSource.query('SELECT * FROM racks LIMIT 1');
    if (racks.length === 0) {
      console.error("Bicicletero no encontrado");
      return [null, "Bicicletero no encontrado"];
    }

    const rack = racks[0];
    const espaciosLibres = (rack.espacios || [])
      .filter(esp => esp.estado === "libre")
      .map(esp => esp.numero);

    console.log(`Espacios libres encontrados: ${espaciosLibres.length}`);
    return [espaciosLibres, null];
    
  } catch (error) {
    console.error("Error al obtener espacios libres:", error);
    return [null, "Error interno del servidor"];
  }
}

export async function getEstadoBicicleteroService() {
  try {
    console.log("Obteniendo estado completo del bicicletero...");
    
    const racks = await AppDataSource.query('SELECT * FROM racks LIMIT 1');
    if (racks.length === 0) {
      return [null, "Bicicletero no encontrado"];
    }

    const rack = racks[0];
    const estado = {
      totalEspacios: rack.capacidadTotal,
      espaciosOcupados: rack.capacidadActualOcupada,
      espaciosLibres: rack.capacidadTotal - rack.capacidadActualOcupada,
      porcentajeOcupacion: Math.round((rack.capacidadActualOcupada / rack.capacidadTotal) * 100),
      espacios: rack.espacios
    };

    console.log(`Estado obtenido: ${estado.espaciosOcupados}/${estado.totalEspacios} ocupados`);
    return [estado, null];
    
  } catch (error) {
    console.error("Error al obtener estado:", error);
    return [null, "Error interno del servidor"];
  }
}