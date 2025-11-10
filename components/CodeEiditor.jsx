"use client";
import { useEffect, useCallback } from "react";
import Editor from "@monaco-editor/react";
import socket from "../utils/socket";

export default function CodeEditor({ code, setCode }) {
  
  useEffect(() => {
    const handleUpdate = (data) => {
      if (data.code && data.code !== code) {
        setCode(data.code);
      }
    };

    socket.on("schema-update", handleUpdate);
    return () => socket.off("schema-update", handleUpdate);
  }, [code, setCode]);

  
  const handleChange = useCallback(
    (value) => {
      setCode(value);
      socket.emit("schema-update", { code: value });
    },
    [setCode]
  );

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] border border-gray-700 bg-gray-900 rounded-xl overflow-hidden shadow-md">
  
      <div className="flex items-center justify-between p-2 bg-gray-800 border-b border-gray-700">
        <h2 className="text-sm md:text-base font-semibold text-gray-200">
          Code Editor
        </h2>
        
      </div>

      
      <div className="flex-1 min-h-0 no-scrollbar overflow-hidden">
  
        <Editor
          height="100%"
          theme="vs-dark"
          defaultLanguage="sql"
          value={code}
        
          onChange={handleChange}
          options={{
            fontSize: 14,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            automaticLayout: true,
            wordWrap: "on",
            smoothScrolling: true,
          }}
        />
      </div>
    </div>
  );
}
