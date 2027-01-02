// @vitest-environment jsdom
import React from "react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listPlaygrounds } from "@/data/playgrounds";
import { clusterPlaygroundsByZoom } from "@/lib/play-map/playground-clusters";
import { DEFAULT_PLAY_MAP_CENTER } from "@/lib/play-map/playground-coverage";
import { playgroundTypeGlyphSvg } from "@/lib/play-map/playground-type-glyph";
import { playgroundTypeVisualKey } from "@/lib/play-map/playground-type-visual";
import PlayMapLeaflet, { playMapFitKey } from "./PlayMapLeaflet";
import type { PlayMapLeafletProps } from "./PlayMapLeaflet";
import { NEAR_ME_FIT_COUNT } from "./PlayMapContract";

vi.stubGlobal("React", React);

vi.mock("leaflet/dist/leaflet.css", () => ({}));
vi.mock("maplibre-gl/dist/maplibre-gl.css", () => ({}));
vi.mock("maplibre-gl", () => ({
  setWorkerUrl: vi.fn(),
  default: { setWorkerUrl: vi.fn() },
}));
vi.mock("@maplibre/maplibre-gl-leaflet", () => ({
  maplibreGL: () => ({
    addTo: () => ({ remove: vi.fn() }),
  }),
}));

/*
 * divIcon 原本是 `() => ({})` 的黑洞，等於針的 HTML（aria-label、aria-pressed、
 * 類型剪影）完全沒有測試在守。改成 spy 以便斷言標記內容。
 */
type MarkerSpyProps = {
  position?: unknown;
  zIndexOffset?: number;
  eventHandlers?: Record<string, (event: never) => void>;
};

const { divIconSpy, markerSpy } = vi.hoisted(() => ({
  divIconSpy: vi.fn<(options?: { html?: string }) => object>(() => ({})),
  markerSpy: vi.fn<(props: MarkerSpyProps) => void>(() => {}),
}));

vi.mock("leaflet", () => {
  class LatLngBounds {
    constructor(public points: unknown) {}
  }
  const leaflet = {
    latLngBounds: (points: unknown) => new LatLngBounds(points),
    divIcon: divIconSpy,
  };
  return { default: leaflet, ...leaflet };
});

const fitBounds = vi.fn();
const setView = vi.fn();
const mapOn = vi.fn();
const mapOff = vi.fn();
type MapBoundsStub = {
  contains: (point: unknown) => boolean;
  getSouth: () => number;
  getWest: () => number;
  getNorth: () => number;
  getEast: () => number;
};

const mapStub = {
  fitBounds,
  setView,
  getBounds: vi.fn((): MapBoundsStub => ({
    contains: () => false,
    getSouth: () => 24,
    getWest: () => 120,
    getNorth: () => 26,
    getEast: () => 122,
  })),
  getZoom: vi.fn(() => 11),
  on: mapOn,
  off: mapOff,
  invalidateSize: vi.fn(),
  getSize: vi.fn(() => ({ x: 720, y: 512 })),
};

const mapState: { current: typeof mapStub } = { current: mapStub };

vi.mock("react-leaflet", () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="map-container">{children}</div>
  ),
  Marker: (props: MarkerSpyProps) => {
    markerSpy(props);
    return null;
  },
  TileLayer: () => null,
  ZoomControl: () => null,
  useMap: () => mapState.current,
}));

const samplePlaces = listPlaygrounds().slice(0, 3);

function leafletProps(
  overrides: Partial<PlayMapLeafletProps> = {},
): PlayMapLeafletProps {
  const places = overrides.places ?? samplePlaces;
  return {
    places,
    points: places.map((place) => [place.lat, place.lng]),
    emptyCenter: DEFAULT_PLAY_MAP_CENTER,
    selectedId: null,
    hoveredPlaceId: null,
    hoverCorrelationEnabled: true,
    onHover: vi.fn(),
    onBlur: vi.fn(),
    onSelect: vi.fn(),
    reduceMotion: true,
    active: true,
    userLatLng: null,
    viewportZoom: null,
    preserveViewport: false,
    onViewportSettled: vi.fn(),
    resizeRequest: 0,
    splitLayout: true,
    nearMeCamera: false,
    ...overrides,
  };
}

describe("地圖圖磚", () => {
  it("不向 tile.openstreetmap.org 要圖，並標明 OpenFreeMap 署名", () => {
    const leaflet = readFileSync(join(import.meta.dirname, "PlayMapLeaflet.tsx"), "utf8");
    const layer = readFileSync(join(import.meta.dirname, "OpenFreeMapLayer.tsx"), "utf8");
    expect(leaflet).not.toContain("tile.openstreetmap.org");
    expect(layer).not.toContain("tile.openstreetmap.org");
    expect(layer).toContain("https://tiles.openfreemap.org/styles/liberty");
    expect(layer).toContain("OpenMapTiles");
    expect(layer).toContain("https://www.openstreetmap.org/copyright");
  });
});

describe("playMapFitKey", () => {
  it("縣市範圍去重排序，不因傳入順序改變", () => {
    expect(
      playMapFitKey({
        cities: ["桃園市", "台北市", "桃園市"],
        filteredCount: 3,
        selectedId: null,
      }),
    ).toBe(
      playMapFitKey({
        cities: ["台北市", "桃園市"],
        filteredCount: 3,
        selectedId: null,
      }),
    );
  });

  it("筆數、selectedId、splitLayout 任一改變都會換鍵", () => {
    const base = {
      cities: ["台北市"],
      filteredCount: 8,
      selectedId: null as string | null,
    };
    expect(playMapFitKey(base)).not.toBe(
      playMapFitKey({ ...base, filteredCount: 9 }),
    );
    expect(playMapFitKey(base)).not.toBe(
      playMapFitKey({ ...base, selectedId: "tp-children-park" }),
    );
    expect(playMapFitKey(base)).not.toBe(
      playMapFitKey({ ...base, cities: ["新北市"] }),
    );
    expect(playMapFitKey(base)).not.toBe(
      playMapFitKey({ ...base, nearMeToken: "25.040,121.550" }),
    );
    expect(playMapFitKey(base)).not.toBe(
      playMapFitKey({ ...base, splitLayout: true }),
    );
  });
});

describe("PlayMapLeaflet FitBounds", () => {
  beforeEach(() => {
    fitBounds.mockClear();
    setView.mockClear();
    mapStub.invalidateSize.mockClear();
    mapStub.getSize.mockClear();
    mapStub.getSize.mockReturnValue({ x: 720, y: 512 });
    markerSpy.mockClear();
    mapStub.getBounds.mockReset();
    mapStub.getBounds.mockReturnValue({
      contains: () => false,
      getSouth: () => 24,
      getWest: () => 120,
      getNorth: () => 26,
      getEast: () => 122,
    });
    mapStub.getZoom.mockReturnValue(11);
    mapOn.mockClear();
    mapOff.mockClear();
    mapState.current = mapStub;
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      cb(0);
      return 1;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("fitKey 不變而 parent 重繪時，fitBounds 不再被呼叫", () => {
    const { rerender } = render(<PlayMapLeaflet {...leafletProps()} />);
    expect(fitBounds).toHaveBeenCalledTimes(1);

    rerender(
      <PlayMapLeaflet {...leafletProps({ onSelect: vi.fn() })} />,
    );
    expect(fitBounds).toHaveBeenCalledTimes(1);
  });

  it("mobile results sheet snap 變更時只要求 Leaflet 重算尺寸", () => {
    const { rerender } = render(
      <PlayMapLeaflet {...leafletProps({ resizeRequest: 0 })} />,
    );
    expect(mapStub.invalidateSize).toHaveBeenCalledTimes(1);

    rerender(
      <PlayMapLeaflet {...leafletProps({ resizeRequest: 1 })} />,
    );
    expect(mapStub.invalidateSize).toHaveBeenCalledTimes(2);
    expect(fitBounds).toHaveBeenCalledTimes(1);
  });

  it("連續多次 parent 重繪且 fitKey 不變時，fitBounds 只呼叫一次", () => {
    const { rerender } = render(<PlayMapLeaflet {...leafletProps()} />);
    expect(fitBounds).toHaveBeenCalledTimes(1);

    rerender(<PlayMapLeaflet {...leafletProps({ onSelect: vi.fn() })} />);
    rerender(<PlayMapLeaflet {...leafletProps({ onSelect: vi.fn() })} />);
    rerender(<PlayMapLeaflet {...leafletProps({ onSelect: vi.fn() })} />);
    expect(fitBounds).toHaveBeenCalledTimes(1);
  });

  it("splitLayout 改變時會重算鏡頭", () => {
    const { rerender } = render(<PlayMapLeaflet {...leafletProps()} />);
    expect(fitBounds).toHaveBeenCalledTimes(1);

    rerender(
      <PlayMapLeaflet {...leafletProps({ splitLayout: false })} />,
    );
    expect(fitBounds).toHaveBeenCalledTimes(2);
  });

  it("fitKey 改變時仍會呼叫", () => {
    const { rerender } = render(<PlayMapLeaflet {...leafletProps()} />);
    expect(fitBounds).toHaveBeenCalledTimes(1);

    rerender(
      <PlayMapLeaflet
        {...leafletProps({ selectedId: samplePlaces[0]?.id ?? "ty-fenghe" })}
      />,
    );
    expect(fitBounds).toHaveBeenCalledTimes(2);

    rerender(
      <PlayMapLeaflet {...leafletProps({ places: samplePlaces.slice(0, 2) })} />,
    );
    expect(fitBounds).toHaveBeenCalledTimes(3);
  });

  it("選中 marker 已在目前 bounds 時不重複移動鏡頭", () => {
    const selected = samplePlaces[0];
    expect(selected).toBeDefined();
    if (!selected) return;

    const { rerender } = render(<PlayMapLeaflet {...leafletProps()} />);
    expect(fitBounds).toHaveBeenCalledTimes(1);
    mapStub.getBounds.mockReturnValue({
      contains: () => true,
      getSouth: () => 24,
      getWest: () => 120,
      getNorth: () => 26,
      getEast: () => 122,
    });

    rerender(<PlayMapLeaflet {...leafletProps({ selectedId: selected.id })} />);
    expect(fitBounds).toHaveBeenCalledTimes(1);
  });

  it("nearMeCamera 鏡頭只框使用者位置＋最近 N 筆", () => {
    const places = listPlaygrounds().slice(0, 20);
    const user = { lat: places[0]?.lat ?? 25, lng: places[0]?.lng ?? 121 };
    render(
      <PlayMapLeaflet
        {...leafletProps({
          places,
          nearMeCamera: true,
          userLatLng: user,
        })}
      />,
    );
    expect(fitBounds).toHaveBeenCalledTimes(1);
    const boundsArg = fitBounds.mock.calls[0] as unknown as [
      { points: Array<[number, number]> },
    ];
    expect(boundsArg[0].points).toHaveLength(1 + NEAR_ME_FIT_COUNT);
    expect(boundsArg[0].points[0]).toEqual([user.lat, user.lng]);
  });

  it("zoom 由 spatial cluster 轉 individual", () => {
    const places = [
      { ...samplePlaces[0], id: "cluster-a", lat: 25.02, lng: 121.52 },
      { ...samplePlaces[1], id: "cluster-b", lat: 25.04, lng: 121.54 },
      { ...samplePlaces[2], id: "single-c", lat: 24.8, lng: 120.96 },
    ];
    const { rerender } = render(
      <PlayMapLeaflet
        {...leafletProps({ places, viewportZoom: 11 })}
      />,
    );
    expect(
      divIconSpy.mock.calls.some((call) =>
        call[0]?.html?.includes("playMapSpatialClusterButton"),
      ),
    ).toBe(true);

    markerSpy.mockClear();
    rerender(
      <PlayMapLeaflet
        {...leafletProps({ places, viewportZoom: 13 })}
      />,
    );
    expect(markerSpy.mock.calls).toHaveLength(places.length);
    expect(clusterPlaygroundsByZoom(places, 11).some((cluster) => cluster.count > 1)).toBe(
      true,
    );
  });

  it("spatial cluster click 只聚焦 contained places，不開 Sheet 或選景點", () => {
    const places = [
      { ...samplePlaces[0], id: "cluster-a", lat: 25.02, lng: 121.52 },
      { ...samplePlaces[1], id: "cluster-b", lat: 25.04, lng: 121.54 },
      { ...samplePlaces[2], id: "single-c", lat: 24.8, lng: 120.96 },
    ];
    const onSelect = vi.fn();
    render(
      <PlayMapLeaflet
        {...leafletProps({
          places,
          viewportZoom: 11,
          onSelect,
        })}
      />,
    );
    const clusterMarker = markerSpy.mock.calls.find(([props]) =>
      props.eventHandlers?.click &&
      JSON.stringify(props.position) !== JSON.stringify([places[2]?.lat, places[2]?.lng]),
    )?.[0];
    expect(clusterMarker?.eventHandlers?.click).toBeTypeOf("function");

    clusterMarker?.eventHandlers?.click?.(undefined as never);
    expect(fitBounds).toHaveBeenCalled();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("selected place 在 zoom-out 進入 cluster 後仍不被 Leaflet 清除", () => {
    const places = [
      { ...samplePlaces[0], id: "cluster-a", lat: 25.02, lng: 121.52 },
      { ...samplePlaces[1], id: "cluster-b", lat: 25.04, lng: 121.54 },
    ];
    const selectedId = places[0]?.id ?? "cluster-a";
    const { rerender } = render(
      <PlayMapLeaflet
        {...leafletProps({
          places,
          selectedId,
          viewportZoom: 13,
        })}
      />,
    );
    expect(
      markerSpy.mock.calls.some(
        ([props]) => props.zIndexOffset === 1000,
      ),
    ).toBe(true);

    markerSpy.mockClear();
    rerender(
      <PlayMapLeaflet
        {...leafletProps({
          places,
          selectedId,
          viewportZoom: 8,
        })}
      />,
    );
    expect(markerSpy.mock.calls.some(([props]) => props.zIndexOffset === 1000)).toBe(
      false,
    );
  });

  it("每根針都帶對應類型的剪影，且 glyph 掛在 pin 內", () => {
    divIconSpy.mockClear();
    const places = listPlaygrounds().slice(0, 6);
    render(<PlayMapLeaflet {...leafletProps({ places })} />);

    const htmls = divIconSpy.mock.calls
      .map((call) => call[0]?.html ?? "")
      .filter((html) => html.includes("playMapMarkerButton"));
    expect(htmls).toHaveLength(places.length);

    for (const [index, place] of places.entries()) {
      const html = htmls[index] ?? "";
      const key = playgroundTypeVisualKey(place.type);
      expect(html).toContain(`data-playground-id="${place.id}"`);
      expect(html).toContain(`data-type="${key}"`);
      // 剪影必須包在 playMapPinGlyph 內，語意由外層 button 承擔
      expect(html).toContain(
        `<span class="playMapPinGlyph">${playgroundTypeGlyphSvg(key)}</span>`,
      );
    }
  });

  it("marker hover 回報對應 id，且只更新狀態不重建 icon", () => {
    const place = samplePlaces[0];
    expect(place).toBeDefined();
    if (!place) return;
    const onHover = vi.fn();
    const onBlur = vi.fn();
    divIconSpy.mockClear();

    const { rerender } = render(
      <PlayMapLeaflet
        {...leafletProps({ onHover, onBlur, hoveredPlaceId: null })}
      />,
    );
    const initialIconCount = divIconSpy.mock.calls.filter(([options]) =>
      options?.html?.includes("playMapMarkerButton"),
    ).length;
    const marker = markerSpy.mock.calls.find(
      ([props]) => JSON.stringify(props.position) === JSON.stringify([place.lat, place.lng]),
    )?.[0];
    expect(marker?.eventHandlers?.mouseover).toBeTypeOf("function");
    expect(marker?.eventHandlers?.mouseout).toBeTypeOf("function");

    marker?.eventHandlers?.mouseover?.(undefined as never);
    marker?.eventHandlers?.mouseout?.(undefined as never);
    expect(onHover).toHaveBeenCalledWith(place.id);
    expect(onBlur).toHaveBeenCalledWith(place.id);

    rerender(
      <PlayMapLeaflet
        {...leafletProps({ onHover, onBlur, hoveredPlaceId: place.id })}
      />,
    );
    const nextIconCount = divIconSpy.mock.calls.filter(([options]) =>
      options?.html?.includes("playMapMarkerButton"),
    ).length;
    expect(nextIconCount).toBe(initialIconCount);
  });

  it("點到 marker 內的 SVG glyph 時，focus trigger 仍回到 marker button", () => {
    const place = samplePlaces[0];
    expect(place).toBeDefined();
    if (!place) return;

    const onSelect = vi.fn();
    render(<PlayMapLeaflet {...leafletProps({ onSelect })} />);
    const marker = markerSpy.mock.calls.find(
      ([props]) => JSON.stringify(props.position) === JSON.stringify([place.lat, place.lng]),
    )?.[0];
    expect(marker?.eventHandlers?.click).toBeTypeOf("function");

    const button = document.createElement("button");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    button.append(path);
    document.body.append(button);

    marker?.eventHandlers?.click?.({
      originalEvent: { target: path },
    } as never);

    expect(onSelect).toHaveBeenCalledWith(place.id, button);
    button.remove();
  });

  it("選中針的 zIndexOffset 為 1000，其餘為 0", () => {
    const places = listPlaygrounds().slice(0, 3);
    const selected = places[1];
    expect(selected).toBeDefined();
    if (!selected) return;

    render(
      <PlayMapLeaflet
        {...leafletProps({
          places,
          selectedId: selected.id,
          hoveredPlaceId: selected.id,
        })}
      />,
    );

    const offsetsByPosition = new Map(
      markerSpy.mock.calls.map(([props]) => [
        JSON.stringify(props.position),
        props.zIndexOffset,
      ]),
    );
    expect(offsetsByPosition).toEqual(
      new Map(
        places.map((place) => [
          JSON.stringify([place.lat, place.lng]),
          place.id === selected.id ? 1000 : 0,
        ]),
      ),
    );
  });

  it("不再渲染過時的地圖操作說明", () => {
    render(
      <PlayMapLeaflet
        {...leafletProps({
          places: [...listPlaygrounds()],
          viewportZoom: 8,
        })}
      />,
    );
    expect(screen.queryByText("點縣市看該區地點，或先點附近")).toBeNull();
    expect(screen.queryByText("雙指或工具列可縮放")).toBeNull();
    expect(screen.queryByText("點區域群組聚焦，或繼續縮放看單點")).toBeNull();
  });

  it("個別標記模式也不再顯示縮放教學", () => {
    render(
      <PlayMapLeaflet
        {...leafletProps({
          viewportZoom: 14,
        })}
      />,
    );
    expect(screen.queryByText("雙指或工具列可縮放")).toBeNull();
    expect(screen.queryByText("點縣市看該區地點，或先點附近")).toBeNull();
  });
});
