import { api } from "./api.services";
import type { SearchResponse, SearchResult, SearchChunk } from "../types/smartSearch";

// ── Backend response types ────────────────────────────────────────────────────

interface BackendChunk {
  score:       number;
  chunk_text:  string;
  doc_id:      string;
  title:       string;
  language:    string;
  author:      string;
  department:  string;
  date:        string;
  chunk_index: number;
}

interface BackendSearchResponse {
  query:         string;
  total_results: number;
  results:       BackendChunk[];
}

// ── Mapper: backend → frontend ────────────────────────────────────────────────

function mapChunk(chunk: BackendChunk, index: number): SearchChunk {
    return {
      id:           `${chunk.doc_id}_${chunk.chunk_index}`,
      snippet:      chunk.chunk_text,
      page:         chunk.chunk_index + 1,   // ← human readable (1-based)
      section:      `§${chunk.chunk_index + 1}`,
      sectionTitle: chunk.title || "Document",
    };
  }

  function groupByDocument(chunks: BackendChunk[]): SearchResult[] {
    const grouped = new Map<string, BackendChunk[]>();
  
    for (const chunk of chunks) {
      if (!grouped.has(chunk.doc_id)) {
        grouped.set(chunk.doc_id, []);
      }
      grouped.get(chunk.doc_id)!.push(chunk);
    }
  
    return Array.from(grouped.entries()).map(([_docId, docChunks]) => {
      const sorted = [...docChunks].sort((a, b) => b.score - a.score);
      const top    = sorted[0];
  
      return {
        documentId:     top.doc_id,
        documentName:   top.title  || "Untitled",    // ← use title
        documentType:   top.department || "document",
        language:       top.language || "en",
        fileSize:       "",
        uploadedAt:     top.date || "",
        relevanceScore: Math.round(top.score * 100),
        topChunk:       mapChunk(top, 0),
        allChunks:      sorted.map((c, i) => mapChunk(c, i)),
      };
    });
  }
// ── Service ────────────────────────────────────────────────────────────────────

export const semanticSearch = async (query: string): Promise<SearchResponse> => {
  const { data } = await api.post<BackendSearchResponse>("/search", { query });

  const results = groupByDocument(data.results);

  // Sort by best relevance score
  results.sort((a, b) => b.relevanceScore - a.relevanceScore);

  return {
    query:       data.query,
    results,
    totalChunks: data.total_results,
  };
};