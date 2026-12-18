/* 由 design/tools/render-screens.mjs 根据 design/canvas/System-drift-staging.dc.html 生成,不要手改。 */
DCR.define("System-drift-staging", {
title: "Config out of sync · staging CA",
lang: "en",
defaults: {},
template: "<div style=\"width: 100%; min-height: 100vh\"><dc-import name=\"SystemStatus\" health=\"drift\" ca=\"staging\" hint-size=\"100%,860px\"></dc-import></div>",
logic: function (DCLogic) {
class Component extends DCLogic {
renderVals(){return {};}
}
return Component;
}
});
