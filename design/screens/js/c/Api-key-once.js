/* 由 design/tools/render-screens.mjs 根据 design/canvas/Api-key-once.dc.html 生成,不要手改。 */
DCR.define("Api-key-once", {
title: "API key · shown once",
lang: "en",
defaults: {},
template: "<div style=\"width: 100%; min-height: 100vh\"><dc-import name=\"ApiKeys\" modal=\"once\" hint-size=\"100%,720px\"></dc-import></div>",
logic: function (DCLogic) {
class Component extends DCLogic {
renderVals(){return {};}
}
return Component;
}
});
