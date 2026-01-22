
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

declare global {
  namespace google {
    namespace maps {
      interface LatLngLiteral {
        lat: number;
        lng: number;
      }
      class LatLng {
        constructor(lat: number, lng: number);
        lat(): number;
        lng(): number;
        toJSON(): LatLngLiteral;
      }

      interface MapsEventListener {
        remove(): void;
      }

      class Map {
        constructor(mapDiv: HTMLElement, opts?: MapOptions);
        setOptions(options: MapOptions): void;
        setCenter(latLng: LatLng | LatLngLiteral): void;
        getCenter(): LatLng;
        setZoom(zoom: number): void;
        getZoom(): number;
        getDiv(): HTMLDivElement;
        getHeading(): number;
        setHeading(heading: number): void;
        getTilt(): number;
        setTilt(tilt: number): void;
        addListener(eventName: string, handler: (event?: any) => void): MapsEventListener;
        getStreetView(): StreetViewPanorama;
        setStreetView(panorama: StreetViewPanorama): void;
      }

      class StreetViewPanorama {
        constructor(container: HTMLElement, opts?: StreetViewPanoramaOptions);
        setPano(pano: string): void;
        setPosition(latLng: LatLng | LatLngLiteral): void;
        setPov(pov: StreetViewPov): void;
        setVisible(flag: boolean): void;
        getVisible(): boolean;
        getPosition(): LatLng;
        getPov(): StreetViewPov;
        addListener(eventName: string, handler: (event?: any) => void): MapsEventListener;
      }

      interface StreetViewPanoramaOptions {
        position?: LatLng | LatLngLiteral;
        pov?: StreetViewPov;
        visible?: boolean;
        addressControl?: boolean;
        linksControl?: boolean;
        panControl?: boolean;
        enableCloseButton?: boolean;
      }

      interface StreetViewPov {
        heading: number;
        pitch: number;
      }

      interface MapOptions {
        center?: LatLng | LatLngLiteral;
        zoom?: number;
        mapTypeId?: string | MapTypeId;
        tilt?: number;
        heading?: number;
        streetViewControl?: boolean;
        mapTypeControl?: boolean;
        fullscreenControl?: boolean;
        zoomControl?: boolean;
        rotateControl?: boolean;
        tiltControl?: boolean;
        mapId?: string;
        gestureHandling?: 'cooperative' | 'greedy' | 'none' | 'auto';
      }
      
      enum MapTypeId {
        HYBRID = 'hybrid',
        ROADMAP = 'roadmap',
        SATELLITE = 'satellite',
        TERRAIN = 'terrain',
      }
      
      namespace marker {
        class AdvancedMarkerElement extends HTMLElement {
          constructor(opts?: AdvancedMarkerElementOptions);
          position?: LatLng | LatLngLiteral;
          title: string;
          map?: Map;
        }

        interface AdvancedMarkerElementOptions {
          position: LatLng | LatLngLiteral;
          map?: Map;
          title?: string;
          content?: HTMLElement;
        }
      }
      
      namespace places {
        class PlaceAutocompleteElement extends HTMLElement {
          constructor();
          addListener(eventName: 'place_changed', handler: () => void): MapsEventListener;
          getPlace(): PlaceResult;
          setAttribute(name: string, value: string): void;
          addEventListener(type: string, listener: EventListener): void;
          style: CSSStyleDeclaration;
        }

        interface PlaceResult {
            formatted_address?: string;
            geometry?: {
                location: LatLng;
            };
        }
      }

      class Geocoder {
        geocode(
          request: GeocoderRequest
        ): Promise<{ results: GeocoderResult[] }>;
      }

      interface GeocoderRequest {
          address: string;
      }

      interface GeocoderResult {
        geometry: {
          location: LatLng;
        };
        formatted_address: string;
      }

      namespace geometry {
        namespace spherical {
          function computeDistanceBetween(p1: LatLng | LatLngLiteral, p2: LatLng | LatLngLiteral): number;
        }
      }
    }
  }
}

export {};
