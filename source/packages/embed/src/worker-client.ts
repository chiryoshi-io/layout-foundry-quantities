// Starts an element's worker and matches replies to requests by requestId.
//
// A module worker must come from the page's own origin. When the script is served from the same origin
// (the recommended set-up, see README.md) the worker file next to it is used directly. When the script
// comes from another origin (for example a CDN), a one-line same-origin blob worker imports the real
// worker file instead; that needs the CDN to send Access-Control-Allow-Origin.

export function resolveWorkerUrl(fileName: string, scriptUrl: string, override: string | null): URL {
  return new URL(override ?? `./${fileName}`, override ? document.baseURI : scriptUrl);
}

export function startWorker(url: URL, name: string): Worker {
  if (url.origin === location.origin) return new Worker(url, { type: "module", name });
  const shim = new Blob([`import ${JSON.stringify(url.href)};`], { type: "text/javascript" });
  const shimUrl = URL.createObjectURL(shim);
  try {
    return new Worker(shimUrl, { type: "module", name });
  } finally {
    // The worker has its own copy of the source once started.
    setTimeout(() => URL.revokeObjectURL(shimUrl), 10_000);
  }
}

// Omit that keeps each member of a union separate.
type WithoutId<T> = T extends unknown ? Omit<T, "requestId"> : never;

interface Reply {
  type: string;
  requestId: number;
  message?: string;
}

export class WorkerClient<Req extends { requestId: number }, Res extends Reply> {
  private next = 1;
  private waiting = new Map<number, { resolve: (r: Res) => void; reject: (e: Error) => void }>();
  readonly ready: Promise<void>;

  constructor(private worker: Worker) {
    let markReady!: () => void;
    let fail!: (e: Error) => void;
    this.ready = new Promise<void>((resolve, reject) => {
      markReady = resolve;
      fail = reject;
    });
    worker.onmessage = ({ data }: MessageEvent<Res>) => {
      if (data.type === "ready") return markReady();
      const entry = this.waiting.get(data.requestId);
      if (!entry) return;
      this.waiting.delete(data.requestId);
      if (data.type === "error") entry.reject(new Error(data.message ?? "Something went wrong."));
      else entry.resolve(data);
    };
    worker.onerror = (event) => {
      event.preventDefault();
      const error = new Error("The layout tool could not start in this browser.");
      fail(error);
      for (const entry of this.waiting.values()) entry.reject(error);
      this.waiting.clear();
    };
  }

  // Sends a request (requestId is filled in) and waits for the matching reply.
  request<T extends Res = Res>(message: WithoutId<Req>, transfer: Transferable[] = []): Promise<T> {
    const requestId = this.next++;
    return new Promise<T>((resolve, reject) => {
      this.waiting.set(requestId, { resolve: resolve as (r: Res) => void, reject });
      this.worker.postMessage({ ...message, requestId }, transfer);
    });
  }

  terminate() {
    this.worker.terminate();
    for (const entry of this.waiting.values()) entry.reject(new Error("The layout tool was closed."));
    this.waiting.clear();
  }
}
