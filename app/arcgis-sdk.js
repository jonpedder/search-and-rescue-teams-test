/* Shared ArcGIS Maps SDK for JavaScript 5.0 helpers.
   Pages load the SDK with <script type="module" src="https://js.arcgis.com/5.0/">, which defines
   window.$arcgis once the module runs. Classic scripts call SARArcGIS.load() so they wait for it. */
(function (global) {
  "use strict";
  var SDK_URL = "https://js.arcgis.com/5.0/";
  var readyPromise = null, geodesyPromise = null;

  function sdk() { return global.$arcgis && typeof global.$arcgis.import === "function" ? global.$arcgis : null; }

  function ready(timeoutMs) {
    if (sdk()) return Promise.resolve(sdk());
    if (!readyPromise) readyPromise = new Promise(function (resolve, reject) {
      var started = Date.now(), limit = timeoutMs || 30000;
      (function poll() {
        if (sdk()) return resolve(sdk());
        if (Date.now() - started > limit) { readyPromise = null; return reject(new Error("ArcGIS Maps SDK is unavailable.")); }
        setTimeout(poll, 20);
      })();
    });
    return readyPromise;
  }

  function load(modules) { return ready().then(function (api) { return api.import(modules); }); }

  /* geometryEngine is deprecated; this adapter keeps its geodesic call shapes on top of geometry operators. */
  function geodesy() {
    if (!geodesyPromise) {
      geodesyPromise = load([
        "@arcgis/core/geometry/operators/geodeticAreaOperator.js",
        "@arcgis/core/geometry/operators/geodeticLengthOperator.js",
        "@arcgis/core/geometry/operators/geodesicBufferOperator.js",
        "@arcgis/core/geometry/operators/intersectionOperator.js"
      ]).then(function (ops) {
        var area = ops[0], length = ops[1], buffer = ops[2], intersection = ops[3];
        return Promise.all([area, length, buffer].map(function (op) { return op.isLoaded() ? null : op.load(); })).then(function () {
          return {
            geodesicArea: function (geometry, unit) { return area.execute(geometry, { unit: unit }); },
            geodesicLength: function (geometry, unit) { return length.execute(geometry, { unit: unit }); },
            geodesicBuffer: function (geometry, distance, unit) { return buffer.execute(geometry, distance, { unit: unit }); },
            intersect: function (geometry, other) { return intersection.execute(geometry, other); }
          };
        });
      });
      geodesyPromise.catch(function () { geodesyPromise = null; });
    }
    return geodesyPromise;
  }

  /* Creates a map component bound to an existing MapView/SceneView. */
  function component(tag, view, props) {
    var element = document.createElement(tag);
    if (view) element.view = view;
    element.autoDestroyDisabled = true;
    if (props) Object.keys(props).forEach(function (key) { element[key] = props[key]; });
    return element;
  }

  /* Replacement for the Expand widget: an <arcgis-expand> that hosts DOM content. */
  function expand(view, content, props) {
    var element = component("arcgis-expand", view, props);
    if (content) element.append(content);
    return element;
  }

  /* The 4.x BasemapGallery panel was a 300px list; the component has no intrinsic width inside an expand popover. */
  function basemapGallery(view, props) {
    var element = component("arcgis-basemap-gallery", view, props);
    element.style.cssText = "display:block;width:300px;max-width:calc(100vw - 80px);max-height:min(60vh, 560px);overflow:auto";
    return element;
  }

  /* Replacement for the Measurement widget: distance and area components with tool switching. */
  function measurement(view) {
    var panel = document.createElement("div");
    panel.className = "esri-widget sar-measure-panel";
    panel.style.cssText = "width:300px;max-width:calc(100vw - 80px);padding:10px;background:var(--calcite-color-foreground-1)";
    panel.innerHTML = '<div class="sar-measure-actions" role="group" aria-label="Measurement tools" style="display:flex;gap:6px;margin-bottom:8px">' +
      '<calcite-button data-tool="distance" appearance="outline-fill" scale="s" icon-start="measure-line" title="Measure distance">Distance</calcite-button>' +
      '<calcite-button data-tool="area" appearance="outline-fill" scale="s" icon-start="measure-area" title="Measure area">Area</calcite-button>' +
      '<calcite-button data-tool="clear" appearance="outline-fill" kind="neutral" scale="s" icon-start="trash" title="Clear measurement">Clear</calcite-button></div>';
    var tools = { distance: component("arcgis-distance-measurement-2d", view), area: component("arcgis-area-measurement-2d", view) };
    var activeTool = null;
    function paint() {
      Object.keys(tools).forEach(function (name) { tools[name].style.display = name === activeTool ? "" : "none"; });
      Array.prototype.forEach.call(panel.querySelectorAll("[data-tool]"), function (button) {
        var pressed = button.getAttribute("data-tool") === activeTool;
        button.setAttribute("appearance", pressed ? "solid" : "outline-fill");
        button.setAttribute("aria-pressed", String(pressed));
      });
    }
    Object.keys(tools).forEach(function (name) { panel.append(tools[name]); });
    var api = {
      panel: panel,
      tools: tools,
      get activeTool() { return activeTool; },
      set activeTool(name) {
        var next = tools[name] ? name : null;
        if (activeTool && activeTool !== next) tools[activeTool].clear();
        activeTool = next;
        paint();
        if (next) tools[next].componentOnReady().then(function () { if (activeTool === next) tools[next].start(); });
      },
      clear: function () { if (activeTool) tools[activeTool].clear(); this.activeTool = null; }
    };
    Array.prototype.forEach.call(panel.querySelectorAll("[data-tool]"), function (button) {
      button.addEventListener("click", function () { var tool = button.getAttribute("data-tool"); if (tool === "clear") api.clear(); else api.activeTool = tool; });
    });
    paint();
    panel.sarMeasurement = api;
    return api;
  }

  global.SARArcGIS = { SDK_URL: SDK_URL, ready: ready, load: load, geodesy: geodesy, component: component, expand: expand, basemapGallery: basemapGallery, measurement: measurement };
})(typeof window !== "undefined" ? window : globalThis);
