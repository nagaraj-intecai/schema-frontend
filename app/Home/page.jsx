"use client";
import dynamic from "next/dynamic";
import { useState, useEffect } from "react";
import CodeEditor from "../../components/CodeEiditor";
import socket from "../../utils/socket";
import { Button } from "@/components/ui/button";
import AiGeminiRes from "../../components/AiGeminiRes";

const DiagramView = dynamic(() => import("@/components/DiagramView"), {
  ssr: false,
});

export default function Home1() {
  const [code, setCode] = useState("");
  const [tableName, setTableName] = useState("");
  const [showAI, setShowAI] = useState(false);

  const handleSaveSchema = async () => {
    if (!code.trim()) return alert("Enter some schema code!");

    const token = localStorage.getItem("token");
    if (!token) {
      alert("You must login first!");
      return (window.location.href = "/login");
    }

    try {
      const res = await fetch("http://localhost:5000/api/schema/save", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ tableName, code, fields: [] }),
      });

      const data = await res.json();

      if (data.success) {
        alert(`Schema saved successfully!`);
      } else if (res.status === 401 || res.status === 403) {
        alert("Session expired. Please log in again.");
        localStorage.removeItem("token");
        window.location.href = "/login";
      } else {
        alert(`${data.message}`);
      }
    } catch (err) {
      alert("Error saving schema: " + err.message);
    }
  };

  const handleExportJson = () => {
    const schemaData = { tableName, code, date: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(schemaData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${tableName || "schema"}.json`;
    link.click();
  };

  const handleExportPdf = async () => {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF();

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text(`Schema: ${tableName || "Untitled"}`, 10, 20);

    doc.setFont("courier", "normal");
    doc.setFontSize(12);
    const codeLines = code.split("\n");
    let y = 40;
    codeLines.forEach((line) => {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      doc.text(line, 10, y);
      y += 8;
    });

    doc.save(`${tableName || "schema"}.pdf`);
  };

  useEffect(() => {
    socket.on("manual-connection", (data) => {
      if (data.connectionExpr) {
        setCode((prev) => `${prev ? prev + "\n" : ""}${data.connectionExpr}`);
      }
    });

    return () => socket.off("manual-connection");
  }, [setCode]);

  return (
    <div className="flex h-screen overflow-hidden">
      <div
        className={`transition-all duration-300 bg-gray-900 text-white flex flex-col ${
          showAI ? "w-72 sm:w-80" : "w-0 sm:w-12"
        }`}
      >
        <div className="flex items-center justify-between p-2 bg-gray-800">
          <button
            className="bg-gray-700 hover:bg-gray-600 rounded p-1 text-xs sm:text-sm"
            onClick={() => setShowAI(!showAI)}
          >
            {showAI ? "←" : "→"}
          </button>
          {showAI && <span className="font-semibold hidden sm:block">AI</span>}
        </div>

        {showAI && (
          <div className="flex-1 overflow-y-auto p-3">
            <AiGeminiRes setCode={setCode} />
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="flex flex-col lg:grid lg:grid-cols-2 gap-6 h-full">
          <div className="flex flex-col gap-2 min-h-[50vh]">
            <div className="flex justify-between items-center">
              <h1 className="text-xl sm:text-2xl font-semibold">
                Schema Builder
              </h1>

              <button
                className="lg:hidden bg-gray-800 text-white px-3 py-1 rounded-md text-sm"
                onClick={() => setShowAI(!showAI)}
              >
                {showAI ? "Hide AI" : "Show AI"}
              </button>
            </div>

            <p className="text-gray-600 mb-2 text-sm sm:text-base">
              Enter your schema code (SQL or MongoDB):
            </p>

            <div className="flex-1 border mt-3 rounded-lg min-h-[300px] overflow-hidden no-scrollbar">
              <CodeEditor code={code} setCode={setCode} />
            </div>
          </div>

          <div className="flex flex-col min-h-[50vh]">
            <h2 className="text-xl sm:text-2xl font-semibold mb-2">
              Visual Diagram
            </h2>

            <div className="flex flex-wrap gap-2 sm:gap-3 mb-2">
              <input
                type="text"
                value={tableName}
                onChange={(e) => setTableName(e.target.value)}
                placeholder="Enter Table Name"
                className="border p-2 rounded-md flex-1 min-w-[140px]"
              />
              <Button variant="outline" size="sm" onClick={handleSaveSchema}>
                Save
              </Button>
              <Button variant="destructive" size="sm" onClick={handleExportPdf}>
                PDF
              </Button>
              <Button variant="outline" size="sm" onClick={handleExportJson}>
                JSON
              </Button>
            </div>

            <div className="flex-1 border rounded-lg overflow-hidden">
              {/* THIS IS THE FIX: Pass setCode prop here */}
              <DiagramView code={code} setCode={setCode} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}