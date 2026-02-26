import axios from 'axios';

const AMAP_BASE = 'https://restapi.amap.com/v3/geocode/regeo';

export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  if (process.env.NODE_ENV === 'test') return null;

  const apiKey = process.env.AMAP_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await axios.get<{
      status: string;
      regeocode?: { formatted_address: string };
    }>(AMAP_BASE, {
      params: { key: apiKey, location: `${lng},${lat}`, output: 'json' },
      timeout: 5000,
    });

    if (res.data.status === '1' && res.data.regeocode?.formatted_address) {
      return res.data.regeocode.formatted_address;
    }
    return null;
  } catch {
    return null;
  }
}
