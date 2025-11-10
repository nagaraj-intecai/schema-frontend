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
        
          <div
            className="flex justify-between text-xs md:text-sm border-t border-gray-700 py-0.5 text-gray-200 items-center hover:bg-gray-800 transition-all"
            style={{ paddingLeft: `${level * 10}px` }}
          >
          
            <Handle
              type="target"
              position="left"
              id={`target-${fieldId}`}
              className="!bg-blue-400 !w-2 !h-2"
            />

           
            <div className="flex-1 flex justify-between px-2">
              <span>{field.name}</span>
              <span className="text-gray-400">{field.type}</span>
            </div>

            
            <Handle
              type="source"
              position="right"
              id={`source-${fieldId}`}
              className="!bg-green-400 !w-2 !h-2"
            />
          </div>

          {/* recursively render nested fields */}
          {field.children?.length > 0 &&
            renderFields(field.children, level + 1)}
        </div>
      );
    });

  return (
    <div className="bg-gray-900 text-white border border-gray-600 rounded-lg shadow-md p-2 min-w-[220px] overflow-hidden">
      <div className="font-semibold text-center bg-gray-800 rounded-md p-1 mb-1 text-gray-100 text-sm md:text-base">
        {data.label}
      </div>
      <div className="overflow-visible whitespace-pre-wrap">
        {renderFields(data.fields)}
      </div>
      <Handle type="target" position="top" />
      <Handle type="source" position="bottom" />
    </div>
  );
}

function parseMongoFields(body) {
  const fields = [];
  let depth = 0, buffer = "", key = "";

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
          // Simple field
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
  
  
  const lines = input.split('\n');
  let currentTable = null;
  let braceCount = 0;
  let bodyContent = '';
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    
    const tableMatch = line.match(/^create\s+table\s+(\w+)\s*\{/i);
    
    if (tableMatch) {

      if (currentTable && bodyContent) {
        const fields = parseMongoFields(bodyContent.trim());
        schemas.push({ name: currentTable, fields });
      }
      
    
      currentTable = tableMatch[1];
      bodyContent = '';
      braceCount = 1;
      
     
      const afterBrace = line.substring(line.indexOf('{') + 1);
      bodyContent += afterBrace;
      
      
      for (let char of afterBrace) {
        if (char === '{') braceCount++;
        if (char === '}') braceCount--;
      }
      
      continue;
    }
    

    if (currentTable && braceCount > 0) {
      bodyContent += '\n' + line;
      
      
      for (let char of line) {
        if (char === '{') braceCount++;
        if (char === '}') braceCount--;
      }
      
      
      if (braceCount === 0) {
        
        bodyContent = bodyContent.substring(0, bodyContent.lastIndexOf('}')).trim();
        const fields = parseMongoFields(bodyContent);
        schemas.push({ name: currentTable, fields });
        
        
        currentTable = null;
        bodyContent = '';
      }
    }
  }
  
  if (currentTable && bodyContent && braceCount === 0) {
    bodyContent = bodyContent.substring(0, bodyContent.lastIndexOf('}')).trim();
    const fields = parseMongoFields(bodyContent);
    schemas.push({ name: currentTable, fields });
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

export default function DiagramView({ code, setCode }) {
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const containerRef = useRef(null);

  const updateDiagram = useCallback(
    (inputCode) => {
      const newNodes = generateNodes(inputCode);

      setNodes((prevNodes) => {
        // keep manual positions if table names match
        const merged = newNodes.map((newNode) => {
          const oldNode = prevNodes.find((n) => n.id === newNode.id);
          return oldNode
            ? { ...newNode, position: oldNode.position }
            : newNode;
        });
        return merged;
      });

      // auto-connect logic (userid → id)
      setEdges((prevEdges) => {
        const autoEdges = [];

        const tables = newNodes.map((n) => ({
          id: n.id,
          name: n.data.label,
          fields: n.data.fields,
        }));

        for (const src of tables) {
          for (const field of src.fields) {
            if (field.name.toLowerCase() === "userid") {
              for (const target of tables) {
                if (
                  target.name !== src.name &&
                  target.fields.some((f) => f.name.toLowerCase() === "id")
                ) {
                  autoEdges.push({
                    id: `${src.name}-to-${target.name}`,
                    source: `mongo-${src.name}`,
                    target: `mongo-${target.name}`,
                    animated: true,
                    type: "smoothstep",
                    style: { stroke: "#22c55e", strokeWidth: 2 },
                  });
                }
              }
            }
          }
        }

        
        const unique = [
          ...prevEdges.filter((e) => !autoEdges.some((a) => a.id === e.id)),
          ...autoEdges,
        ];

        return unique;
      });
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
    (params) => {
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
      );

      try {
       
        const sourceHandle = params.sourceHandle?.replace("source-", "");
        const targetHandle = params.targetHandle?.replace("target-", "");

        if (sourceHandle && targetHandle) {
         
          const sourceTable = params.source.replace(/^(mongo-|sql-)/, "");
          const targetTable = params.target.replace(/^(mongo-|sql-)/, "");

          
          const srcFieldName = sourceHandle.split("-").slice(0, -1).join("-");
          const tgtFieldName = targetHandle.split("-").slice(0, -1).join("-");

          
          const connectionExpr = `\n// Connection: ${sourceTable}.${srcFieldName} -> ${targetTable}.${tgtFieldName}`;

          
          setCode((prevCode) => prevCode + connectionExpr);
          
          
          socket.emit("schema-update", { code: code + connectionExpr });
        }
      } catch (err) {
        console.error("Error creating connection expression:", err);
      }
    },
    [setEdges, setCode, code]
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
        <span className="text-xs text-gray-500">
          {nodes.length} Tables detected
        </span>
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
          style={{ overflow: "visible" }}
        >
          <Background color="#444" gap={16} />
          <Controls />
        </ReactFlow>
      </div>
    </div>
  );
}