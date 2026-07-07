export type MapCamera = {
  id: string;
  name: string;
  code: string;
  location: string;
  address?: string | null;
  zone: string;
  latitude: number;
  longitude: number;
  status: string;
  direction?: string | null;
  _count?: { events: number; alerts: number };
};
