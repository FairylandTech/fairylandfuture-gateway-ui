/* 由 design/tools/render-screens.mjs 根据 design/canvas/Access-key-once.dc.html 生成,不要手改。 */
DCR.define("Access-key-once", {
title: "Access key · shown once",
lang: "en",
defaults: {},
template: "<div style=\"width: 100%; min-height: 100vh\"><dc-import name=\"SiteKeys\" modal=\"once\" hint-size=\"100%,860px\"></dc-import></div>",
logic: function (DCLogic) {
class Component extends DCLogic {
renderVals(){return {};}
}
return Component;
}
});
