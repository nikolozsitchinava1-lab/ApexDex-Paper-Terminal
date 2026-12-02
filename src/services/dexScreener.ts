import { INITIAL_MOCK_TOKENS, simulateMarketTick } from '../mocks/seedData';
import { ChainId, DataSourceMode, TokenPair } from '../types/trading';

const DEX_BASE = 'https://api.dexscreener.com';

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry<unknown>>();
const profileCallTimestamps: number[] = [];
const pairCallTimestamps: number[] = [];

const SUPPORTED_CHAINS: Set<string> = new Set(['solana', 'base', 'ethereum', 'arbitrum']);

function canCallEndpoint(bucket: number[], maxPerMin: number): boolean {
  const now = Date.now();
  while (bucket.length > 0 && now - bucket[0] > 60_000) {
    bucket.shift();
  }
  return bucket.length < maxPerMin;
}

function recordCall(bucket: number[]): void {
  bucket.push(Date.now());
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 5500): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

interface RawDexPair {
  chainId?: string;
  dexId?: string;
  url?: string;
  pairAddress?: string;
  baseToken?: {
    address?: string;
    name?: string;
    symbol?: string;
  };
  priceUsd?: string;
  txns?: {
    h1?: { buys?: number; sells?: number };
    h24?: { buys?: number; sells?: number };
  };
  volume?: {
    h1?: number;
    h6?: number;
    h24?: number;
  };
  priceChange?: {
    m5?: number;
    h1?: number;
    h24?: number;
  };
  liquidity?: {
    usd?: number;
  };
  fdv?: number;
  pairCreatedAt?: number;
}

function normalizePair(raw: RawDexPair, boostedSet: Set<string>, prevMap: Map<string, TokenPair>): TokenPair | null {
  if (!raw.pairAddress || !raw.baseToken?.address || !raw.baseToken?.symbol) return null;
  const chainRaw = (raw.chainId || '').toLowerCase();
  if (!SUPPORTED_CHAINS.has(chainRaw)) return null;

  const priceUsd = Number(raw.priceUsd || 0);
  if (!Number.isFinite(priceUsd) || priceUsd <= 0) return null;

  const prev = prevMap.get(raw.pairAddress);
  const prevSpark = prev?.sparkline ?? [priceUsd * 0.985, priceUsd * 0.992, priceUsd];
  const sparkline = [...prevSpark.slice(-23), priceUsd];

  return {
    pairAddress: raw.pairAddress,
    tokenAddress: raw.baseToken.address,
    symbol: raw.baseToken.symbol.slice(0, 14),
    name: raw.baseToken.name || raw.baseToken.symbol,
    chainId: chainRaw as ChainId,
    dexId: raw.dexId || 'dex',
    priceUsd,
    priceChange5m: Number(raw.priceChange?.m5 ?? 0),
    priceChange1h: Number(raw.priceChange?.h1 ?? 0),
    priceChange24h: Number(raw.priceChange?.h24 ?? 0),
    liquidityUsd: Number(raw.liquidity?.usd ?? 0),
    volume1h: Number(raw.volume?.h1 ?? 0),
    volume6h: Number(raw.volume?.h6 ?? 0),
    volume24h: Number(raw.volume?.h24 ?? 0),
    txns1hBuys: Number(raw.txns?.h1?.buys ?? 0),
    txns1hSells: Number(raw.txns?.h1?.sells ?? 0),
    txns24hBuys: Number(raw.txns?.h24?.buys ?? 0),
    txns24hSells: Number(raw.txns?.h24?.sells ?? 0),
    fdvUsd: Number(raw.fdv ?? 0),
    pairCreatedAt: Number(raw.pairCreatedAt ?? Date.now() - 3600_000),
    url: raw.url || `https://dexscreener.com/${chainRaw}/${raw.pairAddress}`,
    boosted: boostedSet.has(raw.baseToken.address.toLowerCase()),
    sparkline,
  };
}

export interface MarketFetchResult {
  tokens: TokenPair[];
  dataSource: DataSourceMode;
  note?: string;
}

/**
 * Fetches live candidate pairs from DexScreener with caching, throttling, and batching.
 * Falls back cleanly to the bundled mock dataset with simulated random-walk prices on error/rate limit.
 */
export async function fetchMarketCandidates(
  currentTokens: TokenPair[],
  extraTokenAddresses: string[] = []
): Promise<MarketFetchResult> {
  const now = Date.now();
  const prevMap = new Map<string, TokenPair>(
    (currentTokens.length > 0 ? currentTokens : INITIAL_MOCK_TOKENS).map((t) => [t.pairAddress, t])
  );

  try {
    // 1. Fetch latest profiles & boosts (cached 45s, throttled <= 40 req/min)
    let boostedAddresses: string[] = [];
    let profileAddresses: string[] = [];

    const cachedDiscovery = cache.get('discovery') as CacheEntry<{
      boosted: string[];
      profiles: string[];
    }> | undefined;

    if (cachedDiscovery && cachedDiscovery.expiresAt > now) {
      boostedAddresses = cachedDiscovery.data.boosted;
      profileAddresses = cachedDiscovery.data.profiles;
    } else if (canCallEndpoint(profileCallTimestamps, 40)) {
      recordCall(profileCallTimestamps);
      const [boostRes, profileRes] = await Promise.allSettled([
        fetchJsonWithTimeout<Array<{ chainId?: string; tokenAddress?: string }>>(
          `${DEX_BASE}/token-boosts/latest/v1`
        ),
        fetchJsonWithTimeout<Array<{ chainId?: string; tokenAddress?: string }>>(
          `${DEX_BASE}/token-profiles/latest/v1`
        ),
      ]);

      if (boostRes.status === 'fulfilled' && Array.isArray(boostRes.value)) {
        boostedAddresses = boostRes.value
          .filter((item) => item.tokenAddress && SUPPORTED_CHAINS.has((item.chainId || '').toLowerCase()))
          .slice(0, 18)
          .map((item) => item.tokenAddress!);
      }
      if (profileRes.status === 'fulfilled' && Array.isArray(profileRes.value)) {
        profileAddresses = profileRes.value
          .filter((item) => item.tokenAddress && SUPPORTED_CHAINS.has((item.chainId || '').toLowerCase()))
          .slice(0, 14)
          .map((item) => item.tokenAddress!);
      }

      if (boostedAddresses.length > 0 || profileAddresses.length > 0) {
        cache.set('discovery', {
          data: { boosted: boostedAddresses, profiles: profileAddresses },
          expiresAt: now + 45_000,
        });
      }
    }

    const boostedSet = new Set(boostedAddresses.map((a) => a.toLowerCase()));

    // Combine discovery addresses + extra held position addresses + popular anchor tokens
    const anchorAddresses = [
      'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', // BONK
      'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm', // WIF
      '7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr', // POPCAT
      'HeLp6NuQkmYB4pYWo2zYs22mESHXPQYzXbB8n4V98jwC', // AI16Z
      '0x6982508145454ce325ddbe47a25d4ec3d2311933', // PEPE
      '0x532f27101965dd16442e59d40670faf5ebb142e4', // BRETT
    ];

    const uniqueAddresses = Array.from(
      new Set([...extraTokenAddresses, ...boostedAddresses, ...profileAddresses, ...anchorAddresses])
    ).slice(0, 28);

    // 2. Check cached pairs response (12s TTL)
    const pairCacheKey = `pairs:${uniqueAddresses.slice(0, 8).join(',')}`;
    const cachedPairs = cache.get(pairCacheKey) as CacheEntry<TokenPair[]> | undefined;
    if (cachedPairs && cachedPairs.expiresAt > now) {
      return { tokens: cachedPairs.data, dataSource: 'live' };
    }

    if (!canCallEndpoint(pairCallTimestamps, 180)) {
      throw new Error('Client throttle limit reached');
    }

    recordCall(pairCallTimestamps);

    // Batch fetch up to 28 token addresses in one request
    const batchData = await fetchJsonWithTimeout<{ pairs?: RawDexPair[] }>(
      `${DEX_BASE}/latest/dex/tokens/${uniqueAddresses.join(',')}`
    );

    const rawPairs = Array.isArray(batchData?.pairs) ? batchData.pairs : [];

    // Deduplicate by tokenAddress keeping highest liquidity pair per token
    const bestPairByToken = new Map<string, TokenPair>();
    for (const raw of rawPairs) {
      const normalized = normalizePair(raw, boostedSet, prevMap);
      if (!normalized) continue;
      const key = `${normalized.chainId}:${normalized.tokenAddress.toLowerCase()}`;
      const existing = bestPairByToken.get(key);
      if (!existing || normalized.liquidityUsd > existing.liquidityUsd) {
        bestPairByToken.set(key, normalized);
      }
    }

    const liveList = Array.from(bestPairByToken.values())
      .sort((a, b) => b.volume1h - a.volume1h)
      .slice(0, 30);

    if (liveList.length >= 6) {
      cache.set(pairCacheKey, { data: liveList, expiresAt: now + 12_000 });
      return { tokens: liveList, dataSource: 'live' };
    }

    // Also try search endpoint as backup before falling back to mock
    recordCall(pairCallTimestamps);
    const searchData = await fetchJsonWithTimeout<{ pairs?: RawDexPair[] }>(
      `${DEX_BASE}/latest/dex/search?q=SOL`
    );
    const searchPairs = Array.isArray(searchData?.pairs) ? searchData.pairs : [];
    for (const raw of searchPairs) {
      const normalized = normalizePair(raw, boostedSet, prevMap);
      if (!normalized) continue;
      const key = `${normalized.chainId}:${normalized.tokenAddress.toLowerCase()}`;
      if (!bestPairByToken.has(key)) {
        bestPairByToken.set(key, normalized);
      }
    }

    const combined = Array.from(bestPairByToken.values())
      .sort((a, b) => b.volume1h - a.volume1h)
      .slice(0, 30);

    if (combined.length >= 4) {
      cache.set(pairCacheKey, { data: combined, expiresAt: now + 12_000 });
      return { tokens: combined, dataSource: 'live' };
    }

    throw new Error('Insufficient live pairs returned');
  } catch (err) {
    // Graceful fallback to simulated realistic market ticks
    const base = currentTokens.length > 0 ? currentTokens : INITIAL_MOCK_TOKENS;
    const simulated = simulateMarketTick(base);
    return {
      tokens: simulated,
      dataSource: 'demo',
      note: err instanceof Error ? err.message : 'Using simulated replay feed',
    };
  }
}
