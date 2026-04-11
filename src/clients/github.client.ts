import { env } from '../config/env';
import { BadRequestError, NotFoundError, RateLimitError } from '../shared/errors/app-error';

const GITHUB_API_BASE_URL = 'https://api.github.com';
const REPOSITORY_FULL_NAME_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

type GithubRepositoryApiResponse = {
  id: number;
  full_name: string;
};

type GithubReleaseApiResponse = {
  tag_name: string;
  name: string;
  html_url: string;
};

export type GithubRepository = {
  id: number;
  fullName: string;
};

export type GithubRelease = {
  tagName: string;
  name: string;
  htmlUrl: string;
};

export class GithubClient {
  constructor(
    private readonly baseUrl: string = GITHUB_API_BASE_URL,
    private readonly token?: string,
  ) {}

  async getRepository(fullName: string): Promise<GithubRepository> {
    const normalizedFullName = this.normalizeRepositoryFullName(fullName);
    const response = await this.request(`/repos/${normalizedFullName}`);

    if (response.status === 404) {
      throw new NotFoundError('GitHub repository not found');
    }

    if (!response.ok) {
      throw new BadRequestError(`GitHub API error: ${response.status}`);
    }

    const data = (await response.json()) as GithubRepositoryApiResponse;

    return {
      id: data.id,
      fullName: data.full_name,
    };
  }

  async getLatestRelease(fullName: string): Promise<GithubRelease | null> {
    const normalizedFullName = this.normalizeRepositoryFullName(fullName);
    const response = await this.request(`/repos/${normalizedFullName}/releases/latest`);

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error(`GitHub API request failed with status ${response.status}`);
    }

    const data = (await response.json()) as GithubReleaseApiResponse;

    return {
      tagName: data.tag_name,
      name: data.name,
      htmlUrl: data.html_url,
    };
  }

  private async request(path: string): Promise<Response> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method: 'GET',
      headers: this.buildHeaders(),
    });

    this.throwIfRateLimited(response);

    return response;
  }

  private buildHeaders(): HeadersInit {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'release-subscription-api',
      'X-GitHub-Api-Version': '2022-11-28',
    };

    const token = this.token ?? env.GITHUB_TOKEN;

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    return headers;
  }

  private normalizeRepositoryFullName(fullName: string): string {
    const normalizedFullName = fullName.trim().toLowerCase();

    if (!REPOSITORY_FULL_NAME_PATTERN.test(normalizedFullName)) {
      throw new BadRequestError('Invalid repository format. Expected owner/repo');
    }

    return normalizedFullName;
  }

  private throwIfRateLimited(response: Response): void {
    const remaining = response.headers.get('x-ratelimit-remaining');
    const retryAfter = this.getRetryAfter(response);

    if (response.status === 429 || remaining === '0') {
      throw new RateLimitError(
        'GitHub API rate limit exceeded. Please try again later.',
        retryAfter,
      );
    }
  }

  private getRetryAfter(response: Response): number | undefined {
    const retryAfterHeader = response.headers.get('retry-after');

    if (retryAfterHeader) {
      const retryAfterSeconds = Number(retryAfterHeader);

      if (Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0) {
        return retryAfterSeconds;
      }
    }

    const rateLimitReset = response.headers.get('x-ratelimit-reset');

    if (!rateLimitReset) {
      return undefined;
    }

    const resetAtUnixSeconds = Number(rateLimitReset);

    if (!Number.isFinite(resetAtUnixSeconds) || resetAtUnixSeconds <= 0) {
      return undefined;
    }

    const secondsUntilReset = Math.ceil(resetAtUnixSeconds - Date.now() / 1000);

    return secondsUntilReset > 0 ? secondsUntilReset : undefined;
  }
}
