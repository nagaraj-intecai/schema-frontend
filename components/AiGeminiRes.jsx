"use client";
import { useState } from "react";
import { askAI, askGemini } from "../utils/api";
import { MessageSquare, X, Send } from "lucide-react";
import socket from "../utils/socket";

export default function AiGeminiRes() {
  const [query, setQuery] = useState("");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  
  const handleAsk = async (type) => {
    if (!query.trim()) return alert("Please enter a prompt");
    setLoading(true);
    setResponse("Thinking...");

    try {
      const reply = type === "ai" ? await askAI(query) : await askGemini(query);
      setResponse(String(reply || "No response received."));
    } catch (err) {
      setResponse("Error: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  
  const extractExecutableCode = (text) => {
    if (!text) return "";

   
    const blockMatch = text.match(/```[a-zA-Z]*\n([\s\S]*?)```/);
    if (blockMatch) return blockMatch[1].trim();

    
    const createMatch = text.match(/create\s+table\s+\w+\s*\{[\s\S]*?\}/i);
    if (createMatch) return createMatch[0].trim();

    
    const schemaMatch = text.match(/new\s+mongoose\.Schema\s*\([\s\S]*?\)/i);
    if (schemaMatch) return schemaMatch[0].trim();

    // 4️⃣ Otherwise, just return code-looking lines
    const likelyCode = text
      .split("\n")
      .filter((line) =>
        /[{();}=]/.test(line) || line.trim().startsWith("create table")
      )
      .join("\n");
    return likelyCode.trim();
  };

  const sendToEditor = () => {
  if (!response) return alert("No AI code to send!");

  
  const codeBlocks = response.match(/```[\s\S]*?```/g);
  
  if (codeBlocks && codeBlocks.length > 0) {
    
    const extractedCode = codeBlocks
      .map(block => block.replace(/```[a-zA-Z]*\n?|\n?```/g, "").trim())
      .join("\n\n");

    setCode(extractedCode);
    socket.emit("schema-update", { code: extractedCode });
  } else {
    alert("No valid code block found in AI response!");
  }
};


  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-5 right-5 z-50 p-4 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg md:hidden"
      >
        <MessageSquare size={22} />
      </button>

      <div
        className={`fixed top-0 right-0 h-full w-80 bg-gray-900 border-l border-gray-700 shadow-xl transform transition-transform duration-300 ease-in-out z-40 flex flex-col ${
          isOpen ? "translate-x-0" : "translate-x-full"
        } md:relative md:translate-x-0 md:w-full md:border-none md:shadow-none`}
      >
        <div className="flex items-center justify-between p-4 border-b border-gray-700 bg-gray-950">
          <h2 className="text-lg font-semibold text-white">AI Assistant</h2>
          <button
            onClick={() => setIsOpen(false)}
            className="text-gray-400 hover:text-white md:hidden"
          >
            <X size={22} />
          </button>
        </div>

        
        <div className="p-3 flex flex-col gap-2">
          <input
            type="text"
            placeholder="Ask AI to generate schema..."
            className="px-3 py-2 bg-gray-800 text-white rounded-md outline-none w-full"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="flex gap-2">
            <button
              onClick={() => handleAsk("ai")}
              disabled={loading}
              className="flex-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition disabled:opacity-60"
            >
              {loading ? "Thinking..." : "Ask AI"}
            </button>
            <button
              onClick={() => handleAsk("gemini")}
              disabled={loading}
              className="flex-1 px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-md transition disabled:opacity-60"
            >
              {loading ? "Thinking..." : "Ask Gemini"}
            </button>
          </div>

         
          <button
            onClick={sendToEditor}
            className="flex items-center justify-center gap-2 px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md mt-2 transition"
          >
            <Send size={16} />
            Send Clean Code to Editor
          </button>
        </div>

        
        {response && (
          <div className="flex-1 overflow-y-auto bg-gray-950 text-gray-200 p-4 border-t border-gray-800">
            <strong>AI Response:</strong>
            <pre className="mt-2 text-sm whitespace-pre-wrap font-mono">
              {response}
            </pre>
          </div>
        )}
      </div>
    </>
  );
}
