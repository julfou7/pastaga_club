declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    SALON?: DurableObjectNamespace;
    HALL?: DurableObjectNamespace;
    BUCKET?: R2Bucket;
  }
}
