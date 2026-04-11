import { ScannerService } from './scanner.service';

const DEFAULT_SCANNER_INTERVAL_MS = 5 * 60 * 1000;

export class ScannerJob {
  private intervalId?: NodeJS.Timeout;
  private isRunning = false;

  constructor(
    private readonly scannerService = new ScannerService(),
    private readonly intervalMs: number = DEFAULT_SCANNER_INTERVAL_MS,
  ) {}

  start(): void {
    if (this.intervalId) {
      return;
    }

    void this.runSafely();

    this.intervalId = setInterval(() => {
      void this.runSafely();
    }, this.intervalMs);
  }

  stop(): void {
    if (!this.intervalId) {
      return;
    }

    clearInterval(this.intervalId);
    this.intervalId = undefined;
  }

  private async runSafely(): Promise<void> {
    if (this.isRunning) {
      return;
    }

    this.isRunning = true;

    try {
      await this.scannerService.run();
    } catch (error: unknown) {
      console.error('[scanner] Scanner job failed', error);
    } finally {
      this.isRunning = false;
    }
  }
}

export const scannerJob = new ScannerJob();
