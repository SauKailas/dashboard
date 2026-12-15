export type NodeKind = "focus" | "company" | "facility" | "segment";
export type EdgeDirection =
  | "upstream"
  | "downstream"
  | "logistics"
  | "partner"
  | "ownership";
export type VerificationStatus =
  | "verified"
  | "corroborated"
  | "inferred"
  | "possible";

export interface EvidenceItem {
  sourceType: string;
  title: string;
  publisher: string;
  url: string;
  publishedDate: string;
}

export interface GraphNodeData {
  id: string;
  label: string;
  caption?: string;
  kind: NodeKind;
  confirmed: boolean;
  hop: number;
  laneX: number;
  tierY: number;
  cinOrIdentifier?: string;
  sector?: string;
  notes?: string;
  evidences?: EvidenceItem[];
}

export interface GraphEdgeData {
  id: string;
  source: string;
  target: string;
  direction: EdgeDirection;
  verificationStatus: VerificationStatus;
  confidenceScore: number;
  isForeign?: boolean;
  stakePercent?: number;
  quantityText?: string;
  validPeriod?: string;
  notes?: string;
  evidences?: EvidenceItem[];
}

export interface BoardRoleItem {
  person: string;
  din: string;
  title: string;
  isCurrent: boolean;
  tenure: string;
  alsoServesAt: string[];
}

export interface CreditRatingItem {
  agency: string;
  grade: string;
  outlook: string;
  scale: "Domestic" | "International";
  rationale: string;
}

export interface MetricObservationItem {
  metricType: string;
  segment: string;
  value: string;
  periodLabel: string;
}

export interface PeerCompanyItem {
  name: string;
  cinOrTicker: string;
  notes: string;
}

export interface CompanyDossier {
  id: string;
  name: string;
  cin: string;
  ticker: string;
  sector: string;
  nodes: GraphNodeData[];
  edges: GraphEdgeData[];
  boardRoles: BoardRoleItem[];
  creditRatings: CreditRatingItem[];
  metrics: MetricObservationItem[];
  peers: PeerCompanyItem[];
}