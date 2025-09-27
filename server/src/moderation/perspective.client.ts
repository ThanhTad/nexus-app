import { google } from 'googleapis';
import {
  PerspectiveAnalyzeRequest,
  PerspectiveAnalyzeResponse,
} from '../types/perspective';

interface PerspectiveClientAPI {
  comments: {
    analyze: (options: {
      requestBody: PerspectiveAnalyzeRequest;
    }) => Promise<{ data: PerspectiveAnalyzeResponse }>;
  };
}

interface GoogleWithCommentAnalyzer {
  commentanalyzer: (options: {
    version: string;
    auth: string;
  }) => PerspectiveClientAPI;
}

export class PerspectiveClient {
  private client: PerspectiveClientAPI;

  constructor(apiKey: string) {
    this.client = (
      google as unknown as GoogleWithCommentAnalyzer
    ).commentanalyzer({
      version: 'v1alpha1',
      auth: apiKey,
    });
  }

  async analyze(
    request: PerspectiveAnalyzeRequest,
  ): Promise<PerspectiveAnalyzeResponse> {
    const response = await this.client.comments.analyze({
      requestBody: request,
    });
    return response.data;
  }
}
