"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import {
  ReactFlow,
  Handle,
  Background,
  Controls,
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import socket from "../utils/socket";


function TableNode({ id, data }) {
  const renderFields = (fields, level = 0) =>
    fields.map((field, i) => {
      const fieldId = `${id}-${field.name}-${i}`;
      return (
        <div key={fieldId} className="relative">
          {/* field row */}
          <div
            className="flex justify-between text-xs md:text-sm border-t border-gray-700 py-0.5 text-gray-200 items-center hover:bg-gray-800 transition-all"
            style={{ paddingLeft: `${level * 10}px` }}
          >
            {/* left connection handle */}
            <Handle
              type="target"
              position="left"
              id={`target-${fieldId}`}
              className="!bg-blue-400 !w-2 !h-2"
            />

            {/* field name and type */}
            <div className="flex-1 flex justify-between px-2">
              <span>{field.name}</span>
              <span className="text-gray-400">{field.type}</span>
            </div>

            {/* right connection handle */}
            <Handle
              type="source"
              position="right"
              id={`source-${fieldId}`}
              className="!bg-green-400 !w-2 !h-2"
            />
          </div>

          {/* recursively render nested fields */}
          {field.children?.length > 0 && renderFields(field.children, level + 1)}
        </div>
      );
    });

  return (
    <div className="bg-gray-900 text-white border border-gray-600 rounded-lg shadow-md p-2 min-w-[220px] overflow-hidden">
      <div className="font-semibold text-center bg-gray-800 rounded-md p-1 mb-1 text-gray-100 text-sm md:text-base">
        {data.label}
      </div>
      <div className="max-h-[300px] overflow-y-auto pr-1">{renderFields(data.fields)}</div>
      <Handle type="target" position="top" />
      <Handle type="source" position="bottom" />
    </div>
  );
}


function parseMongoFields(body) {
  const fields = [];
  let depth = 0,
    buffer = "",
    key = "";
  for (let i = 0; i < body.length; i++) {
    const char = body[i];
    if (char === ":" && depth === 0 && !key) {
      key = buffer.trim();
      buffer = "";
      continue;
    }
    if (char === "{") depth++;
    if (char === "}") depth--;
    buffer += char;
    if ((char === "," && depth === 0) || i === body.length - 1) {
      const trimmed = buffer.replace(/^[,\s]+|[,\s]+$/g, "");
      if (key) {
        const value = trimmed.replace(/,$/, "").trim();
        if (value.startsWith("{") && value.endsWith("}")) {
          fields.push({
            name: key,
            type: "Object",
            children: parseMongoFields(value.slice(1, -1)),
          });
        } else if (value.startsWith("[") && value.endsWith("]")) {
          const inner = value.slice(1, -1).trim();
          if (inner.startsWith("{")) {
            fields.push({
              name: key,
              type: "Array<Object>",
              children: parseMongoFields(inner.slice(1, -1)),
            });
          } else {
            fields.push({
              name: key,
              type: `Array<${inner.replace("Schema.Types.", "")}>`,
              children: [],
            });
          }
        } else {
          fields.push({
            name: key,
            type: value.replace("Schema.Types.", ""),
            children: [],
          });
        }
        key = "";
        buffer = "";
      }
    }
  }
  return fields;
}

function parseMongoSchema(input) {
  const schemas = [];
const regex = /create\s+table\s+(\w+)\s*\{([\s\S]*?)\}(?=$|\s*create\s+table)/gi;

  let match;
  while ((match = regex.exec(input)) !== null) {
    const name = match[1];
    const body = match[2];
    const fields = parseMongoFields(body.slice(1, -1));
    schemas.push({ name, fields });
  }
  return schemas;
}

function parseSQLTables(input) {
  const tables = [];
  const regex = /CREATE\s+TABLE\s+(\w+)\s*\(([\s\S]*?)\);/gi;
  let match;
  while ((match = regex.exec(input)) !== null) {
    const tableName = match[1];
    const fields = [];
    const fieldRegex = /(\w+)\s+([A-Z0-9()]+)/gi;
    let field;
    while ((field = fieldRegex.exec(match[2])) !== null) {
      if (!["PRIMARY", "FOREIGN", "KEY"].includes(field[1].toUpperCase())) {
        fields.push({ name: field[1], type: field[2], children: [] });
      }
    }
    tables.push({ name: tableName, fields });
  }
  return tables;
}

/* ----------------------------
   ⚙️ NODE GENERATOR
---------------------------- */
function generateNodes(input) {
  const sql = parseSQLTables(input);
  const mongo = parseMongoSchema(input);
  const nodes = [];

  sql.forEach((t, i) =>
    nodes.push({
      id: `sql-${t.name}`,
      type: "tableNode",
      position: { x: 280 * i, y: 100 },
      data: { label: t.name, fields: t.fields },
    })
  );

  mongo.forEach((m, i) =>
    nodes.push({
      id: `mongo-${m.name}`,
      type: "tableNode",
      position: { x: 280 * i, y: 400 },
      data: { label: m.name, fields: m.fields },
    })
  );

  return nodes;
}

/* ----------------------------
   🎨 MAIN DIAGRAM VIEW
---------------------------- */
export default function DiagramView({ code }) {
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const containerRef = useRef(null);

  const updateDiagram = useCallback(
    (inputCode) => {
      const newNodes = generateNodes(inputCode);
      setNodes(newNodes);
      setEdges([]);
    },
    [setNodes, setEdges]
  );

  useEffect(() => {
    const timeout = setTimeout(() => updateDiagram(code), 600);
    return () => clearTimeout(timeout);
  }, [code, updateDiagram]);

  useEffect(() => {
    socket.on("schema-update", (data) => {
      if (data.code) updateDiagram(data.code);
    });
    return () => socket.off("schema-update");
  }, [updateDiagram]);

  const onConnect = useCallback(
    (params) =>
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            animated: true,
            type: "smoothstep",
            style: { strokeWidth: 2 },
          },
          eds
        )
      ),
    []
  );

  const onNodesChange = useCallback(
    (changes) => setNodes((nds) => applyNodeChanges(changes, nds)),
    []
  );

  const onEdgesChange = useCallback(
    (changes) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );

  return (
    <div
      ref={containerRef}
      className="relative h-[80vh] md:h-[85vh] w-full border border-gray-700 rounded-xl bg-gray-950 overflow-hidden flex flex-col transition-all"
    >
      <div className="p-2 md:p-3 bg-gray-900 border-b border-gray-800 text-gray-300 text-sm md:text-base flex justify-between items-center">
        <span className="font-semibold">Visual Schema Diagram</span>
        <span className="text-xs text-gray-500">{nodes.length} Tables detected</span>
      </div>

      <div className="flex-1 min-h-0">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={{ tableNode: TableNode }}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          panOnDrag
          nodesDraggable
          zoomOnScroll
          elementsSelectable
          fitView
        >
          <Background color="#444" gap={16} />
          <Controls />
        </ReactFlow>
      </div>
    </div>
  );
}
