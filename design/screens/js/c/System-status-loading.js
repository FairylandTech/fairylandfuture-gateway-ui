/* 由 design/tools/render-screens.mjs 根据 design/canvas/System-status-loading.dc.html 生成,不要手改。 */
DCR.define("System-status-loading", {
title: "System status · loading",
lang: "en",
defaults: {},
template: "<div style=\"width: 100%; min-height: 100vh\"><dc-import name=\"SystemStatus\" view=\"loading\" hint-size=\"100%,640px\"></dc-import></div>",
logic: function (DCLogic) {
class Component extends DCLogic {
renderVals(){return {};}
}
return Component;
}
});
