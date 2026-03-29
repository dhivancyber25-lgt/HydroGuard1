/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Droplets, 
  AlertTriangle, 
  MapPin, 
  Activity, 
  Bell, 
  Settings, 
  CheckCircle2,
  Info,
  Waves,
  User,
  LogOut,
  ChevronRight,
  Cpu,
  Hand
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { cn } from '@/src/lib/utils';
import { Sensor, Alert } from './types';

// Fix for Leaflet marker icons
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

// Helper component to update map view
function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 14);
  }, [center, map]);
  return null;
}

// Mock initial data
const INITIAL_SENSORS: Sensor[] = [
  { id: 'SN-001', address: 'Mumbai Central, Sector A', isFlowing: true, flowRate: 45.2, lastUpdated: new Date().toISOString(), lat: 19.0760, lng: 72.8777 },
  { id: 'SN-002', address: 'Dharavi Main Rd, Sector B', isFlowing: true, flowRate: 38.7, lastUpdated: new Date().toISOString(), lat: 19.0895, lng: 72.8656 },
  { id: 'SN-003', address: 'Bandra West, Sector C', isFlowing: false, flowRate: 0, lastUpdated: new Date().toISOString(), lat: 19.0596, lng: 72.8295 },
  { id: 'SN-004', address: 'Andheri East, Sector D', isFlowing: true, flowRate: 42.1, lastUpdated: new Date().toISOString(), lat: 19.1136, lng: 72.8697 },
];

const SensorInPipeLogo = () => (
  <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className="shadow-[0_0_15px_rgba(37,99,235,0.4)] rounded-full">
    {/* Background Circle */}
    <circle cx="20" cy="20" r="20" fill="#2563EB" />
    {/* Pipe */}
    <rect x="5" y="15" width="30" height="10" rx="2" fill="#0F172A" />
    {/* Water inside pipe */}
    <rect x="5" y="18" width="30" height="7" fill="#3B82F6" opacity="0.6" />
    {/* Sensor */}
    <rect x="18" y="12" width="4" height="16" rx="1" fill="#E2E8F0" />
    <circle cx="20" cy="20" r="2" fill="#EF4444" className="animate-pulse" />
    {/* Water waves effect */}
    <path d="M7 21C9 21 10 19 12 19C14 19 15 21 17 21C19 21 20 19 22 19C24 19 25 21 27 21C29 21 30 19 32 19" stroke="#60A5FA" strokeWidth="0.5" />
  </svg>
);

export default function App() {
  const [sensors, setSensors] = useState<Sensor[]>(INITIAL_SENSORS);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [selectedSensorId, setSelectedSensorId] = useState<string | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showMoodSubmenu, setShowMoodSubmenu] = useState(false);
  const [mood, setMood] = useState<'manual' | 'automatic'>('automatic');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState('dhivan');
  const [accessKey, setAccessKey] = useState('ADMIN-X1');
  const [password, setPassword] = useState('••••••••');
  const [searchQuery, setSearchQuery] = useState('');

  // Simulate sensor data changes
  useEffect(() => {
    const interval = setInterval(() => {
      setSensors(prev => prev.map(s => {
        if (!s.isFlowing) return s;
        // Randomly fluctuate flow rate
        const fluctuation = (Math.random() - 0.5) * 2;
        return {
          ...s,
          flowRate: Math.max(0, s.flowRate + fluctuation),
          lastUpdated: new Date().toISOString()
        };
      }));
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // Monitor flow and create alerts
  useEffect(() => {
    sensors.forEach(sensor => {
      if (!sensor.isFlowing) {
        const existingAlert = alerts.find(a => a.sensorId === sensor.id && a.status === 'active');
        if (!existingAlert) {
          const newAlert: Alert = {
            id: `ALT-${Math.random().toString(36).substr(2, 9)}`,
            sensorId: sensor.id,
            address: sensor.address,
            timestamp: new Date().toISOString(),
            status: 'active'
          };
          setAlerts(prev => [newAlert, ...prev]);
        }
      }
    });
  }, [sensors, alerts]);

  const toggleFlow = (id: string) => {
    setSensors(prev => prev.map(s => {
      if (s.id === id) {
        const newFlowState = !s.isFlowing;
        return {
          ...s,
          isFlowing: newFlowState,
          flowRate: newFlowState ? 40 + Math.random() * 10 : 0,
          lastUpdated: new Date().toISOString()
        };
      }
      return s;
    }));
  };

  const resolveAlert = (alertId: string) => {
    setAlerts(prev => prev.map(a => 
      a.id === alertId ? { ...a, status: 'resolved' } : a
    ));
  };

  const activeAlerts = alerts.filter(a => a.status === 'active');
  const selectedSensor = sensors.find(s => s.id === selectedSensorId);

  const filteredSensors = useMemo(() => {
    return sensors.filter(s => 
      s.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.address.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [sensors, searchQuery]);

  // Generate mock history for chart
  const chartData = useMemo(() => {
    return Array.from({ length: 20 }).map((_, i) => ({
      time: i,
      rate: selectedSensor?.isFlowing ? (selectedSensor.flowRate + (Math.random() - 0.5) * 5) : 0
    }));
  }, [selectedSensorId, selectedSensor?.isFlowing]);

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-[#0A0A0B] text-[#E4E3E0] font-sans flex items-center justify-center p-6 relative overflow-hidden">
        {/* Background Glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-blue-600/10 blur-[120px] rounded-full pointer-events-none" />
        
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-[#0F0F12] border border-blue-500/20 p-8 rounded-2xl shadow-2xl relative z-10"
        >
          <div className="flex flex-col items-center text-center mb-8">
            <SensorInPipeLogo />
            <h1 className="text-3xl font-bold tracking-tighter uppercase mt-4 text-white">HydroGuard</h1>
            <p className="text-xs font-mono text-blue-400 uppercase tracking-widest mt-1">Main Junction Control System</p>
          </div>

          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-mono uppercase text-blue-400/70 tracking-widest ml-1">Operator Name</label>
              <input 
                type="text" 
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="Enter Name"
                className="w-full bg-[#0A0A0B] border border-blue-500/20 px-4 py-3 rounded-lg text-blue-100 font-mono focus:outline-none focus:border-blue-500/50 transition-colors"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-mono uppercase text-blue-400/70 tracking-widest ml-1">Access Key</label>
              <input 
                type="text" 
                value={accessKey}
                onChange={(e) => setAccessKey(e.target.value)}
                placeholder="Enter Access Key"
                className="w-full bg-[#0A0A0B] border border-blue-500/20 px-4 py-3 rounded-lg text-blue-100 font-mono focus:outline-none focus:border-blue-500/50 transition-colors"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-mono uppercase text-blue-400/70 tracking-widest ml-1">Password</label>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter Password"
                className="w-full bg-[#0A0A0B] border border-blue-500/20 px-4 py-3 rounded-lg text-blue-100 font-mono focus:outline-none focus:border-blue-500/50 transition-colors"
              />
            </div>

            <button 
              onClick={() => setIsLoggedIn(true)}
              className="w-full py-4 bg-blue-600 text-white font-bold font-mono uppercase tracking-widest rounded-lg hover:bg-blue-500 transition-all shadow-[0_0_20px_rgba(37,99,235,0.3)] active:scale-[0.98]"
            >
              Authorize Access
            </button>

            <p className="text-center text-[10px] text-blue-100/30 uppercase tracking-tighter">
              Secure terminal for authorized personnel only
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#E4E3E0] font-sans selection:bg-blue-600 selection:text-white relative overflow-hidden">
      {/* Header */}
      <header className="border-b border-blue-500/20 p-6 flex justify-between items-center bg-[#0F0F12] sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <SensorInPipeLogo />
          <div>
            <h1 className="text-xl font-bold tracking-tight uppercase text-white">HydroGuard</h1>
            <p className="text-[10px] font-mono text-blue-400/70 uppercase tracking-widest">Main Junction Control System</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 mr-4">
            <div className={cn("w-2 h-2 rounded-full", activeAlerts.length > 0 ? "bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.6)]" : "bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]")} />
            <span className="text-xs font-mono uppercase tracking-wider text-blue-100 hidden sm:inline">
              {activeAlerts.length > 0 ? `${activeAlerts.length} Critical Issues` : 'System Nominal'}
            </span>
          </div>
          
          <div className="relative">
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              className={cn(
                "p-2 transition-all rounded-full border border-blue-500/20 relative",
                showNotifications ? "bg-blue-600 text-white" : "hover:bg-blue-600/20 text-blue-400"
              )}
            >
              <Bell className="w-5 h-5" />
              {activeAlerts.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[8px] w-4 h-4 flex items-center justify-center rounded-full font-bold shadow-[0_0_10px_rgba(220,38,38,0.4)]">
                  {activeAlerts.length}
                </span>
              )}
            </button>

            {/* Notification Dropdown */}
            <AnimatePresence>
              {showNotifications && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute right-0 mt-4 w-80 bg-[#141417] border border-blue-500/30 shadow-2xl rounded-lg overflow-hidden z-50"
                >
                  <div className="p-4 border-b border-blue-500/20 flex justify-between items-center bg-[#1A1A1E]">
                    <h2 className="text-xs font-bold uppercase tracking-widest text-blue-400">Junction Log</h2>
                    <button onClick={() => setShowNotifications(false)} className="text-[10px] text-blue-100/50 hover:text-white">Close</button>
                  </div>
                  <div className="max-h-[400px] overflow-y-auto p-4 space-y-3">
                    {alerts.length === 0 ? (
                      <div className="text-center py-8 opacity-20">
                        <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-blue-500" />
                        <p className="text-[10px] font-mono uppercase text-blue-100">No alerts logged</p>
                      </div>
                    ) : (
                      alerts.map((alert) => (
                        <div
                          key={alert.id}
                          className={cn(
                            "p-3 border border-blue-500/10 relative overflow-hidden bg-[#1A1A1E] rounded",
                            alert.status === 'active' ? "bg-red-900/10 border-red-500/30" : "opacity-40"
                          )}
                        >
                          <div className="flex justify-between items-start mb-1">
                            <span className="text-[8px] font-mono text-blue-400/50 uppercase">
                              {new Date(alert.timestamp).toLocaleTimeString()}
                            </span>
                            {alert.status === 'active' && <AlertTriangle className="w-3 h-3 text-red-500" />}
                          </div>
                          <h4 className="text-[10px] font-bold font-mono mb-1 text-white truncate">{alert.sensorId}</h4>
                          <p className="text-[9px] text-blue-100/60 mb-2 line-clamp-2">
                            Flow stop at <span className="text-blue-400">{alert.address}</span>
                          </p>
                          {alert.status === 'active' && (
                            <button 
                              onClick={() => resolveAlert(alert.id)}
                              className="w-full py-1 bg-blue-600 text-white text-[9px] font-mono uppercase font-bold hover:bg-blue-500 transition-colors"
                            >
                              Resolve
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="relative">
            <button 
              onClick={() => {
                setShowSettings(!showSettings);
                setShowNotifications(false);
                setShowMoodSubmenu(false);
              }}
              className={cn(
                "p-2 transition-all rounded-full border border-blue-500/20 relative",
                showSettings ? "bg-blue-600 text-white" : "hover:bg-blue-600/20 text-blue-400"
              )}
            >
              <Settings className="w-5 h-5" />
            </button>

            {/* Settings Dropdown */}
            <AnimatePresence>
              {showSettings && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute right-0 mt-4 w-56 bg-[#141417] border border-blue-500/30 shadow-2xl rounded-lg overflow-hidden z-50"
                >
                  <div className="p-3 border-b border-blue-500/20 bg-[#1A1A1E]">
                    <h2 className="text-[10px] font-bold uppercase tracking-widest text-blue-400">System Settings</h2>
                  </div>
                  <div className="p-2 space-y-1">
                    <button className="w-full flex items-center gap-3 p-2 text-xs font-mono uppercase text-blue-100 hover:bg-blue-600/20 transition-colors rounded">
                      <User className="w-4 h-4 text-blue-400" />
                      Profile: <span className="text-blue-400">{userName}</span>
                    </button>
                    
                    <div className="relative">
                      <button 
                        onClick={() => setShowMoodSubmenu(!showMoodSubmenu)}
                        className="w-full flex items-center justify-between p-2 text-xs font-mono uppercase text-blue-100 hover:bg-blue-600/20 transition-colors rounded"
                      >
                        <div className="flex items-center gap-3">
                          <Cpu className="w-4 h-4 text-blue-400" />
                          Mood: <span className="text-blue-400">{mood}</span>
                        </div>
                        <ChevronRight className={cn("w-3 h-3 transition-transform", showMoodSubmenu && "rotate-90")} />
                      </button>
                      
                      <AnimatePresence>
                        {showMoodSubmenu && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden bg-[#0A0A0B]/50 rounded mt-1"
                          >
                            <button 
                              onClick={() => {
                                setMood('automatic');
                                setShowMoodSubmenu(false);
                              }}
                              className={cn(
                                "w-full flex items-center gap-3 p-2 pl-9 text-[10px] font-mono uppercase transition-colors",
                                mood === 'automatic' ? "text-blue-400 bg-blue-600/10" : "text-blue-100/60 hover:text-blue-100"
                              )}
                            >
                              <Cpu className="w-3 h-3" />
                              Automatic
                            </button>
                            <button 
                              onClick={() => {
                                setMood('manual');
                                setShowMoodSubmenu(false);
                              }}
                              className={cn(
                                "w-full flex items-center gap-3 p-2 pl-9 text-[10px] font-mono uppercase transition-colors",
                                mood === 'manual' ? "text-blue-400 bg-blue-600/10" : "text-blue-100/60 hover:text-blue-100"
                              )}
                            >
                              <Hand className="w-3 h-3" />
                              Manual
                            </button>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="h-px bg-blue-500/10 my-1" />
                    
                    <button 
                      onClick={() => {
                        setIsLoggedIn(false);
                        setShowSettings(false);
                      }}
                      className="w-full flex items-center gap-3 p-2 text-xs font-mono uppercase text-red-400 hover:bg-red-600/10 transition-colors rounded"
                    >
                      <LogOut className="w-4 h-4" />
                      Logout
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-12 min-h-[calc(100vh-89px)]">
        {/* Left Panel: Sensor List */}
        <section className="lg:col-span-4 border-r border-blue-500/20 flex flex-col bg-[#0F0F12]">
          <div className="p-4 border-b border-blue-500/20 bg-[#141417]">
            <h2 className="text-xs font-mono uppercase tracking-widest text-blue-400 mb-4 italic">Active Sensors</h2>
            <div className="flex gap-2">
              <input 
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="SEARCH_ID / ADDR"
                className="flex-1 bg-[#0A0A0B] border border-blue-500/30 px-3 py-2 text-xs font-mono text-blue-100 focus:outline-none focus:border-blue-500/60 placeholder:text-blue-900/50"
              />
              <button className="bg-blue-600 text-white px-4 py-2 text-xs font-mono uppercase hover:bg-blue-500 transition-colors">Search</button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {filteredSensors.length === 0 ? (
              <div className="p-8 text-center opacity-30">
                <p className="text-[10px] font-mono uppercase">No sensors match query</p>
              </div>
            ) : (
              filteredSensors.map((sensor) => (
              <motion.div
                key={sensor.id}
                layout
                onClick={() => setSelectedSensorId(sensor.id)}
                className={cn(
                  "p-6 border-b border-blue-500/10 cursor-pointer transition-all group",
                  selectedSensorId === sensor.id ? "bg-blue-900/20 border-l-4 border-l-blue-500" : "hover:bg-blue-900/10"
                )}
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <span className="text-[10px] font-mono text-blue-400/50 uppercase tracking-tighter">Sensor ID</span>
                    <h3 className="text-lg font-bold font-mono text-white">{sensor.id}</h3>
                  </div>
                  <div className={cn(
                    "px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-widest border",
                    (sensor.isFlowing && sensor.flowRate >= 40) ? "border-blue-500 text-blue-400 bg-blue-500/5" : "border-red-500 text-red-400 bg-red-500/5"
                  )}>
                    {!sensor.isFlowing ? 'No Flow' : (sensor.flowRate < 40 ? 'Low Flow' : 'Flowing')}
                  </div>
                </div>
                
                <div className="flex items-center gap-2 text-xs text-blue-100/60 mb-4">
                  <MapPin className="w-3 h-3 text-blue-500" />
                  <span>{sensor.address}</span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-[#1A1A1E] p-3 border border-blue-500/10">
                    <span className="text-[9px] font-mono uppercase text-blue-400/50 block mb-1">Flow Rate</span>
                    <span className={cn("text-sm font-bold font-mono", sensor.flowRate < 40 ? "text-red-400" : "text-blue-100")}>{sensor.flowRate.toFixed(1)} L/m</span>
                  </div>
                  <div className="bg-[#1A1A1E] p-3 border border-blue-500/10">
                    <span className="text-[9px] font-mono uppercase text-blue-400/50 block mb-1">Status</span>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFlow(sensor.id);
                      }}
                      className="text-[10px] font-mono underline hover:text-blue-400 uppercase text-blue-300"
                    >
                      Toggle Sensor
                    </button>
                  </div>
                </div>
              </motion.div>
            )))}
          </div>
        </section>

        {/* Middle Panel: Detailed View */}
        <section className="lg:col-span-8 p-8 bg-[#0A0A0B]">
          {selectedSensor ? (
            <div className="h-full flex flex-col max-w-5xl mx-auto">
              <div className="mb-8">
                <h2 className="text-3xl font-bold tracking-tighter uppercase mb-2 text-white">{selectedSensor.id}</h2>
                <div className="flex items-center gap-4 text-sm text-blue-100/50">
                  <span className="flex items-center gap-1"><MapPin className="w-4 h-4 text-blue-500" /> {selectedSensor.address}</span>
                  <span className="flex items-center gap-1"><Activity className="w-4 h-4 text-blue-500" /> Last check: {new Date(selectedSensor.lastUpdated).toLocaleTimeString()}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className={cn("border p-6 bg-[#141417] transition-colors", selectedSensor.flowRate < 40 ? "border-red-500/40 shadow-[0_0_15px_rgba(239,68,68,0.1)]" : "border-blue-500/20")}>
                  <span className={cn("text-[10px] font-mono uppercase block mb-2", selectedSensor.flowRate < 40 ? "text-red-400/50" : "text-blue-400/50")}>Current Flow</span>
                  <div className={cn("text-4xl font-bold font-mono tracking-tighter", selectedSensor.flowRate < 40 ? "text-red-500" : "text-white")}>
                    {selectedSensor.flowRate.toFixed(1)}
                    <span className={cn("text-sm ml-1", selectedSensor.flowRate < 40 ? "text-red-500/50" : "text-blue-500/50")}>L/m</span>
                  </div>
                </div>
                <div className="border border-blue-500/20 p-6 bg-[#141417]">
                  <span className="text-[10px] font-mono uppercase text-blue-400/50 block mb-2">Pressure</span>
                  <div className="text-4xl font-bold font-mono tracking-tighter text-white">
                    {selectedSensor.isFlowing ? (2.4 + Math.random() * 0.2).toFixed(2) : '0.00'}
                    <span className="text-sm ml-1 text-blue-500/50">BAR</span>
                  </div>
                </div>
                <div className="border border-blue-500/20 p-6 bg-[#141417]">
                  <span className="text-[10px] font-mono uppercase text-blue-400/50 block mb-2">Temp</span>
                  <div className="text-4xl font-bold font-mono tracking-tighter text-white">
                    18.4
                    <span className="text-sm ml-1 text-blue-500/50">°C</span>
                  </div>
                </div>
              </div>

              <div className="flex-1 border border-blue-500/20 p-6 bg-[#141417] mb-8">
                <h3 className="text-xs font-mono uppercase tracking-widest mb-6 flex items-center gap-2 text-blue-400">
                  <Activity className="w-4 h-4" /> Flow History (Real-time)
                </h3>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1E293B" />
                      <XAxis hide />
                      <YAxis hide domain={[0, 60]} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: '#0F172A', 
                          border: '1px solid #3B82F6', 
                          color: '#F1F5F9',
                          fontFamily: 'monospace',
                          fontSize: '10px'
                        }} 
                      />
                      <Line 
                        type="stepAfter" 
                        dataKey="rate" 
                        stroke="#3B82F6" 
                        strokeWidth={2} 
                        dot={false}
                        animationDuration={300}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Map Section */}
              <div className="border border-blue-500/20 p-6 bg-[#141417] mb-8">
                <h3 className="text-xs font-mono uppercase tracking-widest mb-6 flex items-center gap-2 text-blue-400">
                  <MapPin className="w-4 h-4" /> Sensor Location & Flow Rate
                </h3>
                <div className="h-[300px] w-full relative z-0">
                  <MapContainer 
                    center={[selectedSensor.lat, selectedSensor.lng]} 
                    zoom={14} 
                    style={{ height: '100%', width: '100%', borderRadius: '4px' }}
                    scrollWheelZoom={false}
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      className="map-tiles-dark"
                    />
                    <MapUpdater center={[selectedSensor.lat, selectedSensor.lng]} />
                    {sensors.map(s => (
                      <Marker key={s.id} position={[s.lat, s.lng]}>
                        <Popup>
                          <div className="text-[#0A0A0B] font-sans">
                            <p className="font-bold text-xs uppercase tracking-wider mb-1">{s.id}</p>
                            <p className="text-[10px] mb-2">{s.address}</p>
                            <div className={cn(
                              "px-2 py-1 rounded text-[9px] font-mono uppercase text-center",
                              s.flowRate >= 40 ? "bg-blue-100 text-blue-800" : "bg-red-100 text-red-800"
                            )}>
                              {s.isFlowing ? (s.flowRate < 40 ? `Low Flow: ${s.flowRate.toFixed(1)} L/m` : `Flow: ${s.flowRate.toFixed(1)} L/m`) : 'NO FLOW'}
                            </div>
                          </div>
                        </Popup>
                      </Marker>
                    ))}
                  </MapContainer>
                </div>
              </div>

              <div className="p-6 border border-blue-500/20 bg-[#141417]">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 bg-blue-600/20 rounded flex items-center justify-center text-blue-400 border border-blue-500/20">
                    <Droplets className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[10px] font-mono text-blue-400/50 uppercase">Network Health</p>
                    <p className="text-sm font-bold text-white">98.2% Efficiency</p>
                  </div>
                </div>
                <div className="w-full bg-blue-900/20 h-1 rounded-full overflow-hidden">
                  <div className="bg-blue-500 h-full w-[98.2%] shadow-[0_0_8px_rgba(59,130,246,0.6)]" />
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center opacity-20">
              <Info className="w-12 h-12 mb-4 text-blue-500" />
              <p className="font-mono uppercase tracking-widest text-sm text-blue-100">Select a sensor to view detailed telemetry</p>
            </div>
          )}
        </section>
      </main>
    </div>

  );
}
