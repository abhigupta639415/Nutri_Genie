const axios = require('axios');
const MealImage = require('../models/MealImage');

const PEXELS_SEARCH_URL = 'https://api.pexels.com/v1/search';

// Fast in-memory cache: key -> { candidates: string[], alts: string[], source: string }
const memoryCache = new Map();

// Skip photos whose alt text suggests a person/portrait rather than a dish
const PERSON_WORD_RE =
  /\b(woman|women|man|men|girl|girls|boy|boys|person|people|portrait|face|model|hair|smiling|smile|hand|hands|selfie|headshot|lady|male|female|human|chef|cook)\b/i;

const UNIT_WORDS_RE =
  /\b(g|gm|gms|gram|grams|kg|ml|l|tbsp|tsp|cup|cups|bowl|bowls|piece|pieces|pcs|pc|slice|slices|oz|lb|small|medium|large|serving|servings|plate|plates)\b/gi;

/**
 * Strips quantities, parentheticals, numbers, and side dishes ("with ...", "& ...", etc.)
 * so "Besan Chilla (2 pcs) with Grated Paneer & Green Chutney" -> "besan chilla".
 */
const cleanDishName = (raw = '') => {
  if (!raw || typeof raw !== 'string') return '';

  let name = raw.toLowerCase();

  // Remove parenthetical notes like (150g), (2 bowls)
  name = name.replace(/\([^)]*\)/g, ' ');

  // Keep only the main dish before accompaniments/separators
  name = name.split(/\b(?:served\s+with|topped\s+with|garnished\s+with|paired\s+with|with|w\/|and|plus)\b|[&+,|/+]/i)[0] || '';

  // Remove numbers (including decimals/fractions like 1/2, 1.5)
  name = name.replace(/\b\d+(?:[./-]\d+)?\b/g, ' ');

  // Remove common unit/portion words
  name = name.replace(UNIT_WORDS_RE, ' ');

  // Strip non-alphanumeric punctuation except spaces & hyphens
  name = name.replace(/[^a-z\s-]/g, ' ');

  // Collapse whitespace
  return name.replace(/\s+/g, ' ').trim();
};

const pickCandidate = (candidates, { index = 0, excludeSet = new Set() } = {}) => {
  if (!Array.isArray(candidates) || candidates.length === 0) return null;

  // Prefer the first non-excluded candidate starting from index
  for (let i = index; i < candidates.length; i += 1) {
    if (!excludeSet.has(candidates[i])) {
      return candidates[i];
    }
  }
  // Wrap around before index if needed
  for (let i = 0; i < index && i < candidates.length; i += 1) {
    if (!excludeSet.has(candidates[i])) {
      return candidates[i];
    }
  }
  return null;
};

/**
 * @desc    Search a real food photo for a dish name via Pexels API (cached in memory + MongoDB)
 * @route   GET /api/diet/meal-image?name=<dish name>&index=<n>&exclude=<csv urls>
 * @access  Private
 */
const getMealImage = async (req, res) => {
  try {
    const rawName = String(req.query.name || '').trim();
    const cleanName = cleanDishName(rawName);

    if (!cleanName) {
      return res.json({ url: null });
    }

    const index = Math.max(0, parseInt(req.query.index, 10) || 0);
    const excludeParam = String(req.query.exclude || '').trim();
    const excludeSet = new Set(
      excludeParam ? excludeParam.split(',').map((u) => u.trim()).filter(Boolean) : []
    );

    // 1. Check in-memory cache
    if (memoryCache.has(cleanName)) {
      const cached = memoryCache.get(cleanName);
      const url = pickCandidate(cached.candidates, { index, excludeSet });
      return res.json({
        url,
        source: url ? cached.source : null,
        cached: true,
        query: cleanName,
      });
    }

    // 2. Check MongoDB cache
    try {
      const dbCached = await MealImage.findOne({ key: cleanName }).lean();
      if (dbCached && dbCached.url) {
        const candidates =
          Array.isArray(dbCached.candidates) && dbCached.candidates.length > 0
            ? dbCached.candidates
            : [dbCached.url];
        memoryCache.set(cleanName, {
          candidates,
          source: dbCached.source || 'pexels',
        });
        const url = pickCandidate(candidates, { index, excludeSet });
        return res.json({
          url,
          source: url ? dbCached.source || 'pexels' : null,
          cached: true,
          query: cleanName,
        });
      }
    } catch (dbReadErr) {
      console.warn('[MEAL IMAGE] MongoDB cache read failed:', dbReadErr.message);
    }

    // 3. Query Pexels Search API
    const apiKey = (process.env.PEXELS_API_KEY || '').trim().replace(/^["']+|["']+$/g, '').trim();
    if (!apiKey) {
      return res.json({ url: null });
    }

    const query = `${cleanName} indian food dish`;
    const response = await axios.get(PEXELS_SEARCH_URL, {
      params: {
        query,
        per_page: 15,
        orientation: 'landscape',
      },
      headers: {
        Authorization: apiKey,
      },
      timeout: 8000,
    });

    const photos = Array.isArray(response.data?.photos) ? response.data.photos : [];
    const filtered = photos.filter((photo) => {
      const alt = String(photo?.alt || '');
      const hasUrl = Boolean(photo?.src?.large);
      if (!hasUrl) return false;
      if (PERSON_WORD_RE.test(alt)) return false;
      return true;
    });

    if (filtered.length === 0) {
      return res.json({ url: null, query: cleanName });
    }

    const candidates = filtered.slice(0, 6).map((p) => p.src.large);
    const firstAlt = String(filtered[0]?.alt || '');

    // Save to in-memory cache
    memoryCache.set(cleanName, {
      candidates,
      source: 'pexels',
    });

    // Save to MongoDB cache (non-blocking error handling)
    try {
      await MealImage.findOneAndUpdate(
        { key: cleanName },
        {
          $set: {
            key: cleanName,
            url: candidates[0],
            candidates,
            alt: firstAlt,
            source: 'pexels',
            createdAt: new Date(),
          },
        },
        { upsert: true, new: true }
      );
    } catch (dbWriteErr) {
      console.warn('[MEAL IMAGE] MongoDB cache write failed:', dbWriteErr.message);
    }

    const url = pickCandidate(candidates, { index, excludeSet });
    return res.json({
      url,
      source: url ? 'pexels' : null,
      cached: false,
      query: cleanName,
    });
  } catch (error) {
    console.error('[MEAL IMAGE] Pexels search error:', {
      status: error.response?.status,
      message: error.message,
    });
    return res.json({ url: null });
  }
};

module.exports = {
  getMealImage,
  cleanDishName,
  PERSON_WORD_RE,
};
