// server/src/types/perspective.ts
export interface PerspectiveAnalyzeRequest {
  comment: { text: string };
  requestedAttributes: Record<string, object>;
  languages?: string[];
}

export interface AttributeScore {
  summaryScore?: { value?: number };
}

export interface PerspectiveAnalyzeRequest {
  comment: { text: string };
  requestedAttributes: Record<string, object>;
  languages?: string[];
}

export interface PerspectiveAnalyzeResponse {
  attributeScores?: {
    TOXICITY?: AttributeScore;
    SEVERE_TOXICITY?: AttributeScore;
    INSULT?: AttributeScore;
    THREAT?: AttributeScore;
    [key: string]: AttributeScore | undefined;
  };
}

export interface PerspectiveCommentAnalyzer {
  comments: {
    analyze(params: {
      requestBody: PerspectiveAnalyzeRequest;
    }): Promise<{ data: PerspectiveAnalyzeResponse }>;
  };
}
