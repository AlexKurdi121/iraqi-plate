"use client";

import React, { useState, useRef, useEffect } from "react";
import { GoogleGenAI } from "@google/genai";
import { Upload, Car, ShieldCheck, Loader2, RefreshCw } from "lucide-react";

// --- CONFIG ---
const API_KEY = process.env.NEXT_PUBLIC_GEMINI_API_KEY as string;
// Initialize the Unified Client
const client = new GoogleGenAI({ apiKey: API_KEY });

const CITY_MAP: Record<string, string> = {
  "11": "Baghdad", "21": "Sulaymaniyah", "22": "Erbil", "23": "Halabja", 
  "24": "Duhok", "25": "Kirkuk", "26": "Nineveh", "27": "Saladin", 
  "28": "Anbar", "29": "Babylon", "30": "Diyala",
};

export default function IraqANPR() {
  const [image, setImage] = useState<string | null>(null);
  const [result, setResult] = useState<string>("PLATE: -- -- -----");
  const [status, setStatus] = useState<string>("System: Ready");
  const [loading, setLoading] = useState(false);
  const [retryAfter, setRetryAfter] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Countdown timer for Rate Limits (429 errors)
  useEffect(() => {
    if (retryAfter && retryAfter > 0) {
      const timer = setTimeout(() => setRetryAfter(retryAfter - 1), 1000);
      return () => clearTimeout(timer);
    } else if (retryAfter === 0) {
      setRetryAfter(null);
      setStatus("Ready");
    }
  }, [retryAfter]);

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve((reader.result as string).split(",")[1]);
      reader.onerror = (error) => reject(error);
    });
  };

  const processImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || retryAfter) return;

    setImage(URL.createObjectURL(file));
    setLoading(true);
    setStatus("AI Scanning...");
    setResult("READING...");

    try {
      const base64Data = await fileToBase64(file);

      // --- UNIFIED SDK SYNTAX (2026) ---
      const response = await client.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          {
            parts: [
              { text: `Identify the Iraqi Unified License Plate. 
                        Format: [City Code] [Letter] [Numbers]. 
                        Reference: 11:Baghdad, 21:Sulaymaniyah, 22:Erbil, etc.
                        Return only: City: [Code] ([Name]) | Letter: [X] | Numbers: [0000]` },
              { inlineData: { mimeType: file.type, data: base64Data } }
            ]
          }
        ]
      });

      // In @google/genai, .text is a property, not a function
      setResult(response.text || "No Plate Detected");
      setStatus("Scan Complete");

    } catch (error: any) {
      console.error("API Error:", error);
      // Handle the Quota Exceeded error
      if (error.message?.includes("429") || error.status === 429) {
        setRetryAfter(60);
        setStatus("Quota Reached");
        setResult("WAIT 60 SECONDS");
      } else {
        setStatus("Error: Try Again");
        setResult("SCAN FAILED");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#050505] text-white font-sans selection:bg-blue-500/30">
      {/* Sidebar */}
      <aside className="w-72 bg-[#0d0d0d] border-r border-white/5 flex flex-col p-8">
        <div className="flex items-center space-x-3 mb-10">
          <div className="p-2 bg-blue-600 rounded-lg shadow-lg shadow-blue-600/20">
            <Car size={24} />
          </div>
          <h1 className="text-sm font-black uppercase tracking-widest text-blue-400">Iraq ANPR</h1>
        </div>

        <button
          disabled={loading || !!retryAfter}
          onClick={() => fileInputRef.current?.click()}
          className={`flex items-center justify-center space-x-3 w-full py-4 rounded-xl font-bold transition-all 
            ${retryAfter ? 'bg-red-500/20 text-red-500 border border-red-500/30' : 'bg-blue-600 hover:bg-blue-500 shadow-xl shadow-blue-600/10'}`}
        >
          {retryAfter ? <RefreshCw className="animate-spin" size={18}/> : <Upload size={18} />}
          <span>{retryAfter ? `RETRY IN ${retryAfter}S` : "LOAD PLATE"}</span>
        </button>

        <input type="file" ref={fileInputRef} onChange={processImage} className="hidden" accept="image/*" />

        <div className="mt-auto pt-6 border-t border-white/5">
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${loading ? "bg-yellow-500 animate-pulse" : "bg-green-500"}`} />
            <span className="text-[10px] uppercase tracking-widest text-gray-500">{status}</span>
          </div>
        </div>
      </aside>

      {/* Main Container */}
      <main className="flex-1 p-12 flex flex-col">
        <header className="mb-10 flex justify-between items-center">
          <div>
            <h2 className="text-3xl font-bold">Vehicle Intelligence</h2>
            <p className="text-gray-500 text-sm">Real-time Iraqi Unified Plate Parsing</p>
          </div>
          <div className="flex items-center space-x-2 px-4 py-2 bg-white/5 rounded-full border border-white/10 text-[10px] text-gray-400 font-bold uppercase tracking-widest">
            <ShieldCheck size={12} className="text-blue-500" />
            <span>Alex D. Mekhail System</span>
          </div>
        </header>

        {/* Image Preview Box */}
        <div className="flex-1 relative bg-[#0d0d0d] border border-white/5 rounded-[2rem] overflow-hidden flex items-center justify-center mb-8 shadow-inner">
          {image ? (
            <img src={image} alt="Plate Preview" className="max-w-[85%] max-h-[85%] object-contain rounded-lg" />
          ) : (
            <div className="text-gray-700 text-center">
               <Car size={48} className="mx-auto mb-4 opacity-10" />
               <p className="text-sm font-medium opacity-20 uppercase tracking-widest">Awaiting Image Input</p>
            </div>
          )}

          {loading && (
            <div className="absolute inset-0 bg-black/60 backdrop-blur-md flex flex-col items-center justify-center">
              <Loader2 className="animate-spin text-blue-500 mb-4" size={40} />
              <p className="text-xs font-bold tracking-[0.2em] text-white">EXTRACTING DATA...</p>
            </div>
          )}
        </div>

        {/* Results Block */}
        <section className="bg-gradient-to-b from-[#111] to-[#0a0a0a] border border-white/5 rounded-[2rem] p-10 flex flex-col items-center shadow-2xl">
          <h3 className="text-blue-500 text-[10px] font-black uppercase tracking-[0.3em] mb-4">OCR Recognition Result</h3>
          <div className="text-3xl md:text-5xl font-mono font-bold tracking-tight text-center">
            {result}
          </div>
        </section>
      </main>
    </div>
  );
}