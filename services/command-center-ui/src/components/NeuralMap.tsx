"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";


import type { GlobeMethods } from "react-globe.gl";

// Dynamically import Globe to avoid SSR issues
const Globe = dynamic(() => import("react-globe.gl"), { ssr: false });

export default function NeuralMap() {
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const [globeReady, setGlobeReady] = useState(false);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // Generate random traffic data for the globe
  const [trafficData] = useState([
    { lat: 23.8103, lng: 90.4125, city: "Dhaka" },      // Dhaka, Bangladesh
    { lat: 40.7128, lng: -74.0060, city: "New York" },   // New York, USA
    { lat: 51.5074, lng: -0.1278, city: "London" },      // London, UK
    { lat: 35.6762, lng: 139.6503, city: "Tokyo" },      // Tokyo, Japan
    { lat: -33.8688, lng: 151.2093, city: "Sydney" },    // Sydney, Australia
    { lat: 37.7749, lng: -122.4194, city: "San Francisco" }, // SF, USA
  ]);

  const [arcsData] = useState([
    { startLat: 23.8103, startLng: 90.4125, endLat: 40.7128, endLng: -74.0060, color: ["#10b981", "#06b6d4"] },
    { startLat: 51.5074, startLng: -0.1278, endLat: 35.6762, endLng: 139.6503, color: ["#10b981", "#8b5cf6"] },
    { startLat: 37.7749, startLng: -122.4194, endLat: -33.8688, endLng: 151.2093, color: ["#10b981", "#f59e0b"] },
  ]);

  useEffect(() => {
    // Resize handler to make globe fit the container
    const handleResize = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.offsetWidth,
          height: containerRef.current.offsetHeight,
        });
      }
    };
    
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (globeReady && globeRef.current) {
      // Auto-rotate the globe
      globeRef.current.controls().autoRotate = true;
      globeRef.current.controls().autoRotateSpeed = 1.5;
      globeRef.current.controls().enableZoom = false;

      // Set initial camera position
      globeRef.current.pointOfView({ lat: 23.8103, lng: 90.4125, altitude: 2.5 });
    }
  }, [globeReady]);

  return (
    <div ref={containerRef} className="w-full h-full relative overflow-hidden rounded-lg bg-[#070b14] border border-slate-800">
      
      {/* Fallback if Globe not loaded */}
      {!globeReady && (
        <div className="absolute inset-0 flex items-center justify-center z-10">
          <div className="text-slate-500 font-mono text-sm animate-pulse">Loading 3D Neural Map...</div>
        </div>
      )}

      {dimensions.width > 0 && (
        <Globe
          ref={globeRef}
          width={dimensions.width}
          height={dimensions.height}
          backgroundColor="rgba(0,0,0,0)"
          globeImageUrl="//unpkg.com/three-globe/example/img/earth-dark.jpg"
          bumpImageUrl="//unpkg.com/three-globe/example/img/earth-topology.png"
          atmosphereColor="#10b981"
          atmosphereAltitude={0.15}
          onGlobeReady={() => setGlobeReady(true)}
          
          // Add markers for traffic locations
          htmlElementsData={trafficData}
          htmlElement={() => {
            const el = document.createElement("div");
            el.innerHTML = `
              <div class="relative flex items-center justify-center group">
                <div class="absolute w-3 h-3 bg-emerald-500 rounded-full animate-ping"></div>
                <div class="w-2 h-2 bg-emerald-400 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.8)]"></div>
              </div>
            `;
            return el;
          }}
          htmlAltitude={0.05}

          // Add arcs (glowing lines)
          arcsData={arcsData}
          arcColor="color"
          arcDashLength={0.4}
          arcDashGap={0.2}
          arcDashAnimateTime={3000}
          arcStroke={1.5}
        />
      )}
    </div>
  );
}