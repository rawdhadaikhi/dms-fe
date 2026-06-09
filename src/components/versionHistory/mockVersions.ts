// ─────────────────────────────────────────────────────────────────────────────
// components/VersionHistory/mockData.ts
// Static fixtures used during development and in unit tests.
// Remove / tree-shake in production builds.
// ─────────────────────────────────────────────────────────────────────────────

import type { DocumentVersion, DiffLine } from "../../types/versionHistory";

export const MOCK_DIFF: DiffLine[] = [
  { type: "unchanged",    content: "NovaTech Solutions SARL",         lineNumber: 1 },
  { type: "unchanged",    content: "Contrat de création",             lineNumber: 2 },
  { type: "deletion",     content: "Capital social: 200 000 euros",   lineNumber: 3 },
  { type: "addition",     content: "Capital social: 300 000 euros",   lineNumber: 3 },
  { type: "unchanged",    content: "Divisé en 3 000 parts sociales",  lineNumber: 4 },
  { type: "deletion",     content: "Durée: 50 ans",                   lineNumber: 5 },
  { type: "addition",     content: "Durée: 99 ans",                   lineNumber: 5 },
  { type: "unchanged",    content: "Siège social: Paris, France",     lineNumber: 6 },
  { type: "modification", content: "Gérant: Pierre Dubois (6 ans)",   lineNumber: 7 },
  { type: "unchanged",    content: "Date de constitution: 3 mars 2026", lineNumber: 8 },
];

export const MOCK_VERSIONS: DocumentVersion[] = [
  {
    id: "v6",
    versionNumber: "1.4",
    label: "Version finale",
    timestamp: new Date("2026-05-22T20:52:00"),
    author: { name: "Raoudha Ben Ali", email: "raoudha@gmail.com", initials: "RA", color: "blue" },
    summary: "Corrections mineures et mise en forme finale",
    isCurrent: true,
    isAutoSave: false,
    changeCount: { additions: 2, deletions: 1, modifications: 3 },
    diff: MOCK_DIFF,
  },
  {
    id: "v5",
    versionNumber: "1.3",
    timestamp: new Date("2026-05-22T18:15:00"),
    author: { name: "Raoudha Ben Ali", email: "raoudha@gmail.com", initials: "RA", color: "blue" },
    summary: "Mise à jour du capital social",
    isCurrent: false,
    isAutoSave: false,
    changeCount: { additions: 4, deletions: 2, modifications: 1 },
    diff: MOCK_DIFF,
  },
  {
    id: "v4",
    versionNumber: "1.2",
    timestamp: new Date("2026-05-22T14:30:00"),
    author: { name: "Karim Benali", email: "k.benali@novatech.fr", initials: "KB", color: "purple" },
    summary: "Ajout des clauses de confidentialité",
    isCurrent: false,
    isAutoSave: true,
    changeCount: { additions: 12, deletions: 0, modifications: 2 },
    diff: MOCK_DIFF,
  },
  {
    id: "v3",
    versionNumber: "1.1",
    timestamp: new Date("2026-05-21T16:45:00"),
    author: { name: "Marie Lefèvre", email: "m.lefevre@novatech.fr", initials: "ML", color: "green" },
    summary: "Révision des conditions générales",
    isCurrent: false,
    isAutoSave: false,
    changeCount: { additions: 6, deletions: 4, modifications: 8 },
    diff: MOCK_DIFF,
  },
  {
    id: "v2",
    versionNumber: "1.0",
    label: "Version initiale",
    timestamp: new Date("2026-05-20T10:00:00"),
    author: { name: "Pierre Dubois", email: "p.dubois@novatech.fr", initials: "PD", color: "orange" },
    summary: "Création du document",
    isCurrent: false,
    isAutoSave: false,
    changeCount: { additions: 48, deletions: 0, modifications: 0 },
    diff: MOCK_DIFF,
  },
];