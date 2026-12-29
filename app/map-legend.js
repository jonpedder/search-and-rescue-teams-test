(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.SARMapLegend = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function layerInfos(map) {
    if (!map || !map.layers) return [];
    return map.layers.toArray().filter(function (layer) {
      return layer && layer.listMode !== "hide" && layer.legendEnabled !== false;
    }).map(function (layer) {
      return { layer: layer, title: layer.title || "Operational layer" };
    });
  }

  function create(options) {
    options = options || {};
    var map = options.map, view = options.view;
    if (!map || !view || typeof document === "undefined") throw new Error("Map and view are required.");
    // <arcgis-legend> replaces the deprecated Legend widget and still respects layer visibility.
    var legend = document.createElement("arcgis-legend");
    legend.view = view;
    legend.autoDestroyDisabled = true;
    legend.legendStyle = "card";
    legend.cardStyleLayout = "auto";
    legend.layerInfos = layerInfos(map);
    view.__sarLegend = legend;
    var refresh = function () { legend.layerInfos = layerInfos(map); };
    var handle = map.layers.on("change", refresh);
    legend.sarRefresh = refresh;
    legend.sarDestroy = function () { if (handle) handle.remove(); };
    return legend;
  }

  return { create: create, layerInfos: layerInfos };
});
