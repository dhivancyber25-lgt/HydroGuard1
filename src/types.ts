export interface Sensor {
  id: string;
  address: string;
  isFlowing: boolean;
  flowRate: number; // liters per minute
  lastUpdated: string;
  lat: number;
  lng: number;
}

export interface Alert {
  id: string;
  sensorId: string;
  address: string;
  timestamp: string;
  status: 'active' | 'resolved';
}
