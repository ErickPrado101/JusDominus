// Cache simples em memória com TTL
const store = new Map();

function setCache(key, value, ttlMs = 60_000) {
  const expiresAt = Date.now() + ttlMs;
  store.set(key, { value, expiresAt });
}

function getCache(key) {
  const item = store.get(key);
  if (!item) return null;
  if (Date.now() > item.expiresAt) {
    store.delete(key);
    return null;
  }
  return item.value;
}

function cacheMiddleware(ttlMs = 60_000) {
  return (req, res, next) => {
    const key = req.originalUrl;
    const cached = getCache(key);
    if (cached) {
      return res.json(cached);
    }
    const json = res.json.bind(res);
    res.json = (data) => {
      setCache(key, data, ttlMs);
      return json(data);
    };
    next();
  };
}

module.exports = {
  cacheMiddleware,
  setCache,
  getCache,
};



