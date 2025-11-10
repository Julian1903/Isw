"use strict";
import { EntitySchema } from "typeorm";

const RackSchema = new EntitySchema({
  name: "Rack",
  tableName: "racks",
  columns: {
    id: {
      type: "int",
      primary: true,
      generated: true,
    },
    nombre: {
      type: "varchar",
      length: 255,
      nullable: false,
      default: "Bicicletero UBB",
    },
    capacidadTotal: {
      type: "int",
      nullable: false,
      default: 15,
    },
    capacidadActualOcupada: {
      type: "int",
      default: 0,
    },
    ubicacion: {
      type: "varchar",
      length: 255,
      nullable: false,
      default: "Universidad del Bío-Bío",
    },
    estado: {
      type: "varchar",
      length: 50,
      default: "activo",
    },
    espacios: {
      type: "json",
      nullable: true, 
    },
    createdAt: {
      type: "timestamp with time zone",
      default: () => "CURRENT_TIMESTAMP",
      nullable: false,
    },
    updatedAt: {
      type: "timestamp with time zone",
      default: () => "CURRENT_TIMESTAMP",
      onUpdate: "CURRENT_TIMESTAMP",
      nullable: false,
    },
  },
  indices: [
    {
      name: "IDX_RACK_NOMBRE",
      columns: ["nombre"],
      unique: true,
    },
  ],
});

export default RackSchema;