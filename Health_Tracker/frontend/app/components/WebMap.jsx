import React, { useEffect, useRef } from 'react';
import { View, Platform } from 'react-native';

const GOOGLE_MAPS_API_KEY = 'AIzaSyDbWN-hu7uM5UBSnAQ58oQuXNhAr8aBHT0';

export default function WebMap({ 
  center, 
  markers = [], 
  userLocation = null,
  userMarkerColor = '#3b82f6',
  style = {}
}) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const scriptLoadedRef = useRef(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || !center) return;

    // Load Google Maps JavaScript API if not already loaded
    if (!window.google || !window.google.maps) {
      if (!scriptLoadedRef.current) {
        scriptLoadedRef.current = true;
        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places`;
        script.async = true;
        script.defer = true;
        script.onload = () => {
          // Wait a bit for the API to fully initialize
          setTimeout(initializeMap, 100);
        };
        script.onerror = () => {
          console.error('Failed to load Google Maps API');
          scriptLoadedRef.current = false;
        };
        document.head.appendChild(script);
      }
    } else {
      initializeMap();
    }

    function initializeMap() {
      if (!mapRef.current || !window.google || !window.google.maps) {
        return;
      }

      // Initialize map
      const map = new window.google.maps.Map(mapRef.current, {
        center: { lat: center.latitude, lng: center.longitude },
        zoom: 14,
        mapTypeId: 'roadmap',
        styles: [
          {
            featureType: 'poi',
            elementType: 'labels',
            stylers: [{ visibility: 'on' }]
          }
        ],
        disableDefaultUI: false,
        zoomControl: true,
        mapTypeControl: false,
        scaleControl: true,
        streetViewControl: false,
        rotateControl: false,
        fullscreenControl: true,
      });

      mapInstanceRef.current = map;

      // Clear existing markers
      markersRef.current.forEach(marker => {
        if (marker && marker.setMap) {
          marker.setMap(null);
        }
      });
      markersRef.current = [];

      // Add user location marker (blue circle)
      if (userLocation) {
        const userMarker = new window.google.maps.Marker({
          position: { lat: userLocation.latitude, lng: userLocation.longitude },
          map: map,
          title: 'Your Location',
          icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            scale: 10,
            fillColor: userMarkerColor,
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 3,
          },
          zIndex: 1000,
        });

        // Add info window for user location
        const userInfoWindow = new window.google.maps.InfoWindow({
          content: '<div style="padding: 8px; font-weight: 600; color: #1e293b;">Your Location</div>',
        });

        userMarker.addListener('click', () => {
          userInfoWindow.open(map, userMarker);
        });

        markersRef.current.push(userMarker);
      }

      // Add markers for hospitals/pharmacies
      markers.forEach((marker) => {
        const markerColor = marker.color || '#ef4444';
        const markerIcon = {
          path: window.google.maps.SymbolPath.BACKWARD_CLOSED_ARROW,
          scale: 6,
          fillColor: markerColor,
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2,
          rotation: 180,
        };

        const googleMarker = new window.google.maps.Marker({
          position: { lat: marker.latitude, lng: marker.longitude },
          map: map,
          title: marker.title || marker.name,
          icon: markerIcon,
          zIndex: 999,
        });

        // Create info window content
        const infoContent = `
          <div style="padding: 12px; min-width: 200px;">
            <div style="font-weight: 700; font-size: 16px; color: #1e293b; margin-bottom: 4px;">
              ${marker.title || marker.name}
            </div>
            ${marker.description ? `<div style="font-size: 13px; color: #64748b; margin-top: 4px;">${marker.description}</div>` : ''}
            ${marker.address ? `<div style="font-size: 12px; color: #94a3b8; margin-top: 6px;">${marker.address}</div>` : ''}
          </div>
        `;

        const infoWindow = new window.google.maps.InfoWindow({
          content: infoContent,
        });

        googleMarker.addListener('click', () => {
          // Close all other info windows
          markersRef.current.forEach(m => {
            if (m && m.infoWindow) {
              m.infoWindow.close();
            }
          });
          infoWindow.open(map, googleMarker);
          googleMarker.infoWindow = infoWindow;
        });

        markersRef.current.push(googleMarker);
      });

      // Fit bounds to show all markers
      if (markers.length > 0 || userLocation) {
        const bounds = new window.google.maps.LatLngBounds();
        
        if (userLocation) {
          bounds.extend({ lat: userLocation.latitude, lng: userLocation.longitude });
        }
        
        markers.forEach(marker => {
          bounds.extend({ lat: marker.latitude, lng: marker.longitude });
        });

        map.fitBounds(bounds);
        
        // Don't zoom in too much if markers are close
        const listener = window.google.maps.event.addListener(map, 'bounds_changed', () => {
          if (map.getZoom() > 16) {
            map.setZoom(16);
          }
          window.google.maps.event.removeListener(listener);
        });
      }
    }

    return () => {
      // Cleanup markers
      markersRef.current.forEach(marker => {
        if (marker && marker.setMap) {
          marker.setMap(null);
        }
      });
      markersRef.current = [];
    };
  }, [center, markers, userLocation, userMarkerColor]);

  if (Platform.OS !== 'web' || !center) {
    return null;
  }

  // Use a web-specific div element for the map container
  return (
    <View style={[{ width: '100%', height: '100%' }, style]}>
      {Platform.OS === 'web' && (
        <div
          ref={mapRef}
          style={{
            width: '100%',
            height: '100%',
            borderRadius: 20,
          }}
        />
      )}
    </View>
  );
}
