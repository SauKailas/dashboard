import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  CompanyDossier,
  GraphEdgeData,
  GraphNodeData,
} from "./types/supplyChain";
import { fetchCompanyDossierFromBackend } from "./lib/backendApi";
import { SupplyChainGraph } from "./components/SupplyChainGraph";

const SANDBOX_CINS = [
  {
    label: "Flipkart Internet Pvt Ltd",
    cin: "U51109KA2012PTC066107",
  },
  {
    label: "Razorpay Software Pvt Ltd",
    cin: "U62099KA2013PLC097389",
  },
  {
    label: "Bundl Technologies (Swiggy)",
    cin: "L74110KA2013PLC096530",
  },
];

const CUSTOM_CIN_VALUE = "__CUSTOM__";

export function App() {
  const [backendUrl, setBackendUrl] = useState<string>("");
  const [cinInput, setCinInput] = useState<string>("U51109KA2012PTC066107");
  const [dossier, setDossier] = useState<CompanyDossier | null>(null);
  const [rawJson, setRawJson] = useState<unknown>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const [maxHops, setMaxHops] = useState<number>(1);
  const [includeUnconfirmed, setIncludeUnconfirmed] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedNode, setSelectedNode] = useState<GraphNodeData | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<GraphEdgeData | null>(null);

  const isPresetCin = SANDBOX_CINS.some(
    (item) => item.cin.toUpperCase() === cinInput.trim().toUpperCase()
  );

  const loadFromBackend = useCallback(
    async (targetCin: string, targetBase: string) => {
      const normalizedCin = targetCin.trim().toUpperCase();
      if (!normalizedCin) {
        setErrorMsg("Please select or enter a valid 21-character CIN.");
        return;
      }

      setLoading(true);
      setErrorMsg(null);
      try {
        const result = await fetchCompanyDossierFromBackend(
          normalizedCin,
          targetBase
        );
        setDossier(result.dossier);
        setRawJson(result.rawJson);
        const focus =
          result.dossier.nodes.find((n) => n.kind === "focus") ??
          result.dossier.nodes[0] ??
          null;
        setSelectedNode(focus);
        setSelectedEdge(null);
      } catch (err) {
        const e = err as Error & { rawJson?: unknown };
        setErrorMsg(e.message);
        setRawJson(e.rawJson ?? null);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    loadFromBackend(cinInput, backendUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const nodeLabelById = useMemo(() => {
    const map = new Map<string, string>();
    if (!dossier) return map;
    for (const node of dossier.nodes) {
      map.set(node.id, node.label);
    }
    return map;
  }, [dossier]);

  const relatedEdges = useMemo(() => {
    if (!dossier || !selectedNode) return [];
    return dossier.edges.filter(
      (e) => e.source === selectedNode.id || e.target === selectedNode.id
    );
  }, [dossier, selectedNode]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans antialiased">
      {/* Top Bar & Controls */}
      <header className="sticky top-0 z-20 bg-slate-950/95 backdrop-blur border-b border-slate-800/90 px-5 py-3.5 space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h1 className="text-base sm:text-lg font-semibold tracking-tight text-white truncate">
              {dossier
                ? `${dossier.name} (${dossier.cin})`
                : "Corporate & Supply-Chain Intelligence"}
            </h1>

            <p className="text-xs text-slate-400 truncate">
              {dossier ? (
                <>
                  <span className="font-mono text-slate-300">{dossier.cin}</span>
                  <span className="mx-2 text-slate-600">·</span>
                  <span>Sector: {dossier.sector}</span>
                </>
              ) : (
                "Select a company to load MCA filing details"
              )}
            </p>
          </div>

          {/* CIN Dropdown + Custom CIN + Backend Base + Fetch */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="sr-only" htmlFor="cin-select">
              Select Company
            </label>
            <select
              id="cin-select"
              value={isPresetCin ? cinInput.toUpperCase() : CUSTOM_CIN_VALUE}
              onChange={(e) => {
                const val = e.target.value;
                if (val === CUSTOM_CIN_VALUE) {
                  setCinInput("");
                  return;
                }
                setCinInput(val);
                loadFromBackend(val, backendUrl);
              }}
              className="h-8 rounded-md bg-slate-900 border border-slate-700/90 px-2.5 text-slate-100 focus:outline-none focus:border-sky-500"
            >
              {SANDBOX_CINS.map((item) => (
                <option key={item.cin} value={item.cin}>
                  {item.label}
                </option>
              ))}
              <option value={CUSTOM_CIN_VALUE}>Custom CIN...</option>
            </select>

            <input
              type="text"
              value={cinInput}
              onChange={(e) => setCinInput(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  loadFromBackend(cinInput, backendUrl);
                }
              }}
              placeholder="21-char CIN"
              aria-label="CIN input"
              className="h-8 w-52 rounded-md bg-slate-900 border border-slate-700/90 px-2.5 font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
            />

            <input
              type="text"
              value={backendUrl}
              onChange={(e) => setBackendUrl(e.target.value)}
              placeholder="Base URL (empty = proxy)"
              aria-label="Backend base URL"
              className="h-8 w-44 rounded-md bg-slate-900 border border-slate-700/90 px-2.5 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
            />

            <button
              type="button"
              disabled={loading}
              onClick={() => loadFromBackend(cinInput, backendUrl)}
              className="h-8 px-3.5 rounded-md bg-sky-600 hover:bg-sky-500 active:bg-sky-700 disabled:opacity-50 text-white font-medium transition-colors cursor-pointer"
            >
              {loading ? "Fetching..." : "Fetch"}
            </button>
          </div>
        </div>

        {/* Graph Filter Bar */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-800/70 text-xs">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter directors, banks, entities..."
            aria-label="Filter graph nodes"
            className="h-8 w-56 rounded-md bg-slate-900 border border-slate-700/90 px-2.5 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
          />

          <label className="flex items-center gap-1.5 text-slate-300">
            <span className="text-slate-400">Depth:</span>
            <select
              value={maxHops}
              onChange={(e) => setMaxHops(Number(e.target.value))}
              className="h-8 rounded-md bg-slate-900 border border-slate-700/90 px-2 text-slate-100 focus:outline-none focus:border-sky-500"
            >
              <option value={1}>1 hop</option>
              <option value={2}>2 hops</option>
            </select>
          </label>

          <label className="flex items-center gap-2 h-8 px-2.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeUnconfirmed}
              onChange={(e) => setIncludeUnconfirmed(e.target.checked)}
              className="rounded border-slate-600 bg-slate-800 text-sky-500 focus:ring-sky-500"
            />
            <span>Show inferred / possible</span>
          </label>
        </div>

        {errorMsg && (
          <div className="rounded-md border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}
      </header>

      {/* Main Split Workspace */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 sm:p-5 min-h-0">
        <section className="lg:col-span-8 min-h-[560px] flex flex-col">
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
            <div className="flex-1 flex items-center justify-center rounded-lg border border-slate-800 bg-slate-900/50 text-sm text-slate-400">
              {loading
                ? "Loading company dossier..."
                : "No company data loaded yet."}
            </div>
          )}
        </section>

        {/* Inspector Drawer */}
        <aside className="lg:col-span-4 flex flex-col gap-4 rounded-lg border border-slate-800 bg-slate-900/80 p-4 text-xs overflow-y-auto max-h-[calc(100vh-140px)]">
          {selectedEdge && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-950/30 p-3 space-y-1.5">
              <div className="font-semibold text-amber-200">
                {selectedEdge.verificationStatus === "verified" ||
                selectedEdge.verificationStatus === "corroborated"
                  ? "Confirmed relationship"
                  : "Inferred / possible relationship"}
              </div>
              {selectedEdge.notes && (
                <p className="text-slate-300 leading-relaxed">
                  {selectedEdge.notes}
                </p>
              )}
            </div>
          )}

          {/* Selected Node Summary */}
          <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-3.5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-sm font-semibold text-white leading-snug">
                {selectedNode ? selectedNode.label : "Entity Dossier"}
              </h2>
              {selectedNode && (
                <span
                  className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-medium border ${
                    selectedNode.confirmed
                      ? "bg-emerald-950/70 text-emerald-300 border-emerald-800/60"
                      : "bg-slate-900 text-slate-400 border-slate-700"
                  }`}
                >
                  {selectedNode.confirmed ? "Confirmed" : "Unconfirmed"}
                </span>
              )}
            </div>

            {selectedNode?.caption && (
              <p className="font-mono text-[11px] text-sky-400">
                {selectedNode.caption}
              </p>
            )}

            {selectedNode?.notes && (
              <p className="text-slate-300 leading-relaxed pt-1 border-t border-slate-800/80">
                {selectedNode.notes}
              </p>
            )}
          </div>

          {/* Direct Relationships List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-200">
                Direct Relationships ({relatedEdges.length})
              </h3>
              {selectedEdge && (
                <button
                  type="button"
                  onClick={() => setSelectedEdge(null)}
                  className="text-[11px] text-sky-400 hover:underline cursor-pointer"
                >
                  Clear selection
                </button>
              )}
            </div>

            {relatedEdges.length === 0 ? (
              <p className="rounded-md border border-slate-800/80 bg-slate-950/50 p-3 text-slate-400">
                No direct relationships found for this entity.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {relatedEdges.map((edge) => {
                  const isActive = edge.id === selectedEdge?.id;
                  const sourceLabel = nodeLabelById.get(edge.source) ?? edge.source;
                  const targetLabel = nodeLabelById.get(edge.target) ?? edge.target;

                  return (
                    <li
                      key={edge.id}
                      onClick={() => setSelectedEdge(edge)}
                      className={`rounded-md border p-2.5 transition-colors cursor-pointer ${
                        isActive
                          ? "bg-sky-950/40 border-sky-500/70"
                          : "bg-slate-950/80 border-slate-800 hover:border-slate-600"
                      }`}
                    >
                      <div className="font-medium text-slate-100 leading-snug">
                        {sourceLabel} → {targetLabel}
                      </div>
                      {edge.notes && (
                        <div className="mt-1 text-[11px] text-slate-400">
                          {edge.notes}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Raw Payload Accordion */}
          <details className="rounded-lg border border-slate-800 bg-slate-950/80 p-3">
            <summary className="cursor-pointer font-semibold text-slate-200 select-none">
              Raw Backend JSON
            </summary>
            <pre className="mt-2.5 p-2.5 rounded bg-slate-900 border border-slate-800 overflow-auto max-h-64 text-[11px] text-slate-300 leading-relaxed">
              {rawJson ? JSON.stringify(rawJson, null, 2) : "No payload yet"}
            </pre>
          </details>
        </aside>
      </main>
    </div>
  );
}

export default App;