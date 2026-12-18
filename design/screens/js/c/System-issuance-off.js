/* 由 design/tools/render-screens.mjs 根据 design/canvas/System-issuance-off.dc.html 生成,不要手改。 */
DCR.define("System-issuance-off", {
title: "Issuance disabled · admin certificate failed",
lang: "en",
defaults: {},
template: "<div style=\"width: 100%; min-height: 100vh\"><dc-import name=\"SystemStatus\" issuance=\"disabled\" admin-cert=\"failed\" hint-size=\"100%,860px\"></dc-import></div>",
logic: function (DCLogic) {
class Component extends DCLogic {
renderVals(){return {};}
}
return Component;
}
});
