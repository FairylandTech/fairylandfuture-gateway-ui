/* 由 design/tools/render-screens.mjs 根据 design/canvas/Site-rules-empty.dc.html 生成,不要手改。 */
DCR.define("Site-rules-empty", {
title: "Rules & access control · empty",
lang: "en",
defaults: {},
template: "<div style=\"width: 100%; min-height: 100vh\"><dc-import name=\"SiteRules\" view=\"empty\" hint-size=\"100%,760px\"></dc-import></div>",
logic: function (DCLogic) {
class Component extends DCLogic {
renderVals(){return {};}
}
return Component;
}
});
