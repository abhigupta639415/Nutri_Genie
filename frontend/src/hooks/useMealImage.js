import { useState, useEffect } from 'react';
import api from '../api';
import { resolveMealImage, SLOT_DEFAULTS } from '../utils/mealImageResolver';

const STORAGE_PREFIX = 'nutrigenie:meal-img:';

/**
 * Normalizes a dish name for sessionStorage caching (mirrors backend cleanDishName).
 */
export const cleanDishKey = (raw = '') => {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .split(/\b(?:served\s+with|topped\s+with|garnished\s+with|paired\s+with|with|w\/|and|plus)\b|[&+,|/+]/i)[0]
    .replace(/\b\d+(?:[./-]\d+)?\b/g, ' ')
    .replace(/[^a-z\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

const readSessionCache = (key) => {
  if (!key || typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(`${STORAGE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.filter((u) => typeof u === 'string' && u.trim());
    if (parsed && typeof parsed.url === 'string') return [parsed.url];
    return null;
  } catch {
    return null;
  }
};

const writeSessionCache = (key, urls) => {
  if (!key || typeof window === 'undefined') return;
  try {
    const unique = [...new Set(urls.filter((u) => typeof u === 'string' && u.trim()))];
    if (unique.length > 0) {
      window.sessionStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(unique));
    }
  } catch {
    // Ignore storage quota or private-mode errors
  }
};

/**
 * Immediately returns a verified fallback photo from resolveMealImage(), then
 * upgrades it using GET /api/diet/meal-image (cached in sessionStorage).
 * If excludeUrls includes the first hit (e.g. already used on the same day),
 * asks the backend for an alternate candidate URL.
 */
export const useMealImage = (
  mealName,
  mealType = 'lunch',
  { explicitImage = '', excludeUrls = [] } = {}
) => {
  const validExplicit =
    typeof explicitImage === 'string' && explicitImage.trim().length > 0
      ? explicitImage.trim()
      : '';

  const fallbackUrl = validExplicit || resolveMealImage(mealName, mealType) || SLOT_DEFAULTS[mealType] || SLOT_DEFAULTS.lunch;
  const excludeKey = excludeUrls.filter(Boolean).join(',');
  const [imageUrl, setImageUrl] = useState(fallbackUrl);

  // Sync immediate fallback if meal changes
  useEffect(() => {
    setImageUrl(fallbackUrl);
  }, [fallbackUrl]);

  useEffect(() => {
    // If meal explicitly carries a valid non-empty image URL, respect it
    if (validExplicit || !mealName || typeof mealName !== 'string' || !mealName.trim()) {
      return undefined;
    }

    const dishKey = cleanDishKey(mealName);
    if (!dishKey) return undefined;

    const excludeSet = new Set(excludeKey ? excludeKey.split(',') : []);
    const cachedUrls = readSessionCache(dishKey);

    if (cachedUrls && cachedUrls.length > 0) {
      const nonExcluded = cachedUrls.find((u) => !excludeSet.has(u));
      if (nonExcluded) {
        setImageUrl(nonExcluded);
        return undefined;
      }
      // All cached URLs for this dish are excluded by earlier meals on the same day —
      // fall through to ask backend for another candidate.
    }

    let cancelled = false;

    const fetchMealImage = async () => {
      try {
        const params = { name: mealName };
        if (excludeKey) {
          params.exclude = excludeKey;
        }
        const res = await api.get('/api/diet/meal-image', { params });
        const fetchedUrl = res?.data?.url;
        if (!cancelled && typeof fetchedUrl === 'string' && fetchedUrl.trim()) {
          const cleanUrl = fetchedUrl.trim();
          const existing = readSessionCache(dishKey) || [];
          writeSessionCache(dishKey, [...existing, cleanUrl]);
          if (!excludeSet.has(cleanUrl)) {
            setImageUrl(cleanUrl);
          }
        }
      } catch {
        // Silent fallback: keep resolveMealImage() URL on any API/auth/network error
      }
    };

    fetchMealImage();

    return () => {
      cancelled = true;
    };
  }, [mealName, mealType, validExplicit, excludeKey]);

  return imageUrl;
};

export default useMealImage;
