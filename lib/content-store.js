const key = "kiyomi-gummy:published-content:v1";
const publishScript = [
 "local current = redis.call('GET', KEYS[1])",
 "local revision = 0",
 "if current then revision = cjson.decode(current).revision end",
 "if revision ~= tonumber(ARGV[1]) then return 0 end",
 "redis.call('SET', KEYS[1], ARGV[2])",
 "return 1"
].join("\n");

function getContentStore() {
 const pairs = [
  [process.env.UPSTASH_REDIS_REST_URL, process.env.UPSTASH_REDIS_REST_TOKEN],
  [process.env.KV_REST_API_URL, process.env.KV_REST_API_TOKEN]
 ];
 const pair = pairs.find(([url, token]) => url && token);
 if (!pair) return null;
 const [url, token] = pair;
 if (new URL(url).protocol !== "https:") throw new Error("Redis requires HTTPS.");

 async function command(args) {
  const response = await fetch(url, {
   method: "POST",
   headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
   body: JSON.stringify(args),
   signal: AbortSignal.timeout(4500),
   redirect: "error"
  });
  if (!response.ok) throw new Error("Storage request failed.");
  const body = await response.json();
  if (body.error || !Object.hasOwn(body, "result")) throw new Error("Storage response invalid.");
  return body.result;
 }

 return {
  async read() {
   const value = await command(["GET", key]);
   return value === null ? null : JSON.parse(value);
  },
  async publish(expectedRevision, content) {
   const record = { revision: expectedRevision + 1, publishedAt: new Date().toISOString(), content };
   const written = await command(["EVAL", publishScript, 1, key, expectedRevision, JSON.stringify(record)]);
   return written === 1 ? record : null;
  }
 };
}

module.exports = { getContentStore };
