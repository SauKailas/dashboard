import type {
    CompanyDossier,
    EdgeDirection,
    GraphEdgeData,
    GraphNodeData,
    VerificationStatus,
} from "../types/supplyChain";

const runtimeProcess = (
  globalThis as { process?: { env?: Record<string, string | undefined> } }
).process;

const DEFAULT_BASE_URL =
  runtimeProcess?.env?.NEXT_PUBLIC_BACKEND_URL ??
  runtimeProcess?.env?.VITE_BACKEND_URL ??
  "http://localhost:8080";

  export async function fetchCompanyDossierFromBackend(
  cin: string,
  baseUrl: string = DEFAULT_BASE_URL
): Promise<BackendFetchResult> {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const cleanCin = encodeURIComponent(cin.trim().toUpperCase());
  const primaryUrl = `${cleanBase}/api/mca/companies/${cleanCin}`;
  const fallbackUrl = `${cleanBase}/api/companies/${cleanCin}/network`;

  async function requestJson(url: string) {
    const res = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    const text = await res.text();
    let parsed: unknown = text;
    try {
      parsed = JSON.parse(text);
    } catch {
      // keep raw string when response is plain text
    }

    return { res, parsed, url };
  }

  let current = await requestJson(primaryUrl);
  if (!current.res.ok && (current.res.status === 404 || current.res.status === 405)) {
    current = await requestJson(fallbackUrl);
  }

  if (current.res.ok) {
    return {
      dossier: normalizePayloadToDossier(cin.trim().toUpperCase(), current.parsed),
      sourceUrl: current.url,
      rawJson: current.parsed,
      statusNote: `Connected (${current.res.status}) via ${current.url}`,
    };
  }

  throw Object.assign(
    new Error(`HTTP ${current.res.status} from ${current.url}`),
    { rawJson: current.parsed }
  );
}

export interface BackendFetchResult {
  dossier: CompanyDossier;
  sourceUrl: string;
  rawJson: unknown;
  statusNote: string;
}

function inferDirection(raw: Record<string, unknown>): EdgeDirection {
  const val = String(raw.direction ?? raw.type ?? "downstream").toLowerCase();
  if (val.includes("up") || val.includes("suppl")) return "upstream";
  if (val.includes("log") || val.includes("port") || val.includes("ship")) return "logistics";
  if (val.includes("part") || val.includes("jv")) return "partner";
  if (val.includes("own") || val.includes("sub") || val.includes("parent")) return "ownership";
  return "downstream";
}

function inferVerification(raw: Record<string, unknown>): VerificationStatus {
  const val = String(raw.verificationStatus ?? raw.verification_status ?? "verified").toLowerCase();
  if (val.includes("corrob")) return "corroborated";
  if (val.includes("infer")) return "inferred";
  if (val.includes("poss")) return "possible";
  return "verified";
}

function asRecord(val: unknown): Record<string, unknown> {
  return val && typeof val === "object" ? (val as Record<string, unknown>) : {};
}

function normalizePayloadToDossier(
  cin: string,
  payload: unknown
): CompanyDossier {
  const root = asRecord(payload);
  const data = asRecord(root.data ?? root);
  const masterData = asRecord(data.masterData);
  const commonData = asRecord(masterData.commonData);
  const companyData = asRecord(masterData.companyData);

  const resolvedCin = String(
    commonData.ucin ??
      data.cin ??
      data.CIN ??
      companyData.CIN ??
      cin
  );

  const companyName = String(
    commonData.company_name ??
      data.company ??
      data.companyName ??
      companyData.company ??
      `Entity (${resolvedCin})`
  );

  const sector = String(
    commonData.nic_primary_description ??
      companyData.companySubcategory ??
      data.sector ??
      "MCA Filing"
  );

  const statusText = String(
    commonData.status ?? companyData.llpStatus ?? data.status ?? ""
  );

  const focusNode: GraphNodeData = {
    id: resolvedCin,
    label: companyName,
    kind: "focus",
    confirmed: true,
    hop: 0,
    laneX: 0,
    tierY: 0,
    cinOrIdentifier: resolvedCin,
    sector,
    notes: statusText ? `MCA Status: ${statusText}` : undefined,
  };

  const nodes: GraphNodeData[] = [focusNode];
  const edges: GraphEdgeData[] = [];

  const rawNodes = Array.isArray(data.nodes) ? data.nodes : [];
  rawNodes.forEach((item, idx) => {
    const r = asRecord(item);
    if (!item || typeof item !== "object") return;
    const id = String(r.id ?? `node-${idx}`);
    if (id === focusNode.id) return;
    const status = inferVerification(r);
    const confirmed = status === "verified" || status === "corroborated";
    nodes.push({
      id,
      label: String(r.label ?? r.name ?? id),
      caption: typeof r.caption === "string" ? r.caption : undefined,
      kind: (r.kind as GraphNodeData["kind"]) ?? "company",
      confirmed,
      hop: Number(r.hop ?? 1),
      laneX: Number(r.laneX ?? r.lane_x ?? 1),
      tierY: Number(r.tierY ?? r.tier_y ?? 0),
      notes: typeof r.notes === "string" ? r.notes : undefined,
    });
  });

  const rawEdges = Array.isArray(data.edges) ? data.edges : [];
  rawEdges.forEach((item, idx) => {
    if (!item || typeof item !== "object") return;
    const r = asRecord(item);
    const source = String(r.source ?? r.from ?? focusNode.id);
    const target = String(r.target ?? r.to ?? focusNode.id);
    edges.push({
      id: String(r.id ?? `edge-${idx}`),
      source,
      target,
      direction: inferDirection(r),
      verificationStatus: inferVerification(r),
      confidenceScore: Number(r.confidenceScore ?? r.confidence_score ?? 85),
      stakePercent: r.stakePercent !== undefined ? Number(r.stakePercent) : undefined,
      quantityText: typeof r.quantityText === "string" ? r.quantityText : undefined,
      validPeriod: typeof r.validPeriod === "string" ? r.validPeriod : undefined,
      notes: typeof r.notes === "string" ? r.notes : undefined,
    });
  });

  // Map MCA directorData into ownership-tier nodes above the focus entity
  const directorData = Array.isArray(masterData.directorData)
    ? masterData.directorData
    : Array.isArray(data.directors)
      ? data.directors
      : [];

  directorData.forEach((item, idx) => {
    if (!item || typeof item !== "object") return;
    const dir = asRecord(item);
    const din = String(dir.DIN ?? dir.din ?? dir.id ?? `dir-${idx}`);
    const fullName = [dir.FirstName, dir.MiddleName, dir.LastName]
      .filter((part): part is string => typeof part === "string" && part.trim().length > 0)
      .join(" ")
      .trim();
    const label = fullName || String(dir.name ?? `DIN ${din}`);
    const roles = Array.isArray(dir.MCAUserRole) ? dir.MCAUserRole : [];
    const activeRole = roles
      .map((roleItem) => asRecord(roleItem))
      .find((roleObj) => !roleObj.cessationDate);
    const designation = String(
      activeRole?.designation ?? dir.designation ?? "MCA Director"
    );

    const nodeId = `dir-${din}`;
    nodes.push({
      id: nodeId,
      label,
      caption: `DIN ${din}`,
      kind: "company",
      confirmed: true,
      hop: 1,
      laneX: 0,
      tierY: -1,
      notes: `${designation}${dir.dateOfAppointment ? ` · Appointed ${dir.dateOfAppointment}` : ""}`,
    });
    edges.push({
      id: `e-dir-${din}-${idx}`,
      source: nodeId,
      target: focusNode.id,
      direction: "ownership",
      verificationStatus: "verified",
      confidenceScore: 95,
      notes: designation,
    });
  });

  // Map MCA indexChargesData into upstream/charge nodes when no explicit edges exist
  const chargesData = Array.isArray(masterData.indexChargesData)
    ? masterData.indexChargesData
    : [];

  if (rawEdges.length === 0) {
    chargesData.forEach((item, idx) => {
      if (!item || typeof item !== "object") return;
      const ch = asRecord(item);
      const chargeId = String(ch.chargeId ?? `charge-${idx}`);
      const holder = String(ch.chName ?? `Charge ${chargeId}`);
      const chargeStatus = String(ch.chargeStatus ?? "Unknown");
      const nodeId = `charge-${chargeId}`;

      nodes.push({
        id: nodeId,
        label: holder,
        caption: `Charge · ${chargeStatus}`,
        kind: "company",
        confirmed: chargeStatus.toLowerCase() === "open",
        hop: 1,
        laneX: -1,
        tierY: 0,
        notes: `Charge ID ${chargeId} · Created ${ch.dateOfCreation ?? "N/A"}${
          ch.amount ? ` · Amount ${ch.amount}` : ""
        }`,
      });
      edges.push({
        id: `e-charge-${chargeId}-${idx}`,
        source: nodeId,
        target: focusNode.id,
        direction: "upstream",
        verificationStatus: "verified",
        confidenceScore: 90,
        notes: `Status: ${chargeStatus}`,
      });
    });
  }

  return {
    id: resolvedCin,
    name: companyName,
    cin: resolvedCin,
    ticker: String(data.ticker ?? resolvedCin),
    sector,
    nodes,
    edges,
    boardRoles: [],
    creditRatings: [],
    metrics: [],
    peers: [],
  };
}