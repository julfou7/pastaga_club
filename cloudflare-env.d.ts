declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    SALON?: DurableObjectNamespace;
    BUCKET?: R2Bucket;
  }
}
