/* 由 design/tools/render-screens.mjs 根据 design/canvas/Overview-empty.dc.html 生成,不要手改。 */
DCR.define("Overview-empty", {
title: "Overview · empty",
lang: "en",
defaults: {},
template: "<div style=\"width: 100%; min-height: 100vh\"><dc-import name=\"Main\" view=\"empty\" hint-size=\"100%,860px\"></dc-import></div>",
logic: function (DCLogic) {
class Component extends DCLogic {
renderVals(){return {};}
}
return Component;
}
});
