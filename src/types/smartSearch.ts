export interface SearchChunk {
    id: string;
    snippet: string;
    page: number;
    section: string;      // e.g. "§4.2"
    sectionTitle: string; // e.g. "Résiliation"
  }
  
  export interface SearchResult {
    documentId: string;
    documentName: string;
    documentType: string;
    language: string;
    fileSize: string;
    uploadedAt: string;
    relevanceScore: number; // 0–100
    topChunk: SearchChunk;  // highest-scoring chunk shown in the list
    allChunks: SearchChunk[]; // all matching chunks — shown in the detail panel
  }
  
  export interface SearchResponse {
    results: SearchResult[];
    totalChunks: number;
    query: string;
  }