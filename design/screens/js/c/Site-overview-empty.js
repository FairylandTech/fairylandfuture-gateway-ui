/* 由 design/tools/render-screens.mjs 根据 design/canvas/Site-overview-empty.dc.html 生成,不要手改。 */
DCR.define("Site-overview-empty", {
title: "Site overview · empty",
lang: "en",
defaults: {},
template: "<div style=\"width: 100%; min-height: 100vh\"><dc-import name=\"SiteOverview\" view=\"empty\" hint-size=\"100%,700px\"></dc-import></div>",
logic: function (DCLogic) {
class Component extends DCLogic {
renderVals(){return {};}
}
return Component;
}
});
