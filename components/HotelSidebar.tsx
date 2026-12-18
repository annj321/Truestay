'use client';

import React from 'react';
import { useState, useEffect } from 'react';
import {
  AmenityCategory,
  FavoriteHotel,
  Hotel,
  NearbyAmenity,
  TargetLocation,
} from '../types/truestay';
function getBusTrackerUrl(address = '', lat?: number, lng?: number): string {
  // 1. 優先用地址文字判斷
  if (address.includes('台北') || address.includes('臺北') || address.includes('新北')) {
    return 'https://ebus.gov.taipei/';
  }
  if (address.includes('桃園')) {
    return 'https://ebus.tycg.gov.tw/ebus/';
  }
  if (address.includes('台中') || address.includes('臺中')) {
    return 'https://citybus.taichung.gov.tw/';
  }
  if (address.includes('台南') || address.includes('臺南')) {
    return 'https://2384.tainan.gov.tw/';
  }
  if (address.includes('高雄')) {
    return 'https://ibus.tbkc.gov.tw/';
  }

  // 2. 若地址沒寫縣市或欄位為空，改用經緯度自動判斷六都
  if (lat && lng) {
    if (lat >= 24.92 && lat <= 25.3 && lng >= 121.35) return 'https://ebus.gov.taipei/'; // 大台北
    if (lat >= 24.75 && lat <= 25.12 && lng >= 120.98 && lng < 121.35) return 'https://ebus.tycg.gov.tw/ebus/'; // 桃園
    if (lat >= 24.0 && lat <= 24.45) return 'https://citybus.taichung.gov.tw/'; // 台中
    if (lat >= 22.88 && lat <= 23.42) return 'https://2384.tainan.gov.tw/'; // 台南
    if (lat >= 22.45 && lat < 22.88) return 'https://ibus.tbkc.gov.tw/'; // 高雄
  }

  return 'https://www.taiwanbus.tw/';
}
function getGoogleHotelsUrl(hotelName: string, checkIn: string, checkOut: string): string {
  const datePart = checkIn && checkOut ? ` ${checkIn} 至 ${checkOut}` : '';
  return `https://www.google.com/travel/hotels?q=${encodeURIComponent(`${hotelName}${datePart}`)}`;
}

// Booking.com 進階版：將日期拆成年、月、日參數
function getBookingUrl(
  hotelName: string,
  checkIn: string,
  checkOut: string,
  adults: number,
  rooms: number
): string {
  let dateParams = '';
  if (checkIn && checkOut) {
    const [inY, inM, inD] = checkIn.split('-').map(Number);
    const [outY, outM, outD] = checkOut.split('-').map(Number);
    dateParams =
      `&checkin_year=${inY}&checkin_month=${inM}&checkin_monthday=${inD}` +
      `&checkout_year=${outY}&checkout_month=${outM}&checkout_monthday=${outD}`;
  }
  return `https://www.booking.com/searchresults.zh-tw.html?ss=${encodeURIComponent(hotelName)}&group_adults=${adults}&group_children=0&no_rooms=${rooms}&sb=1${dateParams}`;
}
const TAIWAN_CITIES = [
  '基隆市', '台北市', '新北市', '桃園市', '新竹市', '新竹縣', '苗栗縣',
  '台中市', '彰化縣', '南投縣', '雲林縣', '嘉義市', '嘉義縣',
  '台南市', '高雄市', '屏東縣',
  '宜蘭縣', '花蓮縣', '台東縣',
  '澎湖縣', '金門縣', '連江縣',
];

function extractCity(hotel: Pick<Hotel, 'city' | 'address'>): string {
  const source = (hotel.city || hotel.address || '').replace(/臺/g, '台');

  const exactMatch = TAIWAN_CITIES.find((city) => source.includes(city));
  if (exactMatch) return exactMatch;

  const shortMap: Record<string, string> = {
    基隆: '基隆市', 台北: '台北市', 新北: '新北市', 桃園: '桃園市',
    苗栗: '苗栗縣', 台中: '台中市', 彰化: '彰化縣', 南投: '南投縣',
    雲林: '雲林縣', 台南: '台南市', 高雄: '高雄市', 屏東: '屏東縣',
    宜蘭: '宜蘭縣', 花蓮: '花蓮縣', 台東: '台東縣', 澎湖: '澎湖縣',
    金門: '金門縣', 馬祖: '連江縣', 連江: '連江縣',
  };
  const shortKey = Object.keys(shortMap).find((k) => source.includes(k));
  return shortKey ? shortMap[shortKey] : '其他地區';
}

function extractDistrict(hotel: Pick<Hotel, 'district' | 'address'>): string {
  if (hotel.district) return hotel.district;
  const normalized = (hotel.address || '').replace(/臺/g, '台');
  const match = normalized.match(/(?:市|縣)([^市縣\d\s]{1,3}(?:區|鄉|鎮|市))/);
  return match ? match[1] : '未分類區域';
}


const TRIP_CITY_IDS: Record<string, string> = {
  台北: '617',
  臺北: '617',
  新北: '1441',
  桃園: '757',
  新竹: '1370',
  台中: '1369',
  臺中: '1369',
  嘉義: '1371',
  台南: '754',
  臺南: '754',
  高雄: '720',
  屏東: '1372',
  宜蘭: '1368',
  花蓮: '1366',
  台東: '1367',
  臺東: '1367',
  南投: '1373',
  澎湖: '1374',
};


function getTripUrl(
  address: string,
  checkIn: string,
  checkOut: string,
  adults: number,
  rooms: number
): string {
  const matchedKey = Object.keys(TRIP_CITY_IDS).find((city) => address.includes(city));
  const cityParam = matchedKey ? `city=${TRIP_CITY_IDS[matchedKey]}&` : '';
  const dates = checkIn && checkOut ? `&checkin=${checkIn}&checkout=${checkOut}` : '';

  return `https://tw.trip.com/hotels/list?${cityParam}adult=${adults}&crn=${rooms}${dates}`;
}




function getOfficialSiteUrl(hotelName: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(`${hotelName} 官網`)}`;
}



interface HotelSidebarProps {
  activeTab: 'results' | 'favorites';
  onTabChange: (tab: 'results' | 'favorites') => void;
  selectedHotels: Hotel[];
  hasDrawnArea: boolean;
  favorites: FavoriteHotel[];
  activeHotelId: string | null;
  activeDistance: string | null;
  targetLocation: TargetLocation | null;
  onSelectHotel: (hotel: Hotel) => void;
  onToggleFavorite: (hotel: Hotel, e: React.MouseEvent) => void;
  onUpdateFavoriteNote: (hotelId: string, note: string) => void;
  onExpandPolygon: () => void;
  onClearDrawnSelection: () => void;
  // 周邊設施雷達 Props
  activeAmenityCategory: AmenityCategory | null;
  nearbyAmenities: NearbyAmenity[];
  activeAmenityId: string | null;
  onSelectAmenity: (item: NearbyAmenity) => void;
  isLoadingAmenities: boolean;
  amenityError: string | null;
  onSearchAmenities: (hotel: Hotel, category: AmenityCategory) => void;
}

const RADAR_BUTTONS: { key: AmenityCategory; label: string }[] = [
  { key: 'convenience', label: '🏪 超商' },
  { key: 'supermarket', label: '🛒 賣場' },
  { key: 'transit', label: '🚇 交通' },
  { key: 'food', label: '☕ 餐飲' },
  { key: 'parking', label: '🅿️ 停車' },
  { key: 'youbike', label: '🚲 YouBike' },
];

export default function HotelSidebar({
  activeTab,
  onTabChange,
  selectedHotels,
  hasDrawnArea,
  favorites,
  activeHotelId,
  activeDistance,
  targetLocation,
  onSelectHotel,
  onToggleFavorite,
  onUpdateFavoriteNote,
  onExpandPolygon,
  onClearDrawnSelection,
  activeAmenityCategory,
  activeAmenityId,
  nearbyAmenities,
  isLoadingAmenities,
  amenityError,
  onSelectAmenity,
  onSearchAmenities,
}: HotelSidebarProps) {
  const [checkIn, setCheckIn] = useState('');
const [checkOut, setCheckOut] = useState('');
const [adults, setAdults] = useState(2);
  const [rooms, setRooms] = useState(1);

// 頁面載入時讀取上次選的日期與平台
useEffect(() => {
  const savedIn = localStorage.getItem('truestay_checkin');
    const savedOut = localStorage.getItem('truestay_checkout');
    const savedAdults = localStorage.getItem('truestay_adults');
    const savedRooms = localStorage.getItem('truestay_rooms');
    if (savedIn) setCheckIn(savedIn);
    if (savedOut) setCheckOut(savedOut);
    if (savedAdults) setAdults(Number(savedAdults));
    if (savedRooms) setRooms(Number(savedRooms));
}, []);

const handleCheckInChange = (val: string) => {
  setCheckIn(val);
  localStorage.setItem('truestay_checkin', val);
  // 若退房日早於入住日，自動清空退房日防呆
  if (checkOut && val > checkOut) {
    setCheckOut('');
    localStorage.removeItem('truestay_checkout');
  }
};

const handleCheckOutChange = (val: string) => {
  setCheckOut(val);
  localStorage.setItem('truestay_checkout', val);
};

const handleAdultsChange = (val: number) => {
    setAdults(val);
    localStorage.setItem('truestay_adults', String(val));
  };

  const handleRoomsChange = (val: number) => {
    setRooms(val);
    localStorage.setItem('truestay_rooms', String(val));
  };
  const [copiedName, setCopiedName] = useState<string | null>(null);
      const [selectedFavCity, setSelectedFavCity] = useState<string | null>(null);
  const [selectedFavDistrict, setSelectedFavDistrict] = useState<string | null>(null);

  const favoritesByCity = favorites.reduce<Record<string, FavoriteHotel[]>>((acc, hotel) => {
    const city = extractCity(hotel);
    if (!acc[city]) acc[city] = [];
    acc[city].push(hotel);
    return acc;
  }, {});

  const favoriteCities = Object.keys(favoritesByCity).sort((a, b) => {
    const idxA = TAIWAN_CITIES.indexOf(a);
    const idxB = TAIWAN_CITIES.indexOf(b);
    return (idxA === -1 ? 999 : idxA) - (idxB === -1 ? 999 : idxB);
  });

  const activeFavCity =
    selectedFavCity && favoritesByCity[selectedFavCity]?.length
      ? selectedFavCity
      : null;

  const cityHotels = activeFavCity ? favoritesByCity[activeFavCity] : [];
  const districtCounts = cityHotels.reduce<Record<string, number>>((acc, h) => {
    const dist = extractDistrict(h);
    acc[dist] = (acc[dist] || 0) + 1;
    return acc;
  }, {});
  const availableDistricts = Object.keys(districtCounts);
  const activeFavDistrict =
    selectedFavDistrict && districtCounts[selectedFavDistrict]
      ? selectedFavDistrict
      : null;
  const displayedCityHotels = activeFavDistrict
    ? cityHotels.filter((h) => extractDistrict(h) === activeFavDistrict)
    : cityHotels;


const handleCopyName = (name: string) => {
  navigator.clipboard.writeText(name);
  setCopiedName(name);
  setTimeout(() => setCopiedName(null), 1500);
};

  // 共用的「周邊機能雷達」區塊（框選結果與收藏清單都能用）
  function renderRadarSection(hotel: Hotel) {
    return (
      <div
        className="mt-2.5 border-t border-slate-200/80 pt-2.5"
        onClick={(e) => e.stopPropagation()}
      >
             <div className="mb-1.5 grid grid-cols-2 gap-1.5">
       <a
         href={getGoogleHotelsUrl(hotel.name, checkIn, checkOut)}
         target="_blank"
         rel="noopener noreferrer"
         className="rounded bg-amber-50 px-2 py-1 text-center text-[11px] font-medium text-amber-800 hover:bg-amber-100"
       >
         🔍 Google 比價
       </a>
       <a
         href={getOfficialSiteUrl(hotel.name)}
         target="_blank"
         rel="noopener noreferrer"
         className="rounded bg-slate-100 px-2 py-1 text-center text-[11px] font-medium text-slate-700 hover:bg-slate-200"
       >
         🌐 搜尋官網
       </a>
       <a
         href={getBookingUrl(hotel.name, checkIn, checkOut, adults, rooms)}
         target="_blank"
         rel="noopener noreferrer"
         className="rounded bg-blue-700 px-2 py-1 text-center text-[11px] font-medium text-white hover:bg-blue-800"
       >
         🏨 Booking.com
       </a>
       <a
        href={getTripUrl(hotel.address || '', checkIn, checkOut, adults, rooms)}
         target="_blank"
         rel="noopener noreferrer"
          onClick={() => handleCopyName(hotel.name)}
         className="rounded bg-sky-500 px-2 py-1 text-center text-[11px] font-medium text-white hover:bg-sky-600"
       >
         ✈️ Trip.com
       </a>
     </div>

     {/* 一鍵複製飯店名稱 */}
     <button
       type="button"
       onClick={() => handleCopyName(hotel.name)}
       className="mb-1.5 w-full rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
     >
       {copiedName === hotel.name ? '✅ 已複製飯店名稱！' : '📋 複製飯店名稱'}
     </button>

     {/* Booking 提示字 */}
     <p className="mb-2.5 text-[10px] text-slate-400">
      💡 Booking 若顯示無房請再按一次搜尋；點 Trip.com 會自動複製飯店名，跳轉後直接貼上即可。
     </p>

        <div className="mb-1.5 text-[11px] font-semibold text-slate-600">
          📡 周邊機能雷達
        </div>
        <div className="flex flex-wrap gap-1.5">
          {RADAR_BUTTONS.map((btn) => {
            const isActive = activeAmenityCategory === btn.key;
            return (
              <button
                key={btn.key}
                type="button"
                onClick={() => onSearchAmenities(hotel, btn.key)}
                className={`rounded px-1.5 py-1 text-[11px] font-medium transition ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-indigo-50'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
                    
        </div>
        

        {/* 雷達查詢結果 */}
        {activeAmenityCategory && (
          <div className="mt-2 rounded bg-white/90 p-2 text-xs border border-slate-200">
           {activeAmenityCategory === 'transit' && (
  <div className="mb-2 flex gap-1.5">
    <a
      href={`https://www.google.com/maps/dir/?api=1&origin=${hotel.lat},${hotel.lng}&travelmode=transit`}
      target="_blank"
      rel="noopener noreferrer"
      className="flex-1 rounded bg-blue-50 px-2 py-1 text-center text-[11px] font-medium text-blue-700 hover:bg-blue-100"
    >
      🗺️ 規劃轉乘路線
    </a>
    <a
      href={getBusTrackerUrl(hotel.address, hotel.lat, hotel.lng)}
      target="_blank"
      rel="noopener noreferrer"
      className="flex-1 rounded bg-emerald-50 px-2 py-1 text-center text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
    >
      🚌 官方即時公車
    </a>
  </div>
)}

            {isLoadingAmenities ? (
              <div className="text-center text-slate-500 py-1">
                📡 掃描周邊機能中...
              </div>
            ) : amenityError ? (
              <div className="text-rose-600">{amenityError}</div>
            ) : nearbyAmenities.length === 0 ? (
              <div className="text-slate-500">500 公尺內查無相關設施</div>
            ) : (
               <>
              <div className="mb-1.5 text-[11px] text-slate-400">
                {activeAmenityCategory === 'food'
                  ? `飯店周邊最近 ${nearbyAmenities.length} 間餐飲`
                  : `周邊 500m 內共找到 ${nearbyAmenities.length} 筆`}
              </div>
              <ul className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
                {nearbyAmenities.map((item) => {
                  const walkMin = Math.max(1, Math.round(item.distance / 80));
                  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${hotel.lat},${hotel.lng}&destination=${item.lat},${item.lng}&travelmode=walking`;
                  const isAmenitySelected = activeAmenityId === item.id;
                  return (
                    <li
                      key={item.id}
                      id={`amenity-item-${item.id}`}
                      onClick={() => onSelectAmenity(item)}
                      className={`flex cursor-pointer items-center justify-between gap-1.5 rounded border px-1.5 py-1.5 transition ${
                        isAmenitySelected
                          ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-400'
                          : 'border-transparent border-b-slate-100 hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div
                          className={`truncate font-medium ${
                            isAmenitySelected ? 'text-indigo-800' : 'text-slate-700'
                          }`}
                          title={item.name}
                        >
                          {isAmenitySelected ? '📍 ' : ''}
                          {item.name}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          直線 {Math.round(item.distance)}m（約走 {walkMin} 分）
                        </div>
                      </div>
                      <a
                        href={googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="shrink-0 rounded bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-100"
                      >
                        導航 ↗
                      </a>
                    </li>
                  );
                })}
              </ul>
            </>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex w-80 flex-col border-l bg-white text-slate-800">
      {/* 分頁切換列 */}
      <div className="flex border-b bg-slate-50 text-sm font-semibold">
        <button
          type="button"
          onClick={() => onTabChange('results')}
          className={`flex-1 py-2.5 text-center transition ${
            activeTab === 'results'
              ? 'border-b-2 border-blue-600 bg-white text-blue-600'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          🔍 框選結果 ({selectedHotels.length})
        </button>
                <button
          type="button"
          onClick={() => {
            onTabChange('favorites');
            setSelectedFavCity(null);
            setSelectedFavDistrict(null);
          }}
          className={`flex-1 py-2.5 text-center transition ${
            activeTab === 'favorites'
              ? 'border-b-2 border-rose-500 bg-white text-rose-600'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          ❤️ 收藏清單 ({favorites.length})
        </button>
      </div>
     <div className="mx-3 mt-3 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs">
      <div className="mb-1.5 font-semibold text-slate-700">📅 入住條件（選填）</div>
      <div className="mb-1.5 grid grid-cols-2 gap-1.5">
        <input
          type="date"
          value={checkIn}
          onChange={(e) => handleCheckInChange(e.target.value)}
          className="rounded border border-slate-200 bg-white px-1.5 py-1 text-[11px]"
        />
        <input
          type="date"
          value={checkOut}
          min={checkIn || undefined}
          onChange={(e) => handleCheckOutChange(e.target.value)}
          className="rounded border border-slate-200 bg-white px-1.5 py-1 text-[11px]"
        />
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <select
          value={adults}
          onChange={(e) => handleAdultsChange(Number(e.target.value))}
          className="rounded border border-slate-200 bg-white px-1.5 py-1 text-[11px] text-slate-700"
        >
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <option key={n} value={n}>👤 {n} 位成人</option>
          ))}
        </select>
        <select
          value={rooms}
          onChange={(e) => handleRoomsChange(Number(e.target.value))}
          className="rounded border border-slate-200 bg-white px-1.5 py-1 text-[11px] text-slate-700"
        >
          {[1, 2, 3, 4].map((n) => (
            <option key={n} value={n}>🛏️ {n} 間房</option>
          ))}
        </select>
      </div>
    </div>

      {/* 分頁內容區 */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'results' ? (
          selectedHotels.length === 0 ? (
            hasDrawnArea ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-center">
                <div className="text-sm font-semibold text-rose-700">
                  這個範圍內目前沒有合法旅宿
                </div>
                <p className="mt-1.5 text-xs text-rose-600/90">
                  你可以往外擴大目前範圍，或直接在地圖上重畫一個新框（會自動取代舊框）。
                </p>
                <div className="mt-3 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={onExpandPolygon}
                    className="w-full rounded bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                  >
                    🔍 往外擴大 500 公尺重找
                  </button>
                  <button
                    type="button"
                    onClick={onClearDrawnSelection}
                    className="w-full rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    清除目前框選
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                請先搜尋地標或點上方「📍 手動放地標」，再點地圖左上角的「多邊形」或「矩形」圖示框選想住的區域。
              </p>
            )
          ) : (
            <ul className="space-y-3">
              {selectedHotels.map((h) => {
                const isSelected = activeHotelId === h.id;
                const isFav = favorites.some((f) => f.id === h.id);
                return (
                  <li
                    key={h.id}
                    id={`hotel-card-${h.id}`}
                    onClick={() => onSelectHotel(h)}
                    className={`cursor-pointer rounded border p-3 transition ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500'
                        : 'hover:bg-blue-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-sm">{h.name}</div>
                      <button
                        type="button"
                        onClick={(e) => onToggleFavorite(h, e)}
                        title={isFav ? '移除收藏' : '加入收藏'}
                        className="shrink-0 text-base leading-none transition hover:scale-110"
                      >
                        {isFav ? '❤️' : '🤍'}
                      </button>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">{h.address}</div>
                    {h.parking && (
                      <div className="mt-1 text-xs text-emerald-700">
                        🅿️ {h.parking}
                      </div>
                    )}
                    {isSelected && activeDistance && targetLocation && (
                      <div className="mt-2 inline-block rounded bg-emerald-600 px-2 py-0.5 text-xs font-medium text-white">
                        📏 距「{targetLocation.name}」約 {activeDistance}
                      </div>
                    )}
                    {isSelected && renderRadarSection(h)}
                  </li>
                );
              })}
            </ul>
          )
                ) : favorites.length === 0 ? (
          <p className="text-sm text-slate-500">
            目前還沒有收藏任何飯店。點擊飯店卡片右上角的 🤍 即可加入收藏，並記錄個人優缺點筆記！
          </p>
        ) : !activeFavCity ? (
          /* 第一層：只顯示有收藏的縣市資料夾 */
          <div className="space-y-2">
            <div className="mb-2 text-xs font-medium text-slate-500">
              共收藏 {favoriteCities.length} 個縣市、{favorites.length} 間旅宿
            </div>
            {favoriteCities.map((city) => {
              const count = favoritesByCity[city].length;
              return (
                <button
                  key={city}
                  type="button"
                  onClick={() => {
                    setSelectedFavCity(city);
                    setSelectedFavDistrict(null);
                  }}
                  className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3.5 py-3 text-left transition hover:border-rose-300 hover:bg-rose-50/50"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-base">📁</span>
                    <span className="text-sm font-semibold text-slate-800">{city}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-600">
                      {count} 間
                    </span>
                    <span className="text-slate-400">›</span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          /* 第二層：點進該縣市後顯示的收藏旅宿 */
          <div>
            <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedFavCity(null);
                  setSelectedFavDistrict(null);
                }}
                className="flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                ← 返回縣市
              </button>
              <div className="text-xs font-bold text-rose-600">
                📍 {activeFavCity}（{favoritesByCity[activeFavCity].length} 間）
              </div>
            </div>
            {availableDistricts.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedFavDistrict(null)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    !activeFavDistrict
                      ? 'bg-rose-500 text-white shadow-sm'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-rose-50'
                  }`}
                >
                  全部 ({cityHotels.length})
                </button>
                {availableDistricts.map((dist) => {
                  const isActive = activeFavDistrict === dist;
                  return (
                    <button
                      key={dist}
                      type="button"
                      onClick={() => setSelectedFavDistrict(isActive ? null : dist)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                        isActive
                          ? 'bg-rose-500 text-white shadow-sm'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-rose-50'
                      }`}
                    >
                      {dist} ({districtCounts[dist]})
                    </button>
                  );
                })}
              </div>
            )}
            <ul className="space-y-3">
              {displayedCityHotels.map((h) => {
                const isSelected = activeHotelId === h.id;
                return (
                  <li
                    key={h.id}
                    onClick={() => onSelectHotel(h)}
                    className={`cursor-pointer rounded border p-3 transition ${
                      isSelected
                        ? 'border-rose-400 bg-rose-50/60 ring-1 ring-rose-400'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-sm">{h.name}</div>
                      <button
                        type="button"
                        onClick={(e) => onToggleFavorite(h, e)}
                        title="移除收藏"
                        className="shrink-0 text-base leading-none transition hover:scale-110"
                      >
                        ❤️
                      </button>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">{h.address}</div>
                    {h.parking && (
                      <div className="mt-1 text-xs text-emerald-700">
                        🅿️ {h.parking}
                      </div>
                    )}
                    {isSelected && activeDistance && targetLocation && (
                      <div className="mt-2 inline-block rounded bg-emerald-600 px-2 py-0.5 text-xs font-medium text-white">
                        📏 距「{targetLocation.name}」約 {activeDistance}
                      </div>
                    )}

                    <div className="mt-2.5" onClick={(e) => e.stopPropagation()}>
                      <textarea
                        value={h.note}
                        onChange={(e) => onUpdateFavoriteNote(h.id, e.target.value)}
                        placeholder="記錄優點、房價或備註（自動存檔）..."
                        rows={2}
                        className="w-full resize-none rounded border border-slate-200 bg-white p-2 text-xs text-slate-700 placeholder:text-slate-400 focus:border-rose-400 focus:outline-none"
                      />
                    </div>
                    {isSelected && renderRadarSection(h)}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}