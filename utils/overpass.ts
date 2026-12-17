import * as turf from '@turf/turf';
import { AmenityCategory, NearbyAmenity } from '../types/truestay';

const CONVENIENCE_KEYWORDS =
  /7-eleven|7-11|統一超商|全家|familymart|萊爾富|hi-life|ok超商|ok mart/i;

const MAJOR_RETAIL_KEYWORDS =
  /全聯|家樂福|carrefour|大潤發|愛買|好市多|costco|美廉社|楓康|mia c'bon|city'super|微風|新光三越|sogo|遠東|遠百|漢神|夢時代|義享|誠品|京站|環球|global mall|統一時代|秀泰|lalaport|三井|mitsui|唐吉訶德|donki|lopia|寶雅|ikea|大統|大立|明曜|att|巨城|big city|中友|廣三|老虎城|南紡|大魯閣/i;
const YOUBIKE_KEYWORDS = /youbike|ubike|微笑單車|ibike|moovo/i;

const amenityCache = new Map<string, NearbyAmenity[]>();

export async function fetchNearbyAmenities(
  lat: number,
  lng: number,
  category: AmenityCategory,
  radius = 500
): Promise<NearbyAmenity[]> {
  const cacheKey = `${lat.toFixed(4)},${lng.toFixed(4)}-${category}-${radius}`;
  const cached = amenityCache.get(cacheKey);
  if (cached) return cached;

  const res = await fetch('/api/amenities', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lat, lng, category, radius }),
  });

  const data = await res.json();
  if (data.error) {
    throw new Error(data.error);
  }

  const features = data?.features || [];
  const hotelPoint = turf.point([lng, lat]);
  const seen = new Set<string>();
  const results: NearbyAmenity[] = [];

  for (const feat of features) {
    const props = feat.properties || {};
    const raw = props.datasource?.raw || {};
    const [itemLng, itemLat] = feat.geometry?.coordinates || [];
    if (!itemLat || !itemLng) continue;

    // 過濾私人或限住戶使用的停車場
    if (
      category === 'parking' &&
      ['private', 'customers', 'no'].includes(raw.access)
    ) {
      continue;
    }

    const defaultName =
      category === 'convenience'
        ? '便利商店'
        : category === 'supermarket'
        ? '賣場/超市'
        : category === 'transit'
        ? '大眾運輸站點'
        : category === 'parking'
        ? '公共停車場'
        : category === 'youbike'
        ? 'YouBike 站點'
        : '餐飲店家';

    const baseName =
      raw['name:zh'] || raw.name || props.name || raw.brand || defaultName;
    if (category === 'food') {
      const hasRealName = Boolean(raw['name:zh'] || raw.name || props.name || raw.brand);
      if (!hasRealName) continue;
    }

    // 精準區分「超商」與「大型賣場/百貨」
    const textForCheck = `${baseName} ${raw.brand || ''} ${props.name || ''}`;
    const isConvenienceStore =
      raw.shop === 'convenience' || CONVENIENCE_KEYWORDS.test(baseName);

    if (category === 'convenience' && !isConvenienceStore) {
      continue;
    }

    if (category === 'supermarket') {
      if (isConvenienceStore) continue;
      const hasRealName = Boolean(raw['name:zh'] || raw.name || props.name || raw.brand);
      if (!hasRealName) continue;

      const isMallOrDept =
        raw.shop === 'department_store' ||
        raw.shop === 'mall' ||
        (props.categories || []).includes('commercial.shopping_mall');
      const isMajorChain =
        Boolean(raw.brand) || MAJOR_RETAIL_KEYWORDS.test(baseName);

      if (!isMallOrDept && !isMajorChain) continue;
    }
        if (category === 'youbike') {
      const bikeText = `${baseName} ${raw.brand || ''} ${raw.network || ''} ${raw.operator || ''} ${props.name || ''}`;
      const isPublicBike =
        raw.bicycle_rental === 'docking_station' || YOUBIKE_KEYWORDS.test(bikeText);
      if (!isPublicBike) continue;
    }


    const branch = raw.branch || raw['name:branch'];
    const name =
      branch && !baseName.includes(branch) ? `${baseName} ${branch}` : baseName;

    const dedupKey = `${name}-${Math.round(itemLat * 5000)}-${Math.round(itemLng * 5000)}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);

    const distance =
      typeof props.distance === 'number'
        ? props.distance
        : turf.distance(hotelPoint, turf.point([itemLng, itemLat]), {
            units: 'meters',
          });

    if (distance > radius) continue;

    results.push({
      id: props.place_id || `${itemLat}-${itemLng}-${name}`,
      name,
      category,
      lat: itemLat,
      lng: itemLng,
      distance,
    });
  }

    const sorted = results.sort((a, b) => a.distance - b.distance);
  const finalResults =
    category === 'convenience'
      ? sorted
      : category === 'food'
      ? sorted.slice(0, 50)
      : sorted.slice(0, 20);

  amenityCache.set(cacheKey, finalResults);
  return finalResults;


}
