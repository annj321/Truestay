import dns from 'node:dns';
import { NextResponse } from 'next/server';

dns.setDefaultResultOrder('ipv4first');

const CATEGORY_MAP: Record<string, string> = {
  // 補上 food_and_drink，確保 7-11、全家等便利商店都有被撈到
  convenience: 'commercial.convenience',
  supermarket: 'commercial.supermarket,commercial.shopping_mall,commercial.department_store',
  // 精準指定捷運、火車、公車，減少無關資料
  transit: 'public_transport.subway,public_transport.train,public_transport.bus',
  food: 'catering',
  // 只撈汽車停車場，避開大量機車/腳踏車架拖慢速度
  parking: 'parking.cars',
  youbike: 'rental.bicycle',
};

export async function GET(request: Request) {
  const apiKey = process.env.GEOAPIFY_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      ok: false,
      error: '找不到 GEOAPIFY_API_KEY，請確認 .env.local 並重啟 npm run dev',
    });
  }

  const { searchParams } = new URL(request.url);
  if (searchParams.get('test') === '1') {
    const url = `https://api.geoapify.com/v2/places?categories=commercial.supermarket&filter=circle:121.5170,25.0478,500&bias=proximity:121.5170,25.0478&limit=5&apiKey=${apiKey}`;
    const res = await fetch(url);
    const data = await res.json();
    return NextResponse.json({
      ok: res.ok,
      count: data?.features?.length ?? 0,
      sample: data?.features?.[0]?.properties?.name ?? null,
    });
  }

  return NextResponse.json({ ok: true, message: 'Amenities API 正常運作中' });
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEOAPIFY_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        features: [],
        error: '尚未設定 GEOAPIFY_API_KEY，請確認 .env.local 並重啟終端機',
      });
    }

    const { lat, lng, category, radius = 500 } = await request.json();
    const geoCategories = CATEGORY_MAP[category];
    if (!lat || !lng || !geoCategories) {
      return NextResponse.json({ features: [], error: '查詢參數不完整' });
    }

    const params = new URLSearchParams({
      categories: geoCategories,
      filter: `circle:${lng},${lat},${radius}`,
      bias: `proximity:${lng},${lat}`,
                  limit: category === 'food' ? '80' : category === 'convenience' ? '50' : '30',
      apiKey,
    });

    const res = await fetch(`https://api.geoapify.com/v2/places?${params.toString()}`, {
      signal: AbortSignal.timeout(20000),
    });

    if (!res.ok) {
      return NextResponse.json({
        features: [],
        error: `Geoapify 回傳錯誤 (${res.status})，請確認 API Key 是否正確`,
      });
    }

    const data = await res.json();
    return NextResponse.json({ features: data?.features || [] });
  } catch (err: any) {
    return NextResponse.json({
      features: [],
      error: `查詢失敗：${err?.message || '請稍後再試'}`,
    });
  }
}
