/* 由 design/tools/render-screens.mjs 根据 design/canvas/Api-keys-empty.dc.html 生成,不要手改。 */
DCR.define("Api-keys-empty", {
title: "API keys · empty",
lang: "en",
defaults: {},
template: "<div style=\"width: 100%; min-height: 100vh\"><dc-import name=\"ApiKeys\" view=\"empty\" hint-size=\"100%,640px\"></dc-import></div>",
logic: function (DCLogic) {
class Component extends DCLogic {
renderVals(){return {};}
}
return Component;
}
});
