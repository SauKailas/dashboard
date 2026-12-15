// src/app/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import type { CompanyDossier, GraphNodeData, GraphEdgeData } from "../types/supplyChain";
import { fetchCompanyDossierFromBackend } from "../lib/backendApi";
import { SupplyChainGraph } from "../components/SupplyChainGraph";

const SANDBOX_CINS = [
  { label: "Flipkart", cin: "U51109KA2012PTC066107" },
  { label: "Razorpay", cin: "U62099KA2013PLC097389" },
  { label: "Swiggy", cin: "L74110KA2013PLC096530" },
];

export default function SupplyChainPage() {
  const [backendUrl, setBackendUrl] = useState<string>("http://localhost:8080");
  const [cinInput, setCinInput] = useState<string>("U51109KA2012PTC066107");
  const [dossier, setDossier] = useState<CompanyDossier | null>(null);
  const [rawJson, setRawJson] = useState<unknown>(null);
  const [statusNote, setStatusNote] = useState<string>("Connecting to backend...");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const [maxHops, setMaxHops] = useState<number>(1);
  const [includeUnconfirmed, setIncludeUnconfirmed] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedNode, setSelectedNode] = useState<GraphNodeData | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<GraphEdgeData | null>(null);

  async function loadFromBackend(targetCin: string, targetBase: string) {
    setLoading(true);
    setErrorMsg(null);
    try {
      const result = await fetchCompanyDossierFromBackend(targetCin, targetBase);
      setDossier(result.dossier);
      setRawJson(result.rawJson);
      setStatusNote(result.statusNote);
      const focus = result.dossier.nodes.find((n) => n.kind === "focus") ?? null;
      setSelectedNode(focus);
      setSelectedEdge(null);
    } catch (err) {
      const e = err as Error & { rawJson?: unknown };
      setErrorMsg(e.message);
      setRawJson(e.rawJson ?? null);
      setStatusNote("Backend error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFromBackend(cinInput, backendUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const relatedEdges = useMemo(() => {
    if (!dossier || !selectedNode) return [];
    return dossier.edges.filter(
      (e) => e.source === selectedNode.id || e.target === selectedNode.id
    );
  }, [dossier, selectedNode]);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="border-b border-slate-800 px-4 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-semibold">
              {dossier ? `${dossier.name} (${dossier.ticker})` : "Supply-Chain & MCA Backend UI"}
            </h1>
            <p className="text-xs text-slate-400">
              {dossier ? `CIN: ${dossier.cin} · Sector: ${dossier.sector}` : "Live Spring Boot Client"} ·{" "}
              <span className="text-emerald-400">{statusNote}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="text"
              value={backendUrl}
              onChange={(e) => setBackendUrl(e.target.value)}
              placeholder="http://localhost:8080"
              className="bg-slate-900 border border-slate-700 rounded px-2.5 py-1 w-48"
            />
            <input
              type="text"
              value={cinInput}
              onChange={(e) => setCinInput(e.target.value)}
              placeholder="21-char CIN"
              className="bg-slate-900 border border-slate-700 rounded px-2.5 py-1 w-52 font-mono"
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => loadFromBackend(cinInput, backendUrl)}
              className="px-3 py-1 rounded bg-sky-600 hover:bg-sky-500 disabled:opacity-50 font-medium"
            >
              {loading ? "Loading..." : "Fetch"}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-400">Sandbox CINs:</span>
            {SANDBOX_CINS.map((item) => (
              <button
                key={item.cin}
                type="button"
                onClick={() => {
                  setCinInput(item.cin);
                  loadFromBackend(item.cin, backendUrl);
                }}
                className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 hover:border-slate-500"
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search node..."
              className="bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-slate-100"
            />
            <label className="flex items-center gap-1.5">
              <span>Hops:</span>
              <select
                value={maxHops}
                onChange={(e) => setMaxHops(Number(e.target.value))}
                className="bg-slate-900 border border-slate-700 rounded px-2 py-1"
              >
                <option value={1}>1 hop</option>
                <option value={2}>2 hops</option>
              </select>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={includeUnconfirmed}
                onChange={(e) => setIncludeUnconfirmed(e.target.checked)}
              />
              <span>Show inferred / possible</span>
            </label>
          </div>
        </div>

        {errorMsg && (
          <div className="p-2.5 rounded border border-rose-500/40 bg-rose-950/30 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4">
        <section className="lg:col-span-8 min-h-[540px]">
          {dossier ? (
            <SupplyChainGraph
              nodes={dossier.nodes}
              edges={dossier.edges}
              maxHops={maxHops}
              includeUnconfirmed={includeUnconfirmed}
              searchQuery={searchQuery}
              selectedNodeId={selectedNode?.id ?? null}
              selectedEdgeId={selectedEdge?.id ?? null}
              onSelectNode={(n) => {
                setSelectedNode(n);
                setSelectedEdge(null);
              }}
              onSelectEdge={(e) => setSelectedEdge(e)}
            />
          ) : (
            <div className="h-full flex items-center justify-center border border-slate-800 rounded-lg text-sm text-slate-400">
              {loading ? "Loading data from Spring Boot..." : "No backend graph data loaded yet."}
            </div>
          )}
        </section>

        <aside className="lg:col-span-4 space-y-3 bg-slate-900 border border-slate-800 rounded-lg p-4 text-xs">
          {selectedEdge && (
            <div className="p-3 rounded border border-amber-500/40 bg-amber-950/30 space-y-1.5">
              <div className="font-semibold text-amber-200">
                {selectedEdge.verificationStatus === "verified" ||
                selectedEdge.verificationStatus === "corroborated"
                  ? `${selectedEdge.verificationStatus.toUpperCase()} relationship`
                  : "Not confirmed — inferred/possible signal only"}
              </div>
              <p className="text-slate-300">
                Direction: {selectedEdge.direction} · Confidence: {selectedEdge.confidenceScore}/100
              </p>
              {selectedEdge.notes && <p className="text-slate-300">{selectedEdge.notes}</p>}
            </div>
          )}

          <div>
            <h2 className="text-sm font-semibold">
              {selectedNode ? selectedNode.label : "Entity Dossier"}
            </h2>
            <p className="text-slate-400 mt-0.5">
              Status: {selectedNode?.confirmed ? "Confirmed" : "Unconfirmed"}
            </p>
            {selectedNode?.notes && <p className="mt-2 text-slate-300">{selectedNode.notes}</p>}
          </div>

          <div className="border-t border-slate-800 pt-3">
            <h3 className="font-semibold mb-1.5">
              Direct Relationships ({relatedEdges.length})
            </h3>
            <ul className="space-y-1.5">
              {relatedEdges.map((edge) => (
                <li
                  key={edge.id}
                  onClick={() => setSelectedEdge(edge)}
                  className="p-2 rounded bg-slate-950 border border-slate-800 hover:border-slate-600 cursor-pointer"
                >
                  <div className="font-medium">
                    {edge.source} → {edge.target}
                  </div>
                  <div className="text-slate-400">
                    {edge.direction} · {edge.verificationStatus} ({edge.confidenceScore})
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <details className="border-t border-slate-800 pt-2">
            <summary className="cursor-pointer font-semibold">Raw Backend JSON</summary>
            <pre className="mt-2 p-2 rounded bg-slate-950 overflow-auto max-h-64 text-[11px] text-slate-300">
              {rawJson ? JSON.stringify(rawJson, null, 2) : "No payload yet"}
            </pre>
          </details>
        </aside>
      </div>
    </main>
  );
}